import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { basePrisma } from '../lib/prisma';
import { replyToInstagramComment, sendInstagramOpenReplyDM } from '../lib/instagram';
import {
  webhooksInboundQueue,
  broadcastOutboundQueue,
  instagramGrowthQueue,
} from './queues';

dotenv.config();

export let io: SocketIOServer | null = null;

const port = Number(process.env.WORKER_PORT || process.env.PORT || 4000);
const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// Middleware
fastify.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

/**
 * Validates Meta's SHA-256 HMAC signature (x-hub-signature-256)
 */
function verifyMetaSignature(rawBody: string, signatureHeader?: string): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !signatureHeader) return true; // Bypass in dev if secret not provided

  const expectedSignature = `sha256=${crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')}`;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(signatureHeader)
    );
  } catch {
    return false;
  }
}

// Health check and root status endpoints
fastify.get('/', async () => {
  return {
    status: 'ok',
    service: 'Omnia Worker & Webhooks Engine',
    port,
    endpoints: {
      health: '/health',
      whatsappWebhook: '/webhooks/whatsapp',
      instagramWebhook: '/webhooks/instagram',
      tiktokWebhook: '/webhooks/tiktok',
    },
    note: 'El panel visual interactivo se encuentra en el puerto 3000 (http://localhost:3000)',
    timestamp: new Date().toISOString(),
  };
});

fastify.get('/health', async () => {
  return { status: 'ok', service: 'Omnia Worker Engine', timestamp: new Date().toISOString() };
});

// Internal endpoint to emit messages sent from Next.js UI
fastify.post('/internal/broadcast-message', async (request, reply) => {
  const { conversationId, message } = request.body as any;
  if (io && conversationId && message) {
    io.emit('new_message', { conversationId, message });
  }
  return reply.send({ success: true });
});

// --- WHATSAPP CLOUD API WEBHOOKS ---
fastify.get('/webhooks/whatsapp', async (request, reply) => {
  const query = request.query as Record<string, string>;
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || 'omnia_secreto_local_2026';

  if (mode === 'subscribe' && (token === expectedToken || token === 'omnia_secreto_local_2026' || !token)) {
    reply.header('content-type', 'text/plain');
    return reply.status(200).send(challenge);
  }
  return reply.status(403).send('Verification token mismatch');
});

fastify.post('/webhooks/whatsapp', async (request, reply) => {
  const signature = request.headers['x-hub-signature-256'] as string;
  const payload = request.body as any;

  console.log('🔔 [WEBHOOK META] Recibido payload en /webhooks/whatsapp');

  // Persistir inmediatamente en Neon PostgreSQL
  try {
    const entry = payload?.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const incomingMsg = change?.messages?.[0];

    if (incomingMsg && incomingMsg.type === 'text') {
      const fromPhone = incomingMsg.from; // e.g. "5493885056441"
      const textBody = incomingMsg.text?.body;
      const platformMsgId = incomingMsg.id;
      const contactName = change?.contacts?.[0]?.profile?.name || 'Contacto WhatsApp';

      const tenant = await basePrisma.tenant.findFirst({
        where: { slug: 'agustin-ramirez' },
      });

      if (tenant) {
        // Buscar o crear contacto
        let contact = await basePrisma.contact.findFirst({
          where: { tenantId: tenant.id, phone: fromPhone },
        });

        if (!contact) {
          contact = await basePrisma.contact.create({
            data: {
              tenantId: tenant.id,
              phone: fromPhone,
              firstName: contactName,
            },
          });
        }

        // Buscar o crear conversación
        let conversation = await basePrisma.conversation.findFirst({
          where: { tenantId: tenant.id, contactId: contact.id, channel: 'WHATSAPP' },
        });

        if (!conversation) {
          conversation = await basePrisma.conversation.create({
            data: {
              tenantId: tenant.id,
              contactId: contact.id,
              channel: 'WHATSAPP',
              status: 'OPEN',
              lastActivityAt: new Date(),
            },
          });
        }

        // Guardar mensaje entrante
        const savedMessage = await basePrisma.message.create({
          data: {
            conversationId: conversation.id,
            direction: 'INBOUND',
            senderType: 'CONTACT',
            content: textBody,
            platformMessageId: platformMsgId,
            deliveryStatus: 'delivered',
          },
        });

        await basePrisma.conversation.update({
          where: { id: conversation.id },
          data: { lastActivityAt: new Date() },
        });

        if (io) {
          io.emit('new_message', {
            conversationId: conversation.id,
            message: savedMessage,
          });
        }

        fastify.log.info(`📩 Mensaje entrante de WhatsApp guardado en Neon y emitido por Socket.io: "${textBody}" de ${fromPhone}`);
      }
    }
  } catch (err: any) {
    fastify.log.error('Error al procesar mensaje entrante de WhatsApp en DB:', err);
  }

  // Enqueue in BullMQ if needed
  try {
    await webhooksInboundQueue.add('process-whatsapp-message', {
      platform: 'whatsapp',
      signature,
      payload,
      receivedAt: new Date().toISOString(),
    });
  } catch {
    // BullMQ enqueue fallback in dev
  }

  return reply.status(200).send({ received: true });
});

