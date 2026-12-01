import { basePrisma } from './prisma';
import { decryptCredential, encryptCredential } from './crypto';

export interface TikTokVideo {
  id: string;
  title: string;
  caption: string;
  thumbnailUrl?: string;
  shareUrl: string;
  createTime: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount: number;
  activeCampaign?: {
    id: string;
    keywords: string[];
    publicReplies: string[];
    privateDmText: string;
    isActive: boolean;
  };
}

/**
 * Obtiene las credenciales activas de TikTok para un Tenant
 */
export async function getTikTokCredentials(tenantId?: string) {
  let accessToken = process.env.TIKTOK_ACCESS_TOKEN || '';
  let tiktokBusinessId = process.env.TIKTOK_BUSINESS_ID || '';
  let tiktokUsername = process.env.TIKTOK_USERNAME || '';
  let isConnected = false;

  if (tenantId) {
    const integration = await basePrisma.channelIntegration.findFirst({
      where: {
        tenantId,
        channel: 'TIKTOK',
        isActive: true,
      },
    });

    if (integration) {
      isConnected = true;
      if (integration.encryptedAccessToken) {
        try {
          accessToken = decryptCredential(integration.encryptedAccessToken);
        } catch {
          accessToken = integration.encryptedAccessToken;
        }
      }
      if (integration.tiktokBusinessId) {
        tiktokBusinessId = integration.tiktokBusinessId;
      }
      if (integration.tiktokAdvertiserId) {
        tiktokUsername = integration.tiktokAdvertiserId;
      }
    }
  }

  return {
    accessToken,
    tiktokBusinessId,
    tiktokUsername,
    isConnected: isConnected || !!process.env.TIKTOK_ACCESS_TOKEN,
  };
}

/**
 * Genera la URL oficial de OAuth 2.0 de TikTok (1-Clic estilo ManyChat)
 */
export function buildTikTokOAuthUrl(state = 'omnia_tiktok_oauth') {
  const clientKey = process.env.TIKTOK_CLIENT_KEY || '';
  const redirectUri =
    process.env.TIKTOK_REDIRECT_URI ||
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/channels/tiktok/callback`;

  if (!clientKey) {
    return null;
  }

  // Scopes oficiales para Login Kit + Video List + Business Messaging
  const scopes = ['user.info.basic', 'user.info.profile', 'video.list'];
  const params = new URLSearchParams({
    client_key: clientKey,
    scope: scopes.join(','),
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
  });

  return `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
}

/**
 * Canjea el código OAuth de TikTok por Access Token + Open ID
 */
