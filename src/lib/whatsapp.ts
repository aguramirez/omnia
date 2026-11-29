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

  // If tenantId provided, fetch decrypted credentials from Neon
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

  // Format recipient (remove + if present)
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
