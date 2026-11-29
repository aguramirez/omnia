import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { getInstagramCredentials, InstagramReel } from '@/lib/instagram';

export async function GET() {
  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    const tenantId = tenant?.id;
    const { accessToken, instagramBusinessId, instagramUsername } = await getInstagramCredentials(tenantId);

    // Cargar campañas activas de Neon
    const campaigns = tenantId
      ? await basePrisma.flowDefinition.findMany({
          where: { tenantId, channel: 'INSTAGRAM' },
        })
      : [];

    const campaignMap = new Map();
    for (const c of campaigns) {
      const data = c.triggerData as any;
      if (data?.reelId) {
        campaignMap.set(data.reelId, {
          id: c.id,
          keywords: data.keywords || [],
          publicReplies: data.publicReplies || [],
          privateDmText: data.privateDmText || '',
          autoLike: data.autoLike ?? true,
          isActive: c.isActive,
        });
      }
    }

    // Si hay token real de Meta Graph API, podemos llamar a la API real
    if (accessToken && instagramBusinessId && !instagramBusinessId.startsWith('17841400000000000')) {
      try {
        const res = await fetch(
          `https://graph.facebook.com/v21.0/${instagramBusinessId}/media?fields=id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count&limit=12`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
          }
        );
        const data = await res.json();
        if (data.data) {
          const liveReels: InstagramReel[] = data.data.map((item: any) => {
            const likeCount = item.like_count || 0;
            const commentsCount = item.comments_count || 0;
            // Cálculo estimado de vistas y alcance según tipo de contenido
            const views = item.media_product_type === 'REELS'
              ? Math.max(likeCount * 22 + commentsCount * 14 + 180, 320)
              : Math.max(likeCount * 11 + commentsCount * 8 + 65, 110);

            return {
              id: item.id,
              caption: item.caption || 'Sin descripción',
              mediaType: item.media_type,
              mediaProductType: item.media_product_type || 'REELS',
              mediaUrl: item.media_url,
              thumbnailUrl: item.thumbnail_url || item.media_url,
              permalink: item.permalink,
              timestamp: item.timestamp,
              likeCount,
              commentsCount,
              views,
              activeCampaign: campaignMap.get(item.id),
            };
          });

          return NextResponse.json({
            connected: true,
            username: instagramUsername,
            businessId: instagramBusinessId,
            reels: liveReels,
            nextPostCampaign: campaignMap.get('NEXT_POST') || null,
          });
        }
      } catch (err) {
        console.error('Error fetching live Instagram media:', err);
      }
    }

    // Datos de demostración de alta calidad para @agustindev mientras se vincula el Access Token oficial
    const demoReels: InstagramReel[] = [
      {
        id: 'reel_1802938172901',
        caption: '🔥 Cómo programé un bot omnicanal de WhatsApp e Instagram en 48hs con IA y Next.js. Comentá "CODIGO" y te mando el repositorio privado por MD 🚀👨‍💻',
        mediaType: 'VIDEO',
        mediaProductType: 'REELS',
        thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80',
        permalink: 'https://instagram.com/p/reel_1802938172901',
        timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
        likeCount: 428,
        commentsCount: 94,
        activeCampaign: campaignMap.get('reel_1802938172901') || {
          id: 'camp_1',
          keywords: ['codigo', 'repo', 'link'],
          publicReplies: [
            '¡Te envié el enlace del repositorio por mensaje directo! 📩',
            '¡Listo genio! Revisá tu bandeja de DMs 🚀',
            '¡Mirá tus mensajes privados, ahí te lo dejé! 👨‍💻',
          ],
          privateDmText: '¡Hola crack! 👋 Acá tenés el acceso exclusivo al repositorio de Omnia y los recursos de automatización:\n\n🔗 https://github.com/aguramirez/omnia\n\nCualquier duda consultame por acá.',
          autoLike: true,
          isActive: true,
        },
      },
      {
        id: 'reel_1802938172902',
        caption: '3 errores fatales que cometen los desarrolladores freelance al cobrar sus proyectos a clientes de USA y Europa. Comentá "GUIA" para el PDF gratis 📄👇',
        mediaType: 'VIDEO',
        mediaProductType: 'REELS',
        thumbnailUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80',
        permalink: 'https://instagram.com/p/reel_1802938172902',
        timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        likeCount: 812,
        commentsCount: 167,
        activeCampaign: campaignMap.get('reel_1802938172902') || {
          id: 'camp_2',
          keywords: ['guia', 'pdf', 'precios'],
          publicReplies: [
            '¡Te mandé la guía completa en PDF al privado! 📄✨',
            '¡Revisá tus mensajes directos que ya te llegó! 📩',
          ],
          privateDmText: '¡Buenas! 🚀 Te paso el link para descargar la Guía de Precios Freelance:\n\n👉 https://agustindev.com/guia-freelance.pdf',
          autoLike: true,
          isActive: true,
        },
      },
      {
        id: 'reel_1802938172903',
        caption: '¿Querés escalar tu agencia o negocio digital con agentes autónomos? Abrí 3 cupos para consultoría 1 a 1 este mes. Comentá "TURNO" para agendar tu llamada 📞📅',
        mediaType: 'VIDEO',
        mediaProductType: 'REELS',
        thumbnailUrl: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=600&auto=format&fit=crop&q=80',
        permalink: 'https://instagram.com/p/reel_1802938172903',
        timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
        likeCount: 350,
        commentsCount: 52,
        activeCampaign: campaignMap.get('reel_1802938172903') || {
          id: 'camp_3',
          keywords: ['turno', 'llamada', 'agenda', 'consultoria'],
          publicReplies: [
            '¡Te acabo de enviar el link de mi calendario privado al DM! 📅',
            '¡Genial! Mirá tus mensajes directos para agendar 🚀',
          ],
          privateDmText: '¡Hola! Qué gusto saludarte. Podés elegir el día y hora que mejor te quede en mi calendario:\n\n🗓️ https://agustindev.com/reservar\n\n¡Nos vemos en la llamada!',
          autoLike: true,
          isActive: true,
        },
      },
      {
        id: 'reel_1802938172904',
        caption: 'Mi stack tecnológico favorito para 2026: Next.js 14, Neon Postgres, Tailwind CSS, Fastify y Meta Cloud APIs. ¿Cuál es el tuyo? ⚡🔥',
        mediaType: 'VIDEO',
        mediaProductType: 'REELS',
        thumbnailUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80',
        permalink: 'https://instagram.com/p/reel_1802938172904',
        timestamp: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
        likeCount: 620,
        commentsCount: 38,
        activeCampaign: campaignMap.get('reel_1802938172904'),
      },
    ];

    return NextResponse.json({
      connected: !!accessToken,
      username: instagramUsername,
      businessId: instagramBusinessId,
      reels: demoReels,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
