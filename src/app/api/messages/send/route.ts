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

    if (channel === 'WHATSAPP') {
      const result = await sendWhatsAppMessage({
        to,
        text,
      });

      return NextResponse.json({
        success: true,
        channel: 'WHATSAPP',
        messageId: result.messages?.[0]?.id,
        recipient: to,
        timestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json(
      { error: `Canal ${channel} no implementado para envío directo` },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Error al despachar mensaje:', error);
    return NextResponse.json(
      { error: error.message || 'Error interno al enviar mensaje' },
      { status: 500 }
    );
  }
}
