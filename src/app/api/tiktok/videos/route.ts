import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { fetchTikTokUserVideos, getTikTokCredentials, TikTokVideo } from '@/lib/tiktok';

export async function GET() {
  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    const tenantId = tenant?.id;
    const creds = await getTikTokCredentials(tenantId);

    const campaigns = tenantId
      ? await basePrisma.flowDefinition.findMany({
          where: { tenantId, channel: 'TIKTOK' },
        })
      : [];

    const campaignMap = new Map();
    let welcomeCampaign: any = null;

    for (const c of campaigns) {
      const data = c.triggerData as any;
      if (c.triggerType === 'WELCOME') {
        welcomeCampaign = {
          id: c.id,
          isActive: c.isActive,
          ...data,
        };
      } else if (data?.videoId) {
        campaignMap.set(data.videoId, {
          id: c.id,
          keywords: data.keywords || [],
          publicReplies: data.publicReplies || [],
          privateDmText: data.privateDmText || '',
          isActive: c.isActive,
        });
      }
    }

    let videos: TikTokVideo[] = [];

    if (creds.isConnected && creds.accessToken) {
      videos = await fetchTikTokUserVideos(creds.accessToken);
    }

    // Si aún no conectó o la cuenta no tiene videos públicos, mostrar ejemplos interactivos para pre-configurar
    const isPreviewMode = videos.length === 0;
    if (isPreviewMode) {
      videos = [
        {
          id: 'tiktok_demo_1',
          title: 'Cómo automatizar tus ventas con IA en 2026 🚀',
          caption: 'Comenta "OMNIA" y te paso el acceso directo para conectar tus redes en 1 clic #emprendedores #ia',
          shareUrl: 'https://www.tiktok.com',
          createTime: new Date(Date.now() - 86400000 * 2).toISOString(),
          likeCount: 1420,
          commentCount: 184,
          shareCount: 92,
          viewCount: 28450,
        },
        {
          id: 'tiktok_demo_2',
          title: 'De 0 a 100 leads diarios sin pagar anuncios',
          caption: 'Escribí "GUIA" en los comentarios y te mando el PDF gratis por mensaje directo 📩',
          shareUrl: 'https://www.tiktok.com',
          createTime: new Date(Date.now() - 86400000 * 5).toISOString(),
          likeCount: 890,
          commentCount: 97,
          shareCount: 45,
          viewCount: 15900,
        },
        {
          id: 'tiktok_demo_3',
          title: 'Así funciona mi sistema Omnicanal (WhatsApp + IG + TikTok)',
          caption: 'Comentá "DEMO" si querés probarlo en tu negocio 🔥',
          shareUrl: 'https://www.tiktok.com',
          createTime: new Date(Date.now() - 86400000 * 9).toISOString(),
          likeCount: 2310,
          commentCount: 312,
          shareCount: 164,
          viewCount: 52100,
        },
      ];
    }

    const enrichedVideos = videos.map((v) => ({
      ...v,
      activeCampaign: campaignMap.get(v.id) || undefined,
    }));

    return NextResponse.json({
      connected: creds.isConnected,
      username: creds.tiktokUsername || null,
      businessId: creds.tiktokBusinessId || null,
      isPreviewMode,
      videos: enrichedVideos,
      welcomeCampaign: welcomeCampaign || {
        isActive: false,
        welcomeText:
          '¡Hola! 👋 Gracias por escribirnos por TikTok. Contame en qué te podemos ayudar hoy o elegí una opción:',
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
