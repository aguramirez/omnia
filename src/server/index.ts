import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'crypto';
import dotenv from 'dotenv';
import {
  webhooksInboundQueue,
  broadcastOutboundQueue,
  instagramGrowthQueue,
} from './queues';

dotenv.config();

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

// Health check endpoint
fastify.get('/health', async () => {
  return { status: 'ok', service: 'Omnia Worker Engine', timestamp: new Date().toISOString() };
});

// --- WHATSAPP CLOUD API WEBHOOKS ---
fastify.get('/webhooks/whatsapp', async (request, reply) => {
  const query = request.query as Record<string, string>;
  const mode = query['hub.mode'];
  const token = query['hub.verify_token'];
  const challenge = query['hub.challenge'];

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (mode === 'subscribe' && token === expectedToken) {
    return reply.status(200).send(challenge);
  }
  return reply.status(403).send('Verification token mismatch');
});

fastify.post('/webhooks/whatsapp', async (request, reply) => {
  const signature = request.headers['x-hub-signature-256'] as string;
  const payload = request.body;

  // Enqueue in BullMQ immediately and respond 200 OK (< 200ms)
  await webhooksInboundQueue.add('process-whatsapp-message', {
    platform: 'whatsapp',
    signature,
    payload,
    receivedAt: new Date().toISOString(),
  });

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

    const io = new SocketIOServer(fastify.server, {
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
