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

    const welcomeFlow = await basePrisma.flowDefinition.findFirst({
      where: {
        tenantId: tenant.id,
        channel: 'INSTAGRAM',
        triggerType: 'WELCOME',
      },
    });

    const storyFlow = await basePrisma.flowDefinition.findFirst({
      where: {
        tenantId: tenant.id,
        channel: 'INSTAGRAM',
        triggerType: 'STORY_REPLY',
      },
    });

    const defaultWelcome = {
      isActive: true,
      welcomeText:
        '¡Hola! 👋 ¡Qué bueno tenerte por acá! Gracias por seguir mi cuenta o escribirnos por primera vez. Para que aproveches al máximo mi contenido, te dejo acceso a mis recursos exclusivos:',
      useButtons: true,
      button1Title: '🚀 Recursos Gratuitos',
      button1Url: 'https://agustindev.com/recursos',
      button2Title: '📅 Agendar una Llamada',
      button2Url: 'https://agustindev.com/reservar',
    };

    const defaultStory = {
      isActive: true,
      storyMentionDm:
        '¡Muchas gracias por mencionarme en tu historia! 🔥 Te dejo por acá un regalo especial exclusivo para mi comunidad:',
      useButtons: true,
      button1Title: '🎁 Reclamar Regalo',
      button1Url: 'https://agustindev.com/regalo',
      button2Title: '💬 Chatear con Soporte',
      button2Url: 'https://agustindev.com',
    };

    return NextResponse.json({
      welcomeCampaign: welcomeFlow ? (welcomeFlow.triggerData as any) : defaultWelcome,
      storyCampaign: storyFlow ? (storyFlow.triggerData as any) : defaultStory,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { welcomeCampaign, storyCampaign } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    if (welcomeCampaign) {
      const existing = await basePrisma.flowDefinition.findFirst({
        where: { tenantId: tenant.id, channel: 'INSTAGRAM', triggerType: 'WELCOME' },
      });

      if (existing) {
        await basePrisma.flowDefinition.update({
          where: { id: existing.id },
          data: {
            isActive: !!welcomeCampaign.isActive,
            triggerData: welcomeCampaign,
          },
        });
      } else {
        await basePrisma.flowDefinition.create({
          data: {
            tenantId: tenant.id,
            channel: 'INSTAGRAM',
            title: 'Secuencia de Bienvenida y Nuevos Seguidores',
            triggerType: 'WELCOME',
            isActive: !!welcomeCampaign.isActive,
            triggerData: welcomeCampaign,
            graphNodes: [],
            graphEdges: [],
          },
        });
      }
    }

    if (storyCampaign) {
      const existingStory = await basePrisma.flowDefinition.findFirst({
        where: { tenantId: tenant.id, channel: 'INSTAGRAM', triggerType: 'STORY_REPLY' },
      });

      if (existingStory) {
        await basePrisma.flowDefinition.update({
          where: { id: existingStory.id },
          data: {
            isActive: !!storyCampaign.isActive,
            triggerData: storyCampaign,
          },
        });
      } else {
        await basePrisma.flowDefinition.create({
          data: {
            tenantId: tenant.id,
            channel: 'INSTAGRAM',
            title: 'Respuesta Automática a Menciones en Historias',
            triggerType: 'STORY_REPLY',
            isActive: !!storyCampaign.isActive,
            triggerData: storyCampaign,
            graphNodes: [],
            graphEdges: [],
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Configuraciones de Bienvenida y Menciones guardadas exitosamente.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
