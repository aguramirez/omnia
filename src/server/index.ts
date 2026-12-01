import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { basePrisma } from '../lib/prisma';
import { replyToInstagramComment, sendInstagramOpenReplyDM, likeInstagramComment } from '../lib/instagram';
import { replyToTikTokComment, sendTikTokDirectMessage } from '../lib/tiktok';
import { encryptCredential } from '../lib/crypto';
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

  // Caso 1: Flujo OAuth de Meta (cuando el usuario hace clic en el link de login de Instagram)
  if (query.code) {
    const code = query.code;
    const appId = process.env.META_APP_ID || '2949937842043581';
    const appSecret = process.env.META_APP_SECRET || 'e5f0e87ea8e1e0dbfd0bdcdc595a20e5';
    const redirectUri = 'https://exerciser-negligent-handgrip.ngrok-free.dev/webhooks/instagram';

    try {
      console.log('🔑 Canjeando código OAuth de Instagram por Access Token...');
      const tokenRes = await fetch(
        `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&redirect_uri=${encodeURIComponent(
          redirectUri
        )}&code=${code}`
      );
      const tokenData = await tokenRes.json();

      if (tokenData.access_token) {
        let accessToken = tokenData.access_token;
        let igBusinessId = '17841400000000000';
        let igUsername = 'agustindev';
        let pageId = null;

        // Consultar cuentas de Facebook asociadas y la cuenta de Instagram conectada
        try {
          const accountsRes = await fetch(
            `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${accessToken}`
          );
          const accountsData = await accountsRes.json();

          if (accountsData.data && accountsData.data.length > 0) {
            const page = accountsData.data[0];
            pageId = page.id;
            if (page.access_token) {
              accessToken = page.access_token;
            }
            if (page.instagram_business_account) {
              igBusinessId = page.instagram_business_account.id;
              igUsername = page.instagram_business_account.username || 'agustindev';
            }
          }
        } catch (err) {
          console.warn('Advertencia al consultar cuentas vinculadas:', err);
        }

        const tenant = await basePrisma.tenant.findFirst({
          where: { slug: 'agustin-ramirez' },
        });

        if (tenant) {
          const encrypted = encryptCredential(accessToken);
          const existing = await basePrisma.channelIntegration.findFirst({
            where: { tenantId: tenant.id, channel: 'INSTAGRAM' },
          });

          if (existing) {
            await basePrisma.channelIntegration.update({
              where: { id: existing.id },
              data: {
                encryptedAccessToken: encrypted,
                facebookPageId: pageId,
                instagramBusinessId: igBusinessId,
                instagramUsername: igUsername,
                isActive: true,
              },
            });
          } else {
            await basePrisma.channelIntegration.create({
              data: {
                tenantId: tenant.id,
                channel: 'INSTAGRAM',
                encryptedAccessToken: encrypted,
                facebookPageId: pageId,
                instagramBusinessId: igBusinessId,
                instagramUsername: igUsername,
                isActive: true,
              },
            });
          }

          console.log(`✅ Instagram @${igUsername} conectado y guardado en Neon PostgreSQL exitosamente!`);
        }

        reply.type('text/html');
        return reply.send(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Omnia — Instagram Conectado</title>
              <meta charset="utf-8">
              <style>
                body {
                  background-color: #090d16;
                  color: #ffffff;
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  height: 100vh;
                  margin: 0;
                }
                .card {
                  background: #111827;
                  border: 1px solid #1f2937;
                  border-radius: 20px;
                  padding: 40px;
                  text-align: center;
                  max-width: 440px;
                  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
                }
                .icon {
                  width: 64px;
                  height: 64px;
                  background: linear-gradient(135deg, #f59e0b, #ec4899, #8b5cf6);
                  border-radius: 50%;
                  display: inline-flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 32px;
                  margin-bottom: 20px;
                }
                h2 { margin: 0 0 10px; font-size: 24px; font-weight: 700; }
                p { color: #9ca3af; font-size: 14px; line-height: 1.6; margin-bottom: 24px; }
                .btn {
                  display: inline-block;
                  background: linear-gradient(to right, #ec4899, #8b5cf6);
                  color: white;
                  text-decoration: none;
                  padding: 12px 28px;
                  border-radius: 12px;
                  font-weight: 600;
                  font-size: 14px;
                  box-shadow: 0 4px 14px 0 rgba(236, 72, 153, 0.39);
                }
              </style>
            </head>
            <body>
              <div class="card">
                <div class="icon">📸</div>
                <h2>¡Instagram Conectado!</h2>
                <p>Tu cuenta <strong>@${igUsername}</strong> ha sido verificada y conectada exitosamente a Omnia por la API oficial de Meta.</p>
                <a href="http://localhost:3000/instagram" class="btn">Ir a Omnia Panel</a>
              </div>
            </body>
          </html>
        `);
      }
    } catch (err) {
      console.error('Error al procesar OAuth de Instagram:', err);
    }
  }

  // Caso 2: Verificación de Webhooks de Meta (hub.challenge)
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

          const matchesReel = !targetReelId || targetReelId === mediaId || targetReelId === 'NEXT_POST';
          const matchesKeyword =
            keywords.length === 0 ||
            keywords.some((kw) => commentText.toLowerCase().includes(kw.toLowerCase()));

          if (matchesReel && matchesKeyword) {
            console.log(`🎯 Match de campaña OpenReply: "${camp.title}" para @${commenterUsername}`);

            // Si era la regla de "Próximo Post", vincularla automáticamente a este nuevo Reel
            if (targetReelId === 'NEXT_POST' && mediaId) {
              try {
                await basePrisma.flowDefinition.update({
                  where: { id: camp.id },
                  data: {
                    triggerData: { ...data, reelId: mediaId, boundAt: new Date().toISOString() },
                    title: `Campaña Reel: ${mediaId}`,
                  },
                });
                console.log(`🔗 Regla de "Próximo Post" vinculada permanentemente al Reel ${mediaId}!`);
              } catch (err) {
                console.warn('Advertencia vinculando Próximo Post:', err);
              }
            }

            // 1. Dar "Me Gusta" al comentario si está activado
            if (data?.autoLike) {
              try {
                await likeInstagramComment({
                  commentId,
                  tenantId: tenant.id,
                });
                console.log(`❤️ Me Gusta automático enviado al comentario de @${commenterUsername}`);
              } catch (e) {
                console.warn('Advertencia en Auto-Like:', e);
              }
            }

            // 2. Responder públicamente al comentario (rotación aleatoria)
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

            // 3. Enviar DM Privado Inmediato (OpenReply con soporte de botones interactivos)
            if (data?.privateDmText) {
              try {
                const dmResult = await sendInstagramOpenReplyDM({
                  commentId,
                  message: data.privateDmText,
                  buttons: data.buttons,
                  tenantId: tenant.id,
                });
                console.log(`📩 DM OpenReply enviado a @${commenterUsername}:`, dmResult);
                const recipientIgsid = dmResult?.recipient_id;

                // Guardar interacción en base de datos para la bandeja unificada
                let contact = await basePrisma.contact.findFirst({
                  where: {
                    tenantId: tenant.id,
                    OR: [
                      { instagramHandle: commenterUsername },
                      ...(recipientIgsid ? [{ customAttributes: { path: ['igsid'], equals: recipientIgsid } }] : []),
                    ],
                  },
                });

                if (!contact) {
                  contact = await basePrisma.contact.create({
                    data: {
                      tenantId: tenant.id,
                      firstName: commenterUsername,
                      instagramHandle: commenterUsername,
                      customAttributes: recipientIgsid ? { igsid: recipientIgsid } : undefined,
                    },
                  });
                } else if (recipientIgsid && !(contact.customAttributes as any)?.igsid) {
                  await basePrisma.contact.update({
                    where: { id: contact.id },
                    data: {
                      customAttributes: { ...(contact.customAttributes as any), igsid: recipientIgsid },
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

    // Caso 2: Mensajes Directos Entrantes (DMs normales de Instagram o Page)
    const messagingList = entry?.messaging || [];
    for (const messaging of messagingList) {
      if (messaging && messaging.message && !messaging.message.is_echo) {
        const senderIgsid = messaging.sender?.id;
        const text = messaging.message.text || 'Mensaje multimedia recibido';
        const msgId = messaging.message.mid;

        console.log(`📩 Inbound DM recibido de Instagram IGSID ${senderIgsid}: "${text}"`);

        const tenant = await basePrisma.tenant.findFirst({
          where: { slug: 'agustin-ramirez' },
        });

        if (tenant && senderIgsid) {
          // Buscar contacto por igsid o instagramHandle
          let contact = await basePrisma.contact.findFirst({
            where: {
              tenantId: tenant.id,
              OR: [
                { instagramHandle: senderIgsid },
                { customAttributes: { path: ['igsid'], equals: senderIgsid } },
              ],
            },
          });

          if (!contact) {
            contact = await basePrisma.contact.create({
              data: {
                tenantId: tenant.id,
                firstName: `Usuario IG (${senderIgsid.slice(-4)})`,
                instagramHandle: senderIgsid,
                customAttributes: { igsid: senderIgsid },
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

          console.log(`💬 Inbound DM guardado en Neon y emitido por Socket.io para conversación ${conversation.id}`);
        }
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
  const payload = request.body as any;
  console.log('🔔 [WEBHOOK TIKTOK] Evento recibido en /webhooks/tiktok');

  // Challenge verification via POST (algunos endpoints de TikTok envían challenge en JSON)
  if (payload?.challenge) {
    return reply.status(200).send({ challenge: payload.challenge });
  }

  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (tenant) {
      const eventType = payload?.event || payload?.type || '';
      const content = typeof payload?.content === 'string' ? JSON.parse(payload.content) : payload?.content || payload;

      // Caso 1: Mensaje Directo Entrante en TikTok Business Messaging
      if (eventType === 'im_receive_msg' || eventType === 'receive_message' || content?.text?.body || content?.message) {
        const senderOpenId = content?.from || content?.sender?.open_id || payload?.user_openid || `tt_${Date.now()}`;
        const tiktokConvId = content?.conversation_id || senderOpenId;
        const senderName = content?.sender?.display_name || content?.from_user || `TikTok (${String(senderOpenId).slice(-4)})`;
        const textBody = content?.text?.body || content?.message?.text || 'Mensaje multimedia de TikTok';
        const msgId = content?.message_id || `tt_in_${Date.now()}`;

        let contact = await basePrisma.contact.findFirst({
          where: {
            tenantId: tenant.id,
            OR: [
              { tiktokUsername: senderOpenId },
              { customAttributes: { path: ['tiktokOpenId'], equals: senderOpenId } },
            ],
          },
        });

        if (!contact) {
          contact = await basePrisma.contact.create({
            data: {
              tenantId: tenant.id,
              firstName: senderName,
              tiktokUsername: senderName,
              sourceOrigin: 'TikTok DM Directo',
              customAttributes: {
                tiktokOpenId: senderOpenId,
                tiktokConversationId: tiktokConvId,
              },
            },
          });
        }

        let conversation = await basePrisma.conversation.findFirst({
          where: { tenantId: tenant.id, contactId: contact.id, channel: 'TIKTOK' },
        });

        const isNewConversation = !conversation;
        if (!conversation) {
          conversation = await basePrisma.conversation.create({
            data: {
              tenantId: tenant.id,
              contactId: contact.id,
              channel: 'TIKTOK',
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
            content: textBody,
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

        // Si es primera conversación y hay campaña de bienvenida de TikTok activa
        if (isNewConversation) {
          const welcomeFlow = await basePrisma.flowDefinition.findFirst({
            where: { tenantId: tenant.id, channel: 'TIKTOK', triggerType: 'WELCOME', isActive: true },
          });
          const welcomeText = (welcomeFlow?.triggerData as any)?.welcomeText;
          if (welcomeText) {
            try {
              await sendTikTokDirectMessage({
                recipientId: senderOpenId,
                conversationId: tiktokConvId,
                message: welcomeText,
                tenantId: tenant.id,
              });
            } catch (e) {
              console.warn('Advertencia enviando bienvenida TikTok:', e);
            }
          }
        }
      }

      // Caso 2: Comentario en Video de TikTok (Automatización por palabra clave)
      if (eventType === 'comment.update' || eventType === 'video_comment' || content?.comment_id) {
        const videoId = content?.video_id;
        const commentId = content?.comment_id;
        const commentText = (content?.text || '').trim();

        if (videoId && commentId && commentText) {
          const campaigns = await basePrisma.flowDefinition.findMany({
            where: { tenantId: tenant.id, channel: 'TIKTOK', triggerType: 'REEL_COMMENT', isActive: true },
          });

          for (const camp of campaigns) {
            const data = camp.triggerData as any;
            const keywords: string[] = data?.keywords || [];
            const matchesVideo = !data?.videoId || data.videoId === videoId;
            const matchesKeyword =
              keywords.length === 0 ||
              keywords.some((kw) => commentText.toLowerCase().includes(kw.toLowerCase()));

            if (matchesVideo && matchesKeyword) {
              const replies: string[] = data?.publicReplies || [];
              if (replies.length > 0) {
                const chosen = replies[Math.floor(Math.random() * replies.length)];
                await replyToTikTokComment({
                  videoId,
                  commentId,
                  text: chosen,
                  tenantId: tenant.id,
                });
              }
              break;
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Error procesando webhook de TikTok:', err);
  }

  try {
    await webhooksInboundQueue.add('process-tiktok-message', {
      platform: 'tiktok',
      payload,
      receivedAt: new Date().toISOString(),
    });
  } catch {
    // BullMQ fallback en desarrollo local
  }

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
