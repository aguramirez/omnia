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
  views?: number;
  activeCampaign?: {
    id: string;
    keywords: string[];
    publicReplies: string[];
    privateDmText: string;
    autoLike: boolean;
    isActive: boolean;
    buttons?: Array<{ title: string; url?: string; payload?: string }>;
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
 * Da "Me Gusta" a un comentario en Instagram
 * POST https://graph.facebook.com/v21.0/{ig_user_id}/likes
 * Requiere permiso: instagram_manage_engagement en Meta
 */
export async function likeInstagramComment({
  commentId,
  tenantId,
}: {
  commentId: string;
  tenantId?: string;
}) {
  const { accessToken, instagramBusinessId } = await getInstagramCredentials(tenantId);
  if (!accessToken || !instagramBusinessId) {
    return { success: false, reason: 'No token or businessId' };
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v21.0/${instagramBusinessId}/likes`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        comment_id: commentId,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      console.warn('⚠️ Meta Like API Notice (requiere permiso instagram_manage_engagement):', data.error?.message || data);
      return { success: false, error: data.error };
    }
    return { success: true, data };
  } catch (err) {
    console.warn('Error liking Instagram comment:', err);
    return { success: false, error: err };
  }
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
 * POST https://graph.facebook.com/v21.0/{instagram_business_id}/messages
 */
export async function sendInstagramOpenReplyDM({
  commentId,
  message,
  buttons,
  tenantId,
}: {
  commentId: string;
  message: string;
  buttons?: Array<{ title: string; url?: string; payload?: string }>;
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

  // Si hay botones configurados, enviamos Generic Template
  let bodyPayload: any;
  if (buttons && buttons.length > 0) {
    bodyPayload = {
      recipient: { comment_id: commentId },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'generic',
            elements: [
              {
                title: message.slice(0, 80),
                subtitle: message.length > 80 ? message.slice(80, 160) : 'Elegí una opción:',
                buttons: buttons.map((b) =>
                  b.url
                    ? { type: 'web_url', url: b.url, title: b.title }
                    : { type: 'postback', title: b.title, payload: b.payload || b.title }
                ),
              },
            ],
          },
        },
      },
    };
  } else {
    bodyPayload = {
      recipient: { comment_id: commentId },
      message: { text: message },
    };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Instagram API Error (OpenReply DM):', data);
    throw new Error(data.error?.message || 'Error al enviar DM OpenReply en Instagram');
  }

  return data;
}

/**
 * Envía un mensaje directo estándar de Instagram por IGSID (con soporte opcional de botones)
 */
export async function sendInstagramDirectMessage({
  recipientIgsid,
  message,
  buttons,
  tenantId,
}: {
  recipientIgsid: string;
  message: string;
  buttons?: Array<{ title: string; url?: string; payload?: string }>;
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

  let bodyPayload: any;
  if (buttons && buttons.length > 0) {
    bodyPayload = {
      recipient: { id: recipientIgsid },
      message: {
        attachment: {
          type: 'template',
          payload: {
            template_type: 'generic',
            elements: [
              {
                title: message.slice(0, 80),
                subtitle: message.length > 80 ? message.slice(80, 160) : 'Elegí una opción:',
                buttons: buttons.map((b) =>
                  b.url
                    ? { type: 'web_url', url: b.url, title: b.title }
                    : { type: 'postback', title: b.title, payload: b.payload || b.title }
                ),
              },
            ],
          },
        },
      },
    };
  } else {
    bodyPayload = {
      recipient: { id: recipientIgsid },
      message: { text: message },
    };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Instagram API Error (Direct Message):', data);
    throw new Error(data.error?.message || 'Error al enviar mensaje directo de Instagram');
  }

  return data;
}
