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

    let tags = await basePrisma.contactTag.findMany({
      where: { tenantId: tenant.id },
      include: {
        contacts: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Sembrar categorías por defecto si está vacío
    if (tags.length === 0) {
      await basePrisma.contactTag.createMany({
        data: [
          {
            tenantId: tenant.id,
            name: 'No quiere nada',
            color: '#ef4444',
            description:
              'Esta categoría corresponde a los usuarios que solo buscan cosas gratis, regatean excesivamente y que potencialmente nunca me van a comprar.',
            criteria: 'Preguntan únicamente por muestras gratuitas, rechazan propuestas comerciales o usan un tono desinteresado.',
          },
          {
            tenantId: tenant.id,
            name: 'Lead Caliente',
            color: '#10b981',
            description:
              'Usuarios que preguntan precios específicos, disponibilidad, métodos de pago o piden agendar una llamada.',
            criteria: 'Muestran urgencia, presupuesto y consultan activamente cómo empezar.',
          },
          {
            tenantId: tenant.id,
            name: 'Dudas / Preguntas Frecuentes',
            color: '#f59e0b',
            description:
              'Usuarios que quieren conocer más detalles sobre el producto o servicio antes de tomar una decisión.',
            criteria: 'Hacen preguntas generales sobre funcionamiento, garantías o tiempos de entrega.',
          },
          {
            tenantId: tenant.id,
            name: 'Cliente VIP',
            color: '#8b5cf6',
            description: 'Clientes de alto valor con compras recurrentes o cuentas corporativas.',
            criteria: 'Historial de compra comprobado o disposición a servicios premium.',
          },
        ],
      });

      tags = await basePrisma.contactTag.findMany({
        where: { tenantId: tenant.id },
        include: { contacts: true },
        orderBy: { createdAt: 'asc' },
      });
    }

    const formatted = tags.map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      description: t.description || '',
      criteria: t.criteria || '',
      contactsCount: t.contacts.length,
    }));

    return NextResponse.json({ tags: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, name, color, description, criteria } = body;

    if (!name) {
      return NextResponse.json({ error: 'El nombre de la categoría es requerido' }, { status: 400 });
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    let tag;
    if (id) {
      tag = await basePrisma.contactTag.update({
        where: { id },
        data: {
          name: name.trim(),
          color: color || '#3b82f6',
          description: description?.trim() || null,
          criteria: criteria?.trim() || null,
        },
      });
    } else {
      tag = await basePrisma.contactTag.create({
        data: {
          tenantId: tenant.id,
          name: name.trim(),
          color: color || '#3b82f6',
          description: description?.trim() || null,
          criteria: criteria?.trim() || null,
        },
      });
    }

    return NextResponse.json({ success: true, tag });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID de categoría requerido' }, { status: 400 });
    }

    await basePrisma.contactTag.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Categoría eliminada' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