export async function exchangeTikTokCode(code: string) {
  const clientKey = process.env.TIKTOK_CLIENT_KEY || '';
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET || '';
  const redirectUri =
    process.env.TIKTOK_REDIRECT_URI ||
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/channels/tiktok/callback`;

  const body = new URLSearchParams({
    client_key: clientKey,
    client_secret: clientSecret,
    code,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
  });

  const res = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Cache-Control': 'no-cache',
    },
    body: body.toString(),
  });

  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error_description || data.error || 'Error canjeando código OAuth de TikTok');
  }

  return {
    accessToken: data.access_token as string,
    refreshToken: data.refresh_token as string | undefined,
    openId: data.open_id as string,
    expiresIn: data.expires_in as number,
    scope: data.scope as string,
  };
}

/**
 * Guarda o actualiza las credenciales cifradas de TikTok en Neon PostgreSQL
 */
export async function saveTikTokIntegration({
  tenantId,
  accessToken,
  tiktokBusinessId,
  tiktokUsername,
  expiresInSeconds,
}: {
  tenantId: string;
  accessToken: string;
  tiktokBusinessId: string;
  tiktokUsername?: string;
  expiresInSeconds?: number;
}) {
  const encrypted = encryptCredential(accessToken);
  const expiresAt = expiresInSeconds ? new Date(Date.now() + expiresInSeconds * 1000) : null;

  const existing = await basePrisma.channelIntegration.findFirst({
    where: { tenantId, channel: 'TIKTOK' },
  });

  if (existing) {
    return basePrisma.channelIntegration.update({
      where: { id: existing.id },
      data: {
        encryptedAccessToken: encrypted,
        tiktokBusinessId,
        tiktokAdvertiserId: tiktokUsername || existing.tiktokAdvertiserId,
        tokenExpiresAt: expiresAt,
        isActive: true,
      },
    });
  }

  return basePrisma.channelIntegration.create({
    data: {
      tenantId,
      channel: 'TIKTOK',
      encryptedAccessToken: encrypted,
      tiktokBusinessId,
      tiktokAdvertiserId: tiktokUsername || 'Cuenta TikTok',
      tokenExpiresAt: expiresAt,
      isActive: true,
    },
  });
}

/**
 * Envía un mensaje directo (DM) vía TikTok Business Messaging API v1.3
 * POST https://business-api.tiktok.com/open_api/v1.3/business/message/send/
 */
export async function sendTikTokDirectMessage({
  recipientId,
  conversationId,
  message,
  tenantId,
}: {
  recipientId: string;
  conversationId?: string;
  message: string;
  tenantId?: string;
}) {
  const { accessToken, tiktokBusinessId } = await getTikTokCredentials(tenantId);

  if (!accessToken || !tiktokBusinessId) {
    console.warn('⚠️ [TikTok] Credenciales de Business Messaging no configuradas. Modo simulación local.');
    return {
      message_id: `tt_sim_${Date.now()}`,
      simulated: true,
    };
  }

  const response = await fetch('https://business-api.tiktok.com/open_api/v1.3/business/message/send/', {
    method: 'POST',
    headers: {
      'Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      business_id: tiktokBusinessId,
      recipient_type: 'CONVERSATION',
      recipient: conversationId || recipientId,
      message_type: 'TEXT',
      text: {
        body: message,
      },
    }),
  });

  const data = await response.json();

  if (!response.ok || (data.code && data.code !== 0)) {
    throw new Error(data.message || `Error TikTok Business Messaging API (${response.status})`);
  }

  return {
    message_id: data?.data?.message_id || `tt_${Date.now()}`,
    raw: data,
  };
}

/**
 * Responde públicamente a un comentario en un video de TikTok
 * POST https://business-api.tiktok.com/open_api/v1.3/business/comment/reply/create/
 */
export async function replyToTikTokComment({
  videoId,
  commentId,
  text,
  tenantId,
}: {
  videoId: string;
  commentId: string;
  text: string;
  tenantId?: string;
}) {
  const { accessToken, tiktokBusinessId } = await getTikTokCredentials(tenantId);
  if (!accessToken || !tiktokBusinessId) {
    return { success: false, reason: 'Sin credenciales de TikTok Business' };
  }

  const response = await fetch('https://business-api.tiktok.com/open_api/v1.3/business/comment/reply/create/', {
    method: 'POST',
    headers: {
      'Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      business_id: tiktokBusinessId,
      video_id: videoId,
      comment_id: commentId,
      text,
    }),
  });

  const data = await response.json();
  if (!response.ok || (data.code && data.code !== 0)) {
    console.warn('⚠️ Error respondiendo comentario TikTok:', data);
    return { success: false, error: data.message };
  }

  return { success: true, data: data.data };
}

/**
 * Obtiene la lista de videos de TikTok usando Open API v2 (o fallback de demostración si aún no está conectado)
 */
export async function fetchTikTokUserVideos(accessToken: string): Promise<TikTokVideo[]> {
  try {
    const res = await fetch(
      'https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,cover_image_url,share_url,create_time,like_count,comment_count,share_count,view_count',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ max_count: 12 }),
      }
    );

    const data = await res.json();
    if (res.ok && data?.data?.videos) {
      return data.data.videos.map((v: any) => ({
        id: v.id,
        title: v.title || 'Video de TikTok',
        caption: v.video_description || v.title || 'Sin descripción',
        thumbnailUrl: v.cover_image_url,
        shareUrl: v.share_url || 'https://www.tiktok.com',
        createTime: v.create_time
          ? new Date(v.create_time * 1000).toISOString()
          : new Date().toISOString(),
        likeCount: v.like_count || 0,
        commentCount: v.comment_count || 0,
        shareCount: v.share_count || 0,
        viewCount: v.view_count || 0,
      }));
    }
  } catch (err) {
    console.warn('Error consultando videos reales de TikTok:', err);
  }
  return [];
}
