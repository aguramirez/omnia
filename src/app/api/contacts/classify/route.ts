import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { classifyContactWithAi } from '@/lib/ai-engine';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { contactId, classifyAll } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    if (classifyAll) {
      // Clasificar todos los contactos del tenant
      const contacts = await basePrisma.contact.findMany({
        where: { tenantId: tenant.id },
        select: { id: true },
        take: 20, // Limitar lote
      });

      const results = [];
      for (const c of contacts) {
        try {
          const res = await classifyContactWithAi(tenant.id, c.id);
          results.push({ contactId: c.id, success: true, ...res });
        } catch (e: any) {
          results.push({ contactId: c.id, success: false, error: e.message });
        }
      }

      return NextResponse.json({
        success: true,
        message: `Se clasificaron ${results.filter((r) => r.success).length} contactos con IA`,
        results,
      });
    }

    if (!contactId) {
      return NextResponse.json({ error: 'contactId es requerido' }, { status: 400 });
    }

    const classification = await classifyContactWithAi(tenant.id, contactId);

    return NextResponse.json({
      success: true,
      message: 'Contacto clasificado exitosamente por el Agente de IA',
      classification,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
