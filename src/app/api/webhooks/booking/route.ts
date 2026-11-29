import { NextResponse } from 'next/server';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { basePrisma } from '@/lib/prisma';

/**
 * Webhook para recibir reservas desde tu portafolio en Vercel u otros sistemas.
 * Endpoint: POST /api/webhooks/booking
 * Headers: x-api-key: TU_OMNIA_API_KEY
 */
export async function POST(request: Request) {
  try {
    const authKey = request.headers.get('x-api-key');
    const expectedKey = process.env.OMNIA_BOOKING_API_KEY || 'omnia_secret_booking_key_2026';

    if (authKey && authKey !== expectedKey) {
      return NextResponse.json({ error: 'No autorizado: API Key inválida' }, { status: 401 });
    }

    const body = await request.json();
    const { clientName, clientPhone, bookingDate, bookingTime, serviceName = 'Llamada de Consultoría' } = body;

    if (!clientPhone || !clientName) {
      return NextResponse.json(
        { error: 'Faltan campos obligatorios: "clientName" y "clientPhone"' },
        { status: 400 }
      );
    }

    // 1. Obtener Tenant principal de Agustín
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    const cleanPhone = clientPhone.replace(/^\+/, '').replace(/\s+/g, '');

    // 2. Registrar o actualizar Contacto en Neon
    let contact = await basePrisma.contact.findFirst({
      where: { tenantId: tenant.id, phone: cleanPhone },
    });

    if (!contact) {
      contact = await basePrisma.contact.create({
        data: {
          tenantId: tenant.id,
          phone: cleanPhone,
          firstName: clientName,
          customAttributes: {
            source: 'portfolio_vercel',
            bookingDate,
            bookingTime,
          },
        },
      });
    }

    // 3. Crear o actualizar Conversación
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

    // 4. Mensaje personalizado de confirmación
    const confirmationText = `¡Hola ${clientName}! 👋 Te confirmo la reserva de tu ${serviceName} con Agustín Ramírez para el día ${bookingDate || 'agendado'} a las ${bookingTime || 'hora coordinada'}.\n\nCualquier duda podés responder directamente a este mensaje. ¡Nos vemos pronto! 🚀`;

    // 5. Guardar en Neon
    const messageRecord = await basePrisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'OUTBOUND',
        senderType: 'SYSTEM_CAMPAIGN',
        category: 'UTILITY',
        content: confirmationText,
        deliveryStatus: 'sending',
      },
    });

    // 6. Enviar vía Meta WhatsApp Cloud API
    let metaResult = null;
    try {
      metaResult = await sendWhatsAppMessage({
        to: cleanPhone,
        text: confirmationText,
        tenantId: tenant.id,
      });

      await basePrisma.message.update({
        where: { id: messageRecord.id },
        data: {
          platformMessageId: metaResult.messages?.[0]?.id,
          deliveryStatus: 'sent',
        },
      });
    } catch (sendErr: any) {
      console.warn('Advertencia de envío WhatsApp:', sendErr.message);
    }

    return NextResponse.json({
      success: true,
      message: 'Reserva procesada y confirmación despachada',
      contactId: contact.id,
      conversationId: conversation.id,
      metaMessageId: metaResult?.messages?.[0]?.id || null,
    });
  } catch (error: any) {
    console.error('Error procesando reserva:', error);
    return NextResponse.json({ error: error.message || 'Error interno' }, { status: 500 });
  }
}
