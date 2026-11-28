import { Queue, Worker, QueueEvents } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

export const redisConnection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  lazyConnect: true,
});

// Queues as specified in Section 1.2
export const webhooksInboundQueue = new Queue('webhooks-inbound', { connection: redisConnection });
export const broadcastOutboundQueue = new Queue('broadcast-outbound', { connection: redisConnection });
export const instagramGrowthQueue = new Queue('instagram-growth', { connection: redisConnection });

export interface WebhookJobData {
  platform: 'whatsapp' | 'instagram' | 'tiktok';
  signature?: string;
  payload: any;
  receivedAt: string;
}

export interface BroadcastJobData {
  broadcastId: string;
  tenantId: string;
  templateName: string;
  contactId: string;
  phone: string;
  variables: Record<string, string>;
}

export interface InstagramGrowthJobData {
  tenantId: string;
  commentId: string;
  mediaId: string;
  senderUsername: string;
  commentText: string;
}
