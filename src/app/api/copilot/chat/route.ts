import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { getTenantAiConfig, callUniversalLlm, matchRelevantDocuments } from '@/lib/ai-engine';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, history = [] } = body;

    if (!message || message.trim() === '') {
      return NextResponse.json({ error: 'El mensaje no puede estar vacío' }, { status: 400 });
    }

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    const aiConfig = await getTenantAiConfig(tenant.id);

    // Enrutamiento semántico RAG para el Copiloto Interno
    const ragContext = await matchRelevantDocuments(tenant.id, message, 'INTERNAL_COPILOT');

    const systemPrompt = `${aiConfig.internalCopilotPrompt}

Eres el Copiloto de Inteligencia Artificial de OMNIA y trabajas directamente con el usuario (${tenant.name}).
Tu misión es aconsejarlo en marketing digital, configuración de flujos automáticos, optimización de mensajes, embudos de venta y atención al cliente.

${ragContext ? `\n--- INFORMACIÓN DE LA BASE DE CONOCIMIENTO DE LA EMPRESA ---\n${ragContext}\nUtiliza estos documentos como base para tus sugerencias estratégicas.` : ''}

Responde siempre en español con tono profesional, proactivo y estratégico. Sé claro, usa listas y sugerencias prácticas.`;

    const formattedMessages = [
      ...history.slice(-8).map((h: any) => ({
        role: (h.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: String(h.content || ''),
      })),
      { role: 'user' as const, content: message },
    ];

    const reply = await callUniversalLlm({
      provider: aiConfig.provider,
      apiKey: aiConfig.apiKey,
      model: aiConfig.model,
      baseUrl: aiConfig.baseUrl,
      systemPrompt,
      messages: formattedMessages,
      temperature: 0.4,
    });

    return NextResponse.json({
      success: true,
      reply,
      usedProvider: aiConfig.useCustomApiKey ? aiConfig.provider : 'omnia-managed',
      usedModel: aiConfig.model,
      hasRagContext: !!ragContext,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
