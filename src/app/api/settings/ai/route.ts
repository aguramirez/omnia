import { NextResponse } from 'next/server';
import { basePrisma } from '@/lib/prisma';
import { callUniversalLlm } from '@/lib/ai-engine';

export async function GET() {
  try {
    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    let config = await basePrisma.aiBotConfig.findUnique({
      where: { tenantId: tenant.id },
    });

    if (!config) {
      config = await basePrisma.aiBotConfig.create({
        data: {
          tenantId: tenant.id,
          useCustomApiKey: false,
          customProvider: 'gemini',
          customModel: 'gemini-1.5-flash',
          customerBotPrompt:
            'Eres el asesor de ventas y atención al cliente de la empresa. Tu meta es responder dudas con amabilidad, explicar los beneficios, dar información de precios cuando corresponda y guiar a la persona a comprar o reservar.',
          internalCopilotPrompt:
            'Eres OMNIA Copilot, el asistente estratégico para el dueño del negocio. Asesóralo en marketing, configuración de flujos en Omnia y estrategias comerciales basadas en los documentos de su empresa.',
        },
      });
    }

    // Ocultar parcialmente la API key para seguridad visual en el frontend
    const maskedKey = config.customApiKey
      ? `${config.customApiKey.slice(0, 4)}••••••••${config.customApiKey.slice(-4)}`
      : '';

    return NextResponse.json({
      useCustomApiKey: config.useCustomApiKey,
      customProvider: config.customProvider,
      customModel: config.customModel,
      customBaseUrl: config.customBaseUrl || '',
      maskedApiKey: maskedKey,
      hasKey: !!config.customApiKey,
      temperature: config.temperature,
      isCustomerBotActive: config.isCustomerBotActive,
      customerBotPrompt: config.customerBotPrompt || '',
      customerBotModel: config.customerBotModel || '',
      isInternalCopilotActive: config.isInternalCopilotActive,
      internalCopilotPrompt: config.internalCopilotPrompt || '',
      internalCopilotModel: config.internalCopilotModel || '',
      defaultProviderAvailable: !!(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      useCustomApiKey,
      customApiKey,
      customProvider,
      customModel,
      customBaseUrl,
      temperature,
      isCustomerBotActive,
      customerBotPrompt,
      isInternalCopilotActive,
      internalCopilotPrompt,
      testConnection,
    } = body;

    const tenant = await basePrisma.tenant.findFirst({
      where: { slug: 'agustin-ramirez' },
    });

    if (!tenant) {
      return NextResponse.json({ error: 'Tenant no encontrado' }, { status: 404 });
    }

    // Si pidieron prueba de conexión inmediata con la clave provista
    if (testConnection) {
      const apiKeyToTest = customApiKey || (await basePrisma.aiBotConfig.findUnique({ where: { tenantId: tenant.id } }))?.customApiKey;
      if (!apiKeyToTest) {
        return NextResponse.json({ error: 'Debes ingresar una API Key para probar la conexión' }, { status: 400 });
      }

      try {
        const testRes = await callUniversalLlm({
          provider: customProvider || 'gemini',
          apiKey: apiKeyToTest,
          model: customModel || 'gemini-1.5-flash',
          baseUrl: customBaseUrl,
          systemPrompt: 'Responde estrictamente con la palabra: OK_CONEXION_EXITOSA',
          messages: [{ role: 'user', content: 'Ping' }],
          temperature: 0.1,
        });

        return NextResponse.json({
          success: true,
          message: '¡Conexión verificada con éxito con el proveedor de IA!',
          details: testRes.slice(0, 100),
        });
      } catch (e: any) {
        return NextResponse.json({ error: `Fallo al verificar clave: ${e.message}` }, { status: 400 });
      }
    }

    const updateData: any = {
      useCustomApiKey: !!useCustomApiKey,
      customProvider: customProvider || 'gemini',
      customModel: customModel || 'gemini-1.5-flash',
      customBaseUrl: customBaseUrl || null,
      temperature: typeof temperature === 'number' ? temperature : 0.3,
      isCustomerBotActive: isCustomerBotActive !== undefined ? !!isCustomerBotActive : true,
      customerBotPrompt: customerBotPrompt || null,
      isInternalCopilotActive: isInternalCopilotActive !== undefined ? !!isInternalCopilotActive : true,
      internalCopilotPrompt: internalCopilotPrompt || null,
    };

    // Actualizar apiKey solo si vino una nueva (evita sobreescribir con cadena vacía)
    if (customApiKey && customApiKey.trim() !== '') {
      updateData.customApiKey = customApiKey.trim();
    }

    const saved = await basePrisma.aiBotConfig.upsert({
      where: { tenantId: tenant.id },
      create: {
        tenantId: tenant.id,
        ...updateData,
      },
      update: updateData,
    });

    return NextResponse.json({
      success: true,
      message: 'Configuración de Inteligencia Artificial guardada correctamente.',
      config: {
        useCustomApiKey: saved.useCustomApiKey,
        customProvider: saved.customProvider,
        customModel: saved.customModel,
        hasKey: !!saved.customApiKey,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
