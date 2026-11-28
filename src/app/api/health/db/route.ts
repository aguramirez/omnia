import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Verify live raw PostgreSQL connection to Neon
    const result = await basePrisma.$queryRaw<Array<{ version: string; current_database: string }>>`
      SELECT version(), current_database()
    `;

    // 2. Verify schema and table access
    const tenantCount = await basePrisma.tenant.count();

    return NextResponse.json({
      status: 'ok',
      service: 'Neon PostgreSQL',
      branch: process.env.NEON_BRANCH || 'production',
      branchId: process.env.NEON_BRANCH_ID || null,
      database: result[0]?.current_database || 'neondb',
      postgresVersion: result[0]?.version?.split(' ')?.[0] + ' ' + result[0]?.version?.split(' ')?.[1],
      tablesReady: true,
      tenantCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Neon DB healthcheck error:', error);
    return NextResponse.json(
      {
        status: 'error',
        message: error.message,
      },
      { status: 500 }
    );
  }
}
