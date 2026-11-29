import dotenv from 'dotenv';
dotenv.config();

import { basePrisma } from '../src/lib/prisma';

async function main() {
  const tenant = await basePrisma.tenant.findFirst({
    where: { slug: 'agustin-ramirez' },
  });

  if (!tenant) return;

  const phone = '5493885056441';

  let contact = await basePrisma.contact.findFirst({
    where: { tenantId: tenant.id, phone },
  });

  if (!contact) {
    contact = await basePrisma.contact.create({
      data: {
        tenantId: tenant.id,
        phone,
        firstName: 'Agustin',
        lastName: 'Ramirez',
      },
    });
  }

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

  // Insertar el mensaje enviado
  await basePrisma.message.create({
    data: {
      conversationId: conversation.id,
      direction: 'OUTBOUND',
      senderType: 'HUMAN_AGENT',
      content: '¡Hola Agustín! 🚀 Mensaje de prueba enviado exitosamente desde Omnia y Meta WhatsApp Cloud API.',
      deliveryStatus: 'delivered',
    },
  });

  console.log('✅ Mensaje histórico guardado en Neon para la conversación de Agustín');
}

main().catch(console.error).finally(() => basePrisma.$disconnect());
