import { basePrisma } from './prisma';
import { decryptCredential } from './crypto';

interface SendWhatsAppMessageParams {
  to: string; // E.164 phone number, e.g. "5493885056441"
  text: string;
  tenantId?: string;
}

/**
 * Sends a WhatsApp message via Meta Cloud API using the tenant's registered credentials
 * or the default environment variables.
 */
export async function sendWhatsAppMessage({
  to,
  text,
  tenantId,
}: SendWhatsAppMessageParams) {
  let accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  let phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '1111677452028819';

  if (tenantId) {
    const integration = await basePrisma.channelIntegration.findFirst({
      where: {
        tenantId,
        channel: 'WHATSAPP',
        isActive: true,
      },
    });

    if (integration && integration.encryptedAccessToken && integration.phoneNumberId) {
      accessToken = decryptCredential(integration.encryptedAccessToken);
      phoneNumberId = integration.phoneNumberId;
    }
  }

  if (!accessToken) {
    throw new Error('WhatsApp access token not configured');
  }

  const cleanPhone = to.replace(/^\+/, '').replace(/\s+/g, '');

  const response = await fetch(
    `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'text',
        text: {
          body: text,
        },
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error('Meta Cloud API Error:', data);
    throw new Error(data.error?.message || 'Error sending WhatsApp message');
  }

  return data;
}

/**
 * Envía un mensaje interactivo con botones de respuesta rápida a WhatsApp
 * Meta Cloud API soporta hasta 3 botones interactivos por mensaje.
 */
export async function sendWhatsAppInteractiveButtons({
  to,
  bodyText,
  buttons,
  headerText,
  footerText = 'Omnia Automation Suite',
  tenantId,
}: {
  to: string;
  bodyText: string;
  buttons: Array<{ id: string; title: string }>;
  headerText?: string;
  footerText?: string;
  tenantId?: string;
}) {
  let accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  let phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || '1111677452028819';

  if (tenantId) {
    const integration = await basePrisma.channelIntegration.findFirst({
      where: {
        tenantId,
        channel: 'WHATSAPP',
        isActive: true,
      },
    });

    if (integration && integration.encryptedAccessToken && integration.phoneNumberId) {
      accessToken = decryptCredential(integration.encryptedAccessToken);
      phoneNumberId = integration.phoneNumberId;
    }
  }

  if (!accessToken) {
    throw new Error('WhatsApp access token not configured');
  }

  const cleanPhone = to.replace(/^\+/, '').replace(/\s+/g, '');

  const interactivePayload: any = {
    type: 'button',
    body: { text: bodyText },
    action: {
      buttons: buttons.slice(0, 3).map((btn) => ({
        type: 'reply',
        reply: {
          id: btn.id,
          title: btn.title.slice(0, 20), // Máx 20 caracteres por botón según spec de Meta
        },
      })),
    },
  };

  if (headerText) {
    interactivePayload.header = { type: 'text', text: headerText };
  }
  if (footerText) {
    interactivePayload.footer = { text: footerText };
  }

  const response = await fetch(
    `https://graph.facebook.com/v25.0/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: cleanPhone,
        type: 'interactive',
        interactive: interactivePayload,
      }),
    }
  );

  const data = await response.json();
  if (!response.ok) {
    console.error('Meta Cloud API Error (Interactive WhatsApp):', data);
    throw new Error(data.error?.message || 'Error sending WhatsApp interactive message');
  }

  return data;
}
