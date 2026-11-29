import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Buscar el tenant principal
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ conversations: [] });
    }

    const conversations = await basePrisma.conversation.findMany({
      where: { tenantId: tenant.id },
      include: {
        contact: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { lastActivityAt: 'desc' },
    });

    console.log(`⚡ [INBOX SYNC] Sincronización OK (${conversations.length} chats)`);

    return NextResponse.json({ conversations });
  } catch (error: any) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json(
      { error: error.message || 'Error al obtener conversaciones' },
      { status: 500 }
    );
  }
}
