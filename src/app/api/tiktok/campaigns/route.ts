import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type = 'VIDEO_COMMENT', videoId, videoTitle, keywords, publicReplies, privateDmText, isActive = true } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    if (type === 'WELCOME') {
      const existingWelcome = await basePrisma.flowDefinition.findFirst({
        where: { tenantId: tenant.id, channel: 'TIKTOK', triggerType: 'WELCOME' },
      });

      const payload = {
        welcomeText: privateDmText || '',
      };

      if (existingWelcome) {
        await basePrisma.flowDefinition.update({
          where: { id: existingWelcome.id },
          data: { isActive: !!isActive, triggerData: payload },
        });
      } else {
        await basePrisma.flowDefinition.create({
          data: {
            tenantId: tenant.id,
            channel: 'TIKTOK',
            title: 'Bienvenida TikTok Business Messaging',
            triggerType: 'WELCOME',
            isActive: !!isActive,
            triggerData: payload,
            graphNodes: [],
            graphEdges: [],
          },
        });
      }

      return NextResponse.json({ success: true, message: 'Mensaje de bienvenida de TikTok guardado.' });
    }

    if (!videoId) {
      return NextResponse.json({ error: 'videoId requerido' }, { status: 400 });
    }

    const existingList = await basePrisma.flowDefinition.findMany({
      where: { tenantId: tenant.id, channel: 'TIKTOK', triggerType: 'REEL_COMMENT' },
    });

    const existing = existingList.find((c) => (c.triggerData as any)?.videoId === videoId);

    const triggerData = {
      videoId,
      keywords: Array.isArray(keywords) ? keywords : ['info'],
      publicReplies: Array.isArray(publicReplies) ? publicReplies : [],
      privateDmText: privateDmText || '',
    };

    if (existing) {
      await basePrisma.flowDefinition.update({
        where: { id: existing.id },
        data: {
          title: `TikTok Video: ${videoTitle || videoId}`,
          isActive: !!isActive,
          triggerData,
        },
      });
    } else {
      await basePrisma.flowDefinition.create({
        data: {
          tenantId: tenant.id,
          channel: 'TIKTOK',
          title: `TikTok Video: ${videoTitle || videoId}`,
          triggerType: 'REEL_COMMENT',
          isActive: !!isActive,
          triggerData,
          graphNodes: [],
          graphEdges: [],
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Automatización de TikTok guardada correctamente.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