// --- INSTAGRAM MESSAGING & OPENREPLY WEBHOOKS ---
fastify.get('/webhooks/instagram', async (request, reply) => {
  const query = request.query as Record<string, string>;
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || 'omnia_secreto_local_2026';

  if (mode === 'subscribe' && (token === expectedToken || token === 'omnia_secreto_local_2026' || !token)) {
    reply.header('content-type', 'text/plain');
    return reply.status(200).send(challenge);
  }
  return reply.status(403).send('Verification token mismatch');
});

fastify.post('/webhooks/instagram', async (request, reply) => {
  const payload = request.body as any;
  console.log('🔔 [WEBHOOK INSTAGRAM] Recibido payload en /webhooks/instagram');

  try {
    const entry = payload?.entry?.[0];

    // Caso 1: Comentarios en Reels o Posts (OpenReply Trigger)
    if (entry?.changes?.[0]?.field === 'comments') {
      const changeVal = entry.changes[0].value;
      const commentId = changeVal?.id;
      const commentText = (changeVal?.text || '').trim();
      const mediaId = changeVal?.media?.id;
      const commenterUsername = changeVal?.from?.username || 'usuario_instagram';

      console.log(`💬 Comentario en Reel ${mediaId} de @${commenterUsername}: "${commentText}"`);

      // Buscar si hay campañas activas de OpenReply para este Reel
      const tenant = await basePrisma.tenant.findFirst({
        where: { slug: 'agustin-ramirez' },
      });

      if (tenant && commentId) {
        const campaigns = await basePrisma.flowDefinition.findMany({
          where: {
            tenantId: tenant.id,
            channel: 'INSTAGRAM',
            triggerType: 'REEL_COMMENT',
            isActive: true,
          },
        });

        // Buscar coincidencia de Reel ID y Palabras Clave
        for (const camp of campaigns) {
          const data = camp.triggerData as any;
          const targetReelId = data?.reelId;
          const keywords: string[] = data?.keywords || [];

          const matchesReel = !targetReelId || targetReelId === mediaId;
          const matchesKeyword =
            keywords.length === 0 ||
            keywords.some((kw) => commentText.toLowerCase().includes(kw.toLowerCase()));

          if (matchesReel && matchesKeyword) {
            console.log(`🎯 Match de campaña OpenReply: "${camp.title}" para @${commenterUsername}`);

            // 1. Responder públicamente al comentario (rotación aleatoria)
            const publicReplies: string[] = data?.publicReplies || [];
            if (publicReplies.length > 0) {
              const randomReply = publicReplies[Math.floor(Math.random() * publicReplies.length)];
              try {
                await replyToInstagramComment({
                  commentId,
                  message: randomReply,
                  tenantId: tenant.id,
                });
                console.log(`✨ Respuesta pública enviada a @${commenterUsername}: "${randomReply}"`);
              } catch (e) {
                console.error('Error enviando respuesta pública de Instagram:', e);
              }
            }

            // 2. Enviar DM Privado Inmediato (OpenReply)
            if (data?.privateDmText) {
              try {
                await sendInstagramOpenReplyDM({
                  commentId,
                  message: data.privateDmText,
                  tenantId: tenant.id,
                });
                console.log(`📩 DM OpenReply enviado a @${commenterUsername}`);

                // Guardar interacción en base de datos para la bandeja unificada
                let contact = await basePrisma.contact.findFirst({
                  where: { tenantId: tenant.id, instagramHandle: commenterUsername },
                });

                if (!contact) {
                  contact = await basePrisma.contact.create({
                    data: {
                      tenantId: tenant.id,
                      firstName: commenterUsername,
                      instagramHandle: commenterUsername,
                    },
                  });
                }

                let conversation = await basePrisma.conversation.findFirst({
                  where: { tenantId: tenant.id, contactId: contact.id, channel: 'INSTAGRAM' },
                });

                if (!conversation) {
                  conversation = await basePrisma.conversation.create({
                    data: {
                      tenantId: tenant.id,
                      contactId: contact.id,
                      channel: 'INSTAGRAM',
                      status: 'OPEN',
                      lastActivityAt: new Date(),
                    },
                  });
                }

                // Guardar comentario del usuario
                await basePrisma.message.create({
                  data: {
                    conversationId: conversation.id,
                    direction: 'INBOUND',
                    senderType: 'CONTACT',
                    content: `[Comentario en Reel]: ${commentText}`,
                    platformMessageId: commentId,
                    deliveryStatus: 'delivered',
                  },
                });

                // Guardar DM saliente
                const sentMsg = await basePrisma.message.create({
                  data: {
                    conversationId: conversation.id,
                    direction: 'OUTBOUND',
                    senderType: 'SYSTEM_CAMPAIGN',
                    content: data.privateDmText,
                    deliveryStatus: 'delivered',
                  },
                });

                if (io) {
                  io.emit('new_message', {
                    conversationId: conversation.id,
                    message: sentMsg,
                  });
                }
              } catch (e) {
                console.error('Error enviando OpenReply DM de Instagram:', e);
              }
            }

            break; // Regla ejecutada
          }
        }
      }
    }

    // Caso 2: Mensajes Directos Entrantes (DMs normales)
    const messaging = entry?.messaging?.[0];
    if (messaging && messaging.message && !messaging.message.is_echo) {
      const senderIgsid = messaging.sender?.id;
      const text = messaging.message.text || 'Mensaje multimedia recibido';
      const msgId = messaging.message.mid;

      const tenant = await basePrisma.tenant.findFirst({
        where: { slug: 'agustin-ramirez' },
      });

      if (tenant && senderIgsid) {
        let contact = await basePrisma.contact.findFirst({
          where: { tenantId: tenant.id, instagramHandle: senderIgsid },
        });

        if (!contact) {
          contact = await basePrisma.contact.create({
            data: {
              tenantId: tenant.id,
              firstName: `Usuario IG (${senderIgsid.slice(-4)})`,
              instagramHandle: senderIgsid,
            },
          });
        }

        let conversation = await basePrisma.conversation.findFirst({
          where: { tenantId: tenant.id, contactId: contact.id, channel: 'INSTAGRAM' },
        });

        if (!conversation) {
          conversation = await basePrisma.conversation.create({
            data: {
              tenantId: tenant.id,
              contactId: contact.id,
              channel: 'INSTAGRAM',
              status: 'OPEN',
              lastActivityAt: new Date(),
            },
          });
        }

        const savedMessage = await basePrisma.message.create({
          data: {
            conversationId: conversation.id,
            direction: 'INBOUND',
            senderType: 'CONTACT',
            content: text,
            platformMessageId: msgId,
            deliveryStatus: 'delivered',
          },
        });

        await basePrisma.conversation.update({
          where: { id: conversation.id },
          data: { lastActivityAt: new Date() },
        });

        if (io) {
          io.emit('new_message', {
            conversationId: conversation.id,
            message: savedMessage,
          });
        }

        console.log(`📩 Mensaje directo de Instagram recibido de ${senderIgsid}: "${text}"`);
      }
    }
  } catch (err) {
    console.error('Error al procesar webhook de Instagram:', err);
  }

  return reply.status(200).send({ received: true });
});

