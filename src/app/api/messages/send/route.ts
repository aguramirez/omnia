import { NextResponse } from 'next/server';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { basePrisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { to, text, channel = 'WHATSAPP' } = await request.json();

    if (!to || !text) {
      return NextResponse.json(
        { error: 'Parámetros "to" y "text" requeridos' },
        { status: 400 }
      );
    }

    // 1. Obtener Tenant principal
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no configurado' }, { status: 404 });
    }

    // Formatear teléfono a E.164
    const cleanPhone = to.replace(/^\+/, '').replace(/\s+/g, '');

    // 2. Buscar o crear Contacto en Neon
    let contact = await basePrisma.contact.findFirst({
      where: {
        tenantId: tenant.id,
        phone: cleanPhone,
      },
    });

    if (!contact) {
      contact = await basePrisma.contact.create({
        data: {
          tenantId: tenant.id,
          phone: cleanPhone,
          firstName: 'Agustin Ramirez',
          lastName: '(WhatsApp)',
        },
      });
    }

    // 3. Buscar o crear Conversación en Neon
    let conversation = await basePrisma.conversation.findFirst({
      where: {
        tenantId: tenant.id,
        contactId: contact.id,
        channel: 'WHATSAPP',
      },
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

    // 4. Guardar Mensaje saliente en Neon
    const messageRecord = await basePrisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'OUTBOUND',
        senderType: 'HUMAN_AGENT',
        content: text,
        deliveryStatus: 'sending',
      },
    });

    // 5. Despachar a través de Meta WhatsApp Cloud API
    let metaResult: any = null;
    if (channel === 'WHATSAPP') {
      metaResult = await sendWhatsAppMessage({
        to: cleanPhone,
        text,
        tenantId: tenant.id,
      });

      const platformMessageId = metaResult.messages?.[0]?.id;

      // Actualizar estado con el ID real de Meta
      await basePrisma.message.update({
        where: { id: messageRecord.id },
        data: {
          platformMessageId,
          deliveryStatus: 'sent',
        },
      });

      await basePrisma.conversation.update({
        where: { id: conversation.id },
        data: { lastActivityAt: new Date() },
      });
    }

    // Notificar al servidor de WebSockets para actualizar clientes en tiempo real
    try {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';
      fetch(`${wsUrl}/internal/broadcast-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversation.id,
          message: messageRecord,
        }),
      }).catch(() => {});
    } catch {}

    return NextResponse.json({
      success: true,
      message: messageRecord,
      platformMessageId: metaResult?.messages?.[0]?.id,
    });
  } catch (error: any) {
    console.error('Error al despachar mensaje:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno al enviar mensaje' },
      { status: 500 }
    );
  }
}
