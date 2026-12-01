import { NextResponse } from 'next/server';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { sendInstagramDirectMessage } from '@/lib/instagram';
import { sendTikTokDirectMessage } from '@/lib/tiktok';
import { basePrisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const { conversationId, to, text, channel = 'WHATSAPP' } = await request.json();

    if (!text) {
      return NextResponse.json(
        { error: 'Parámetro "text" requerido' },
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

    let conversation: any = null;
    let contact: any = null;

    // Si viene conversationId, usar la conversación existente
    if (conversationId) {
      conversation = await basePrisma.conversation.findUnique({
        where: { id: conversationId },
        include: { contact: true },
      });
      if (conversation) {
        contact = conversation.contact;
      }
    }

    // Si no se encontró por conversationId, buscar o crear contacto y conversación
    if (!conversation) {
      if (channel === 'INSTAGRAM') {
        const targetHandle = to || 'usuario_instagram';
        contact = await basePrisma.contact.findFirst({
          where: {
            tenantId: tenant.id,
            OR: [
              { instagramHandle: targetHandle },
              { customAttributes: { path: ['igsid'], equals: targetHandle } },
            ],
          },
        });

        if (!contact) {
          contact = await basePrisma.contact.create({
            data: {
              tenantId: tenant.id,
              firstName: targetHandle,
              instagramHandle: targetHandle,
              customAttributes: { igsid: targetHandle },
            },
          });
        }

        conversation = await basePrisma.conversation.findFirst({
          where: {
            tenantId: tenant.id,
            contactId: contact.id,
            channel: 'INSTAGRAM',
          },
        });

        if (!conversation) {
          conversation = await basePrisma.conversation.create({
            data: {
              tenantId: tenant.id,
              contactId: contact.id,
              channel: 'INSTAGRAM',
              status: 'OPEN',
              lastActivityAt: new Date(),
            },
          });
        }
      } else {
        // WhatsApp por defecto
        const cleanPhone = (to || '').replace(/^\+/, '').replace(/\s+/g, '');
        contact = await basePrisma.contact.findFirst({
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
              firstName: 'Contacto',
              lastName: '(WhatsApp)',
            },
          });
        }

        conversation = await basePrisma.conversation.findFirst({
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
      }
    }

    // 2. Guardar mensaje saliente en Neon
    const messageRecord = await basePrisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'OUTBOUND',
        senderType: 'HUMAN_AGENT',
        content: text,
        deliveryStatus: 'sending',
      },
    });

    let platformMsgId = null;

    // 3. Despachar a la red social correspondiente
    if (conversation.channel === 'INSTAGRAM') {
      const igsid = (contact?.customAttributes as any)?.igsid || contact?.instagramHandle || to;
      console.log(`📤 Despachando mensaje saliente a Instagram IGSID ${igsid}...`);

      const igResult = await sendInstagramDirectMessage({
        recipientIgsid: igsid,
        message: text,
        tenantId: tenant.id,
      });

      platformMsgId = igResult?.message_id;

      await basePrisma.message.update({
        where: { id: messageRecord.id },
        data: {
          platformMessageId: platformMsgId,
          deliveryStatus: 'delivered',
        },
      });

      await basePrisma.conversation.update({
        where: { id: conversation.id },
        data: { lastActivityAt: new Date() },
      });
    } else if (conversation.channel === 'TIKTOK') {
      const ttConvId = (contact?.customAttributes as any)?.tiktokConversationId;
      const ttRecipient = (contact?.customAttributes as any)?.tiktokOpenId || contact?.tiktokUsername || to;
      console.log(`📤 Despachando mensaje saliente a TikTok ${ttRecipient}...`);

      const ttResult = await sendTikTokDirectMessage({
        recipientId: ttRecipient,
        conversationId: ttConvId,
        message: text,
        tenantId: tenant.id,
      });

      platformMsgId = ttResult?.message_id;

      await basePrisma.message.update({
        where: { id: messageRecord.id },
        data: {
          platformMessageId: platformMsgId,
          deliveryStatus: 'delivered',
        },
      });

      await basePrisma.conversation.update({
        where: { id: conversation.id },
        data: { lastActivityAt: new Date() },
      });
    } else {
      // WhatsApp
      const cleanPhone = (contact?.phone || to || '').replace(/^\+/, '').replace(/\s+/g, '');
      console.log(`📤 Despachando mensaje saliente a WhatsApp ${cleanPhone}...`);

      const metaResult = await sendWhatsAppMessage({
        to: cleanPhone,
        text,
        tenantId: tenant.id,
      });

      platformMsgId = metaResult.messages?.[0]?.id;

      await basePrisma.message.update({
        where: { id: messageRecord.id },
        data: {
          platformMessageId: platformMsgId,
          deliveryStatus: 'sent',
        },
      });

      await basePrisma.conversation.update({
        where: { id: conversation.id },
        data: { lastActivityAt: new Date() },
      });
    }

    // 4. Notificar por WebSocket para actualización en vivo del chat
    try {
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';
      fetch(`${wsUrl}/internal/broadcast-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: conversation.id,
          message: {
            ...messageRecord,
            platformMessageId: platformMsgId,
            deliveryStatus: 'delivered',
          },
        }),
      }).catch(() => {});
    } catch {}

    return NextResponse.json({
      success: true,
      message: messageRecord,
      platformMessageId: platformMsgId,
    });
  } catch (error: any) {
    console.error('Error al despachar mensaje:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno al enviar mensaje' },
      { status: 500 }
    );
  }
}