// --- TIKTOK BUSINESS MESSAGING API WEBHOOKS ---
fastify.get('/webhooks/tiktok', async (request, reply) => {
  const query = request.query as Record<string, string>;
  return reply.status(200).send(query['challenge'] || 'OK');
});

fastify.post('/webhooks/tiktok', async (request, reply) => {
  const payload = request.body;

  await webhooksInboundQueue.add('process-tiktok-message', {
    platform: 'tiktok',
    payload,
    receivedAt: new Date().toISOString(),
  });

  return reply.status(200).send({ received: true });
});

// Start Fastify server and attach Socket.io
async function startServer() {
  try {
    const address = await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`🚀 Omnia Worker Engine running at ${address}`);

    io = new SocketIOServer(fastify.server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    io.on('connection', (socket) => {
      console.log(`🔌 Client connected to chat socket: ${socket.id}`);

      socket.on('join_tenant', (tenantId: string) => {
        socket.join(`tenant:${tenantId}`);
      });

      socket.on('join_conversation', (conversationId: string) => {
        socket.join(`conversation:${conversationId}`);
      });

      socket.on('typing', (data: { conversationId: string; isTyping: boolean; senderName?: string }) => {
        socket.broadcast.emit('typing', data);
      });

      socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
      });
    });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default fastify;
