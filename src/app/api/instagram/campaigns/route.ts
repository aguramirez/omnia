import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';

export async function GET() {
  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    const campaigns = await basePrisma.flowDefinition.findMany({
      where: {
        tenantId: tenant.id,
        channel: 'INSTAGRAM',
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ campaigns });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      reelId,
      title,
      triggerType = 'REEL_COMMENT',
      keywords = [],
      publicReplies = [],
      privateDmText = '',
      autoLike = true,
      isActive = true,
      buttons,
    } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    // Buscar si ya existe una regla para este reelId o trigger
    const allCampaigns = await basePrisma.flowDefinition.findMany({
      where: {
        tenantId: tenant.id,
        channel: 'INSTAGRAM',
        triggerType,
      },
    });

    const existing = allCampaigns.find((c) => (c.triggerData as any)?.reelId === reelId);

    const triggerData = {
      reelId,
      keywords: keywords.map((k: string) => k.trim().toLowerCase()),
      publicReplies,
      privateDmText,
      autoLike,
      buttons,
    };

    let savedCampaign;

    if (existing) {
      savedCampaign = await basePrisma.flowDefinition.update({
        where: { id: existing.id },
        data: {
          title: title || existing.title,
          triggerData: triggerData as any,
          isActive,
        },
      });
    } else {
      savedCampaign = await basePrisma.flowDefinition.create({
        data: {
          tenantId: tenant.id,
          channel: 'INSTAGRAM',
          title: title || `Campaña Reel ${reelId || 'General'}`,
          triggerType,
          triggerData: triggerData as any,
          graphNodes: [],
          graphEdges: [],
          isActive,
        },
      });
    }

    return NextResponse.json({ success: true, campaign: savedCampaign });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
