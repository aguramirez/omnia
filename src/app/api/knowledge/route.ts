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

    const documents = await basePrisma.knowledgeDocument.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ documents });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { id, title, description, targetAgent, rawContent, fileType, fileUrl } = body;

    if (!title || !rawContent) {
      return NextResponse.json({ error: 'El título y el contenido son obligatorios' }, { status: 400 });
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    // Calcular chunks aproximados (bloques de 500 palabras)
    const words = rawContent.trim().split(/\s+/).length;
    const chunkCount = Math.max(1, Math.ceil(words / 400));

    let document;
    if (id) {
      document = await basePrisma.knowledgeDocument.update({
        where: { id },
        data: {
          title: title.trim(),
          description: description?.trim() || null,
          targetAgent: targetAgent || 'ALL',
          rawContent: rawContent.trim(),
          fileType: fileType || 'text',
          fileUrl: fileUrl || null,
          chunkCount,
        },
      });
    } else {
      document = await basePrisma.knowledgeDocument.create({
        data: {
          tenantId: tenant.id,
          title: title.trim(),
          description: description?.trim() || null,
          targetAgent: targetAgent || 'ALL',
          rawContent: rawContent.trim(),
          fileType: fileType || 'text',
          fileUrl: fileUrl || null,
          chunkCount,
        },
      });
    }

    return NextResponse.json({ success: true, document });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID de documento requerido' }, { status: 400 });
    }

    await basePrisma.knowledgeDocument.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Documento eliminado de la base de conocimiento' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
