import dotenv from 'dotenv';
dotenv.config();

import { basePrisma } from '../src/lib/prisma';
import { encryptCredential } from '../src/lib/crypto';

async function main() {
  const tenantSlug = 'agustin-ramirez';
  const tenant = await basePrisma.tenant.findUnique({
    where: { slug: tenantSlug },
  });

  if (!tenant) {
    console.error('Tenant not found');
    process.exit(1);
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN!;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const encryptedToken = encryptCredential(token);

  const integration = await basePrisma.channelIntegration.upsert({
    where: {
      tenantId_channel_phoneNumberId: {
        tenantId: tenant.id,
        channel: 'WHATSAPP',
        phoneNumberId,
      },
    },
    update: {
      encryptedAccessToken: encryptedToken,
      isActive: true,
      displayPhoneNumber: '+54 9 388 505-6441',
    },
    create: {
      tenantId: tenant.id,
      channel: 'WHATSAPP',
      phoneNumberId,
      displayPhoneNumber: '+54 9 388 505-6441',
      encryptedAccessToken: encryptedToken,
      isActive: true,
    },
  });

  console.log('✅ Integración de WhatsApp guardada en Neon PostgreSQL (Cifrada con AES-256-GCM):');
  console.log(`- ID: ${integration.id}`);
  console.log(`- Canal: ${integration.channel}`);
  console.log(`- Phone Number ID: ${integration.phoneNumberId}`);
  console.log(`- Tenant: ${tenant.name}`);
}

main()
  .catch(console.error)
  .finally(() => basePrisma.$disconnect());
