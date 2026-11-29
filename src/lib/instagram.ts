import { basePrisma } from './prisma';
import { decryptCredential } from './crypto';

export interface InstagramReel {
  id: string;
  caption: string;
  mediaType: 'VIDEO' | 'IMAGE' | 'CAROUSEL_ALBUM';
  mediaProductType: 'REELS' | 'FEED' | 'STORY';
  mediaUrl?: string;
  thumbnailUrl?: string;
  permalink: string;
  timestamp: string;
  likeCount: number;
  commentsCount: number;
  activeCampaign?: {
    id: string;
    keywords: string[];
    publicReplies: string[];
    privateDmText: string;
    autoLike: boolean;
    isActive: boolean;
  };
}

/**
 * Obtiene las credenciales activas de Instagram para un Tenant
 */
export async function getInstagramCredentials(tenantId?: string) {
  let accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  let instagramBusinessId = process.env.INSTAGRAM_BUSINESS_ID || '17841400000000000';
  let instagramUsername = process.env.INSTAGRAM_USERNAME || 'agustindev';

  if (tenantId) {
    const integration = await basePrisma.channelIntegration.findFirst({
      where: {
        tenantId,
        channel: 'INSTAGRAM',
        isActive: true,
      },
    });

    if (integration) {
      if (integration.encryptedAccessToken) {
        accessToken = decryptCredential(integration.encryptedAccessToken);
      }
      if (integration.instagramBusinessId) {
        instagramBusinessId = integration.instagramBusinessId;
      }
      if (integration.instagramUsername) {
        instagramUsername = integration.instagramUsername;
      }
    }
  }

  return {
    accessToken,
    instagramBusinessId,
    instagramUsername,
  };
}

/**
 * Responde públicamente a un comentario de un Reel o Post de Instagram
 * POST https://graph.facebook.com/v21.0/{comment-id}/replies
 */
export async function replyToInstagramComment({
  commentId,
  message,
  tenantId,
}: {
  commentId: string;
  message: string;
  tenantId?: string;
}) {
  const { accessToken } = await getInstagramCredentials(tenantId);
  if (!accessToken) {
    console.warn('⚠️ No hay token de Instagram configurado. Simulando respuesta pública:', message);
    return { success: true, simulated: true, id: `sim_reply_${Date.now()}` };
  }

  const response = await fetch(`https://graph.facebook.com/v21.0/${commentId}/replies`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message }),
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Instagram API Error (Comment Reply):', data);
    throw new Error(data.error?.message || 'Error al responder comentario en Instagram');
  }

  return data;
}

/**
 * OpenReply: Envía un mensaje directo privado (DM) en respuesta a un comentario.
 * Meta permite enviar un DM a quien comentó usando el `comment_id`.
 * POST https://graph.facebook.com/v21.0/me/messages
 * Recipient: { comment_id: string }
 */
export async function sendInstagramOpenReplyDM({
  commentId,
  message,
  tenantId,
}: {
  commentId: string;
  message: string;
  tenantId?: string;
}) {
  const { accessToken, instagramBusinessId } = await getInstagramCredentials(tenantId);
  if (!accessToken) {
    console.warn('⚠️ No hay token de Instagram configurado. Simulando OpenReply DM:', message);
    return { success: true, simulated: true, id: `sim_dm_${Date.now()}` };
  }

  const endpoint = instagramBusinessId && !instagramBusinessId.startsWith('17841400000000000')
    ? `https://graph.facebook.com/v21.0/${instagramBusinessId}/messages`
    : `https://graph.facebook.com/v21.0/me/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      recipient: {
        comment_id: commentId,
      },
      message: {
        text: message,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Instagram API Error (OpenReply DM):', data);
    throw new Error(data.error?.message || 'Error al enviar DM OpenReply en Instagram');
  }

  return data;
}

/**
 * Envía un mensaje directo estándar de Instagram por IGSID
 */
export async function sendInstagramDirectMessage({
  recipientIgsid,
  message,
  tenantId,
}: {
  recipientIgsid: string;
  message: string;
  tenantId?: string;
}) {
  const { accessToken, instagramBusinessId } = await getInstagramCredentials(tenantId);
  if (!accessToken) {
    console.warn('⚠️ No hay token de Instagram configurado. Simulando Direct Message:', message);
    return { success: true, simulated: true, id: `sim_direct_${Date.now()}` };
  }

  const endpoint = instagramBusinessId && !instagramBusinessId.startsWith('17841400000000000')
    ? `https://graph.facebook.com/v21.0/${instagramBusinessId}/messages`
    : `https://graph.facebook.com/v21.0/me/messages`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      recipient: {
        id: recipientIgsid,
      },
      message: {
        text: message,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Instagram API Error (Direct Message):', data);
    throw new Error(data.error?.message || 'Error al enviar mensaje directo de Instagram');
  }

  return data;
}
