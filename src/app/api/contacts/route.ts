import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('q') || '';
    const tagId = searchParams.get('tag') || '';
    const channel = searchParams.get('channel') || '';

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    const whereClause: any = {
      tenantId: tenant.id,
    };

    if (search) {
      whereClause.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { instagramHandle: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (tagId) {
      whereClause.tags = {
        some: { tagId },
      };
    }

    const contacts = await basePrisma.contact.findMany({
      where: whereClause,
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        conversations: {
          include: {
            messages: {
              orderBy: { createdAt: 'desc' },
              take: 1,
            },
          },
          orderBy: { lastActivityAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // Formatear para el frontend del CRM
    const formatted = contacts.map((c) => {
      const conv = c.conversations[0];
      const lastMsg = conv?.messages?.[0];
      const mainTag = c.tags[0]?.tag || null;

      // Detectar canal predominante
      let detectedChannel = 'WHATSAPP';
      if (conv?.channel) {
        detectedChannel = conv.channel;
      } else if (c.instagramHandle && !c.phone) {
        detectedChannel = 'INSTAGRAM';
      }

      // Si no tiene sourceOrigin guardado pero vino de un comentario
      let origin = c.sourceOrigin;
      if (!origin && lastMsg?.content?.includes('[Comentario en Reel]')) {
        origin = 'Instagram Reel (Comentario)';
      } else if (!origin) {
        origin = detectedChannel === 'WHATSAPP' ? 'WhatsApp Directo' : 'Instagram DM Directo';
      }

      return {
        id: c.id,
        firstName: c.firstName || '',
        lastName: c.lastName || '',
        fullName: `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.phone || c.instagramHandle || 'Contacto',
        phone: c.phone || '',
        instagramHandle: c.instagramHandle || '',
        channel: detectedChannel,
        sourceOrigin: origin,
        aiClassificationReason: c.aiClassificationReason || 'Pendiente de clasificación por IA',
        lastClassifiedAt: c.lastClassifiedAt ? c.lastClassifiedAt.toISOString() : null,
        tag: mainTag
          ? {
              id: mainTag.id,
              name: mainTag.name,
              color: mainTag.color,
              description: mainTag.description,
            }
          : null,
        lastMessage: lastMsg?.content || 'Sin mensajes registrados',
        lastActivityAt: conv?.lastActivityAt ? conv.lastActivityAt.toISOString() : c.updatedAt.toISOString(),
        conversationId: conv?.id || null,
      };
    });

    return NextResponse.json({ contacts: formatted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, firstName, lastName, phone, instagramHandle, tagId, sourceOrigin } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    if (id) {
      // Actualizar contacto existente
      const updated = await basePrisma.contact.update({
        where: { id },
        data: {
          firstName: firstName || null,
          lastName: lastName || null,
          phone: phone || null,
          instagramHandle: instagramHandle || null,
          sourceOrigin: sourceOrigin || null,
        },
      });

      // Si se proporcionó una categoría, actualizarla
      if (tagId !== undefined) {
        await basePrisma.contactTagPivot.deleteMany({ where: { contactId: id } });
        if (tagId) {
          await basePrisma.contactTagPivot.create({
            data: { contactId: id, tagId },
          });
        }
      }

      return NextResponse.json({ success: true, contact: updated });
    } else {
      // Crear nuevo contacto manual
      const created = await basePrisma.contact.create({
        data: {
          tenantId: tenant.id,
          firstName: firstName || null,
          lastName: lastName || null,
          phone: phone || null,
          instagramHandle: instagramHandle || null,
          sourceOrigin: sourceOrigin || 'Carga manual CRM',
        },
      });

      if (tagId) {
        await basePrisma.contactTagPivot.create({
          data: { contactId: created.id, tagId },
        });
      }

      return NextResponse.json({ success: true, contact: created });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
