import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { basePrisma } from '../lib/prisma';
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

  if (mode === 'subscribe' && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    return reply.status(200).send(challenge);
  }
  return reply.status(403).send('Verification token mismatch');
});

fastify.post('/webhooks/instagram', async (request, reply) => {
  const payload = request.body as any;

  // Distinguish comments (OpenReply) vs DMs
  if (payload?.entry?.[0]?.changes?.[0]?.field === 'comments') {
    await instagramGrowthQueue.add('process-instagram-comment', {
      platform: 'instagram',
      payload,
      receivedAt: new Date().toISOString(),
    });
  } else {
    await webhooksInboundQueue.add('process-instagram-direct', {
      platform: 'instagram',
      payload,
      receivedAt: new Date().toISOString(),
    });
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
