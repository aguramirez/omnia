import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { exchangeTikTokCode, saveTikTokIntegration } from '@/lib/tiktok';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const errorDescription = searchParams.get('error_description');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  if (error) {
    return NextResponse.redirect(
      `${appUrl}/channels?error=${encodeURIComponent(errorDescription || error)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(`${appUrl}/channels?error=missing_tiktok_code`);
  }

  try {
    const tokenData = await exchangeTikTokCode(code);

    // Consultar perfil básico del usuario conectado en TikTok
    let displayName = 'Usuario TikTok';
    try {
      const profileRes = await fetch(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username,avatar_url',
        {
          headers: {
            Authorization: `Bearer ${tokenData.accessToken}`,
          },
        }
      );
      const profileData = await profileRes.json();
      if (profileData?.data?.user) {
        displayName =
          profileData.data.user.username ||
          profileData.data.user.display_name ||
          displayName;
      }
    } catch (e) {
      console.warn('No se pudo leer perfil de TikTok:', e);
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.redirect(`${appUrl}/channels?error=tenant_not_found`);
    }

    await saveTikTokIntegration({
      tenantId: tenant.id,
      accessToken: tokenData.accessToken,
      tiktokBusinessId: tokenData.openId,
      tiktokUsername: displayName,
      expiresInSeconds: tokenData.expiresIn,
    });

    return NextResponse.redirect(`${appUrl}/channels?connected=tiktok`);
  } catch (err: any) {
    console.error('Error en callback OAuth TikTok:', err);
    return NextResponse.redirect(
      `${appUrl}/channels?error=${encodeURIComponent(err.message || 'tiktok_oauth_error')}`
    );
  }
}
