import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { buildTikTokOAuthUrl, saveTikTokIntegration } from '@/lib/tiktok';

/**
 * GET: Inicia el flujo OAuth 1-Clic con TikTok
 */
export async function GET() {
  const oauthUrl = buildTikTokOAuthUrl();
  if (!oauthUrl) {
    return NextResponse.json(
      {
        error: 'Falta configurar TIKTOK_CLIENT_KEY y TIKTOK_CLIENT_SECRET en .env para OAuth 1-Clic.',
        setupRequired: true,
      },
      { status: 400 }
    );
  }
  return NextResponse.redirect(oauthUrl);
}

/**
 * POST: Permite conectar una cuenta de TikTok Business con Token directo (modo desarrollador / sandbox)
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { accessToken, tiktokBusinessId, tiktokUsername } = body;

    if (!accessToken || !tiktokBusinessId) {
      return NextResponse.json(
        { error: 'Se requiere Access Token y TikTok Business ID / Open ID.' },
        { status: 400 }
      );
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    await saveTikTokIntegration({
      tenantId: tenant.id,
      accessToken: accessToken.trim(),
      tiktokBusinessId: tiktokBusinessId.trim(),
      tiktokUsername: (tiktokUsername || '@mi_tiktok').replace(/^@/, ''),
    });

    return NextResponse.json({
      success: true,
      message: '¡Cuenta de TikTok conectada y cifrada con AES-256-GCM en Omnia!',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
