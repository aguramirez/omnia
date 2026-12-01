import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { buildTikTokOAuthUrl } from '@/lib/tiktok';

export async function GET() {
  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    const integrations = await basePrisma.channelIntegration.findMany({
      where: { tenantId: tenant.id },
    });

    const wa = integrations.find((i) => i.channel === 'WHATSAPP' && i.isActive);
    const ig = integrations.find((i) => i.channel === 'INSTAGRAM' && i.isActive);
    const tt = integrations.find((i) => i.channel === 'TIKTOK' && i.isActive);

    const metaAppId = process.env.META_APP_ID || '2949937842043581';
    const waConfigId = process.env.META_WA_EMBEDDED_SIGNUP_CONFIG_ID || '';
    const igConfigId = process.env.META_IG_CONFIG_ID || '1532167871580273';
    const webhookBase =
      process.env.PUBLIC_WEBHOOK_URL || 'https://exerciser-negligent-handgrip.ngrok-free.dev';

    // URL de OAuth 1-Clic para Instagram Business / Creator
    const instagramOAuthUrl = `https://www.facebook.com/dialog/oauth?client_id=${metaAppId}&config_id=${igConfigId}&display=popup&override_default_response_type=true&redirect_uri=${encodeURIComponent(
      `${webhookBase}/webhooks/instagram`
    )}&response_type=code&state=omnia_ig_${tenant.id}`;

    // URL de OAuth 1-Clic para WhatsApp Embedded Signup (Tech Provider Flow)
    const whatsappEmbeddedUrl = waConfigId
      ? `https://www.facebook.com/v21.0/dialog/oauth?client_id=${metaAppId}&config_id=${waConfigId}&response_type=code&override_default_response_type=true&redirect_uri=${encodeURIComponent(
          `${webhookBase}/webhooks/whatsapp`
        )}&state=omnia_wa_${tenant.id}`
      : null;

    // URL de OAuth 1-Clic para TikTok
    const tiktokOAuthUrl = buildTikTokOAuthUrl(`omnia_tt_${tenant.id}`);

    return NextResponse.json({
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
      },
      channels: {
        whatsapp: {
          connected: !!wa || !!process.env.WHATSAPP_PHONE_NUMBER_ID,
          displayPhoneNumber: wa?.displayPhoneNumber || process.env.WHATSAPP_DISPLAY_PHONE || '+54 9 388 505-6441',
          phoneNumberId: wa?.phoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID || null,
          wabaId: wa?.wabaId || null,
          qualityRating: wa?.qualityRating || 'GREEN',
          messagingLimitTier: wa?.messagingLimitTier || 'TIER_1K',
          oauthUrl: whatsappEmbeddedUrl,
          hasEmbeddedConfig: !!waConfigId,
          billingUrl: 'https://business.facebook.com/billing_hub/accounts',
          updatedAt: wa?.updatedAt?.toISOString() || null,
        },
        instagram: {
          connected: !!ig,
          username: ig?.instagramUsername || null,
          instagramBusinessId: ig?.instagramBusinessId || null,
          facebookPageId: ig?.facebookPageId || null,
          oauthUrl: instagramOAuthUrl,
          billingUrl: 'https://business.facebook.com/billing_hub/accounts',
          updatedAt: ig?.updatedAt?.toISOString() || null,
        },
        tiktok: {
          connected: !!tt,
          username: tt?.tiktokAdvertiserId || null,
          businessId: tt?.tiktokBusinessId || null,
          oauthUrl: tiktokOAuthUrl,
          hasAppCredentials: !!(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET),
          billingUrl: 'https://business.tiktok.com/manage/payment',
          updatedAt: tt?.updatedAt?.toISOString() || null,
        },
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const channel = searchParams.get('channel')?.toUpperCase();

    if (!channel || !['WHATSAPP', 'INSTAGRAM', 'TIKTOK'].includes(channel)) {
      return NextResponse.json({ error: 'Canal inválido' }, { status: 400 });
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    await basePrisma.channelIntegration.updateMany({
      where: {
        tenantId: tenant.id,
        channel: channel as any,
      },
      data: { isActive: false },
    });

    return NextResponse.json({
      success: true,
      message: `Canal ${channel} desconectado correctamente.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
