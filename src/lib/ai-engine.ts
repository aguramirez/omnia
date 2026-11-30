import { GoogleGenerativeAI } from '@google/generative-ai';
import { basePrisma } from './prisma';

export interface LlmCallOptions {
  provider: 'openai' | 'anthropic' | 'gemini' | 'groq' | 'deepseek' | 'custom' | string;
  apiKey: string;
  model: string;
  baseUrl?: string;
  systemPrompt?: string;
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  temperature?: number;
}

export interface ResolvedAiConfig {
  useCustomApiKey: boolean;
  provider: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
  temperature: number;
  customerBotPrompt: string;
  internalCopilotPrompt: string;
  isCustomerBotActive: boolean;
  isInternalCopilotActive: boolean;
}

/**
 * Obtiene la configuración de IA del Tenant:
 * Si el usuario configuró su propia API Key (BYOK), la usa.
 * Si no, recurre a la API Key por defecto de OMNIA (Platform Default).
 */
export async function getTenantAiConfig(tenantId: string): Promise<ResolvedAiConfig> {
  const config = await basePrisma.aiBotConfig.findUnique({
    where: { tenantId },
  });

  const defaultGeminiKey = process.env.GEMINI_API_KEY || '';
  const defaultOpenAiKey = process.env.OPENAI_API_KEY || '';

  const defaultCustomerPrompt =
    'Eres el asistente comercial y de atención al cliente de la empresa. Tu objetivo es responder dudas con amabilidad, presentar los productos o servicios, brindar precios cuando corresponda y guiar al usuario a agendar una cita o comprar.';

  const defaultCopilotPrompt =
    'Eres OMNIA Copilot, el asistente estratégico para el dueño del negocio. Tu rol es asesorarlo en marketing digital, configuración de flujos en Omnia, optimización de campañas y crecimiento comercial conociendo las políticas y documentos de su empresa.';

  if (config && config.useCustomApiKey && config.customApiKey) {
    return {
      useCustomApiKey: true,
      provider: config.customProvider || 'gemini',
      apiKey: config.customApiKey,
      model: config.customModel || 'gemini-1.5-flash',
      baseUrl: config.customBaseUrl || undefined,
      temperature: config.temperature ?? 0.3,
      customerBotPrompt: config.customerBotPrompt || defaultCustomerPrompt,
      internalCopilotPrompt: config.internalCopilotPrompt || defaultCopilotPrompt,
      isCustomerBotActive: config.isCustomerBotActive ?? true,
      isInternalCopilotActive: config.isInternalCopilotActive ?? true,
    };
  }

  // Fallback a la clave por defecto de la plataforma
  const fallbackProvider = defaultGeminiKey ? 'gemini' : defaultOpenAiKey ? 'openai' : 'gemini';
  const fallbackKey = defaultGeminiKey || defaultOpenAiKey || 'dummy_key';
  const fallbackModel = fallbackProvider === 'gemini' ? 'gemini-1.5-flash' : 'gpt-4o-mini';

  return {
    useCustomApiKey: false,
    provider: fallbackProvider,
    apiKey: fallbackKey,
    model: fallbackModel,
    temperature: config?.temperature ?? 0.3,
    customerBotPrompt: config?.customerBotPrompt || defaultCustomerPrompt,
    internalCopilotPrompt: config?.internalCopilotPrompt || defaultCopilotPrompt,
    isCustomerBotActive: config?.isCustomerBotActive ?? true,
    isInternalCopilotActive: config?.isInternalCopilotActive ?? true,
  };
}

/**
 * Llamador universal agnóstico de LLMs:
 * Soporta Google Gemini, OpenAI, Anthropic Claude, Groq, DeepSeek y endpoints compatibles (Ollama / Local / vLLM).
 */
export async function callUniversalLlm(options: LlmCallOptions): Promise<string> {
  const { provider, apiKey, model, baseUrl, systemPrompt, messages, temperature = 0.3 } = options;

  if (!apiKey || apiKey === 'dummy_key') {
    return 'Respuesta simulada: Configura una API Key válida (Gemini, OpenAI, Anthropic o DeepSeek) en Configuración de Omnia para habilitar respuestas reales con IA.';
  }

  // 1. Google Gemini
  if (provider === 'gemini') {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const geminiModel = genAI.getGenerativeModel({
        model: model || 'gemini-1.5-flash',
        systemInstruction: systemPrompt || undefined,
        generationConfig: { temperature },
      });

      // Conversión de historial para Gemini
      const lastUserMsg = messages[messages.length - 1]?.content || '';
      const chatHistory = messages.slice(0, -1).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const chat = geminiModel.startChat({ history: chatHistory });
      const result = await chat.sendMessage(lastUserMsg);
      const response = await result.response;
      return response.text();
    } catch (err: any) {
      console.error('Error invocando Gemini:', err);
      throw new Error(`Error en llamada a Gemini: ${err.message}`);
    }
  }

  // 2. Anthropic Claude
  if (provider === 'anthropic') {
    try {
      const anthropicMessages = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: model || 'claude-3-5-sonnet-20241022',
          system: systemPrompt,
          messages: anthropicMessages,
          max_tokens: 1024,
          temperature,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || 'Error en API de Anthropic');
      }
      return data?.content?.[0]?.text || '';
    } catch (err: any) {
      console.error('Error invocando Anthropic:', err);
      throw new Error(`Error en llamada a Anthropic: ${err.message}`);
    }
  }

  // 3. OpenAI / Groq / DeepSeek / Endpoint Compatible OpenAI
  let endpoint = 'https://api.openai.com/v1/chat/completions';
  if (provider === 'groq') {
    endpoint = 'https://api.groq.com/openai/v1/chat/completions';
  } else if (provider === 'deepseek') {
    endpoint = 'https://api.deepseek.com/chat/completions';
  } else if (baseUrl) {
    endpoint = baseUrl.endsWith('/chat/completions')
      ? baseUrl
      : `${baseUrl.replace(/\/$/, '')}/chat/completions`;
  }

  const payloadMessages = [];
  if (systemPrompt) {
    payloadMessages.push({ role: 'system', content: systemPrompt });
  }
  payloadMessages.push(...messages);

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        messages: payloadMessages,
        temperature,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Error en API de ${provider} (${res.status})`);
    }
    return data?.choices?.[0]?.message?.content || '';
  } catch (err: any) {
    console.error(`Error invocando ${provider}:`, err);
    throw new Error(`Error en llamada a ${provider}: ${err.message}`);
  }
}

/**
 * Enrutador RAG Semántico:
 * Selecciona los documentos de la base de conocimiento que coincidan con la intención
 * o cuya regla/descripción aplique a la consulta del usuario.
 */
export async function matchRelevantDocuments(
  tenantId: string,
  userQuery: string,
  targetAgent: 'CUSTOMER_BOT' | 'INTERNAL_COPILOT' | 'ALL'
): Promise<string> {
  const docs = await basePrisma.knowledgeDocument.findMany({
    where: {
      tenantId,
      targetAgent: { in: [targetAgent, 'ALL'] },
    },
  });

  if (!docs || docs.length === 0) return '';

  const queryLower = userQuery.toLowerCase();

  // Puntuar cada documento según palabras clave y descripción
  const scoredDocs = docs.map((doc) => {
    let score = 0;
    const titleLower = doc.title.toLowerCase();
    const descLower = (doc.description || '').toLowerCase();
    const contentLower = doc.rawContent.toLowerCase();

    // Palabras relevantes de la consulta
    const queryWords = queryLower
      .split(/\s+/)
      .map((w) => w.replace(/[^\w]/g, ''))
      .filter((w) => w.length > 3);

    for (const word of queryWords) {
      if (titleLower.includes(word)) score += 4;
      if (descLower.includes(word)) score += 5; // La regla semántica de intención tiene la prioridad más alta
      if (contentLower.includes(word)) score += 1;
    }

    // Reglas semánticas clave comunes (precios, pagos, promociones, horarios, soporte)
    const priceIntent = /precio|cuanto|cuesta|valor|tarifa|costo|pagar|pago|transferencia|tarjeta|cuotas|descuento|promo/i.test(queryLower);
    if (priceIntent && (descLower.includes('precio') || descLower.includes('tarifa') || descLower.includes('pago') || descLower.includes('costo'))) {
      score += 15;
    }

    const scheduleIntent = /horario|abierto|atienden|direccion|ubicacion|donde estan/i.test(queryLower);
    if (scheduleIntent && (descLower.includes('horario') || descLower.includes('ubicacion') || descLower.includes('direccion'))) {
      score += 15;
    }

    return { doc, score };
  });

  // Tomar los documentos que hayan tenido coincidencia, o los 2 primeros por defecto si la base es pequeña
  const relevant = scoredDocs
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.doc);

  const selectedDocs = relevant.length > 0 ? relevant : docs.slice(0, 1);

  return selectedDocs
    .map(
      (d) =>
        `### [DOCUMENTO DE NEGOCIO: ${d.title}]\nREGLA DE USO: ${d.description || 'Información general'}\nCONTENIDO:\n${d.rawContent}\n---`
    )
    .join('\n\n');
}

/**
 * Clasifica a un cliente con IA según el historial de la conversación
 * y las descripciones/criterios de cada categoría creadas por el usuario.
 */
export async function classifyContactWithAi(tenantId: string, contactId: string): Promise<{
  tagId: string | null;
  tagName: string;
  reason: string;
}> {
  const contact = await basePrisma.contact.findUnique({
    where: { id: contactId },
    include: {
      conversations: {
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
            take: 30,
          },
        },
      },
    },
  });

  if (!contact) {
    throw new Error('Contacto no encontrado');
  }

  // Obtener categorías definidas por el usuario
  let tags = await basePrisma.contactTag.findMany({
    where: { tenantId },
  });

  // Si el usuario no creó ninguna, proveer categorías estándar inteligentes
  if (tags.length === 0) {
    const defaultTag1 = await basePrisma.contactTag.create({
      data: {
        tenantId,
        name: 'Lead Caliente',
        color: '#10b981',
        description: 'Usuarios que consultan precios, disponibilidad y tienen alta intención de compra inmediata.',
      },
    });
    const defaultTag2 = await basePrisma.contactTag.create({
      data: {
        tenantId,
        name: 'No quiere nada',
        color: '#ef4444',
        description: 'Usuarios que solo buscan cosas gratis, regatean excesivamente o no tienen intención real de comprar.',
      },
    });
    const defaultTag3 = await basePrisma.contactTag.create({
      data: {
        tenantId,
        name: 'Soporte Post-Venta',
        color: '#3b82f6',
        description: 'Clientes existentes con dudas de uso, pedidos o reclamos técnicos.',
      },
    });
    tags = [defaultTag1, defaultTag2, defaultTag3];
  }

  // Recopilar conversación
  const allMessages = contact.conversations.flatMap((c) => c.messages);
  const conversationTranscript =
    allMessages.length > 0
      ? allMessages.map((m) => `${m.direction === 'INBOUND' ? 'CLIENTE' : 'EMPRESA'}: ${m.content}`).join('\n')
      : 'Sin mensajes previos en el historial.';

  // Detectar origen si hay mención a Reels en los mensajes
  let detectedOrigin = contact.sourceOrigin;
  if (!detectedOrigin) {
    const reelMsg = allMessages.find((m) => m.content.includes('[Comentario en Reel]'));
    if (reelMsg) {
      detectedOrigin = 'Instagram Reel (Comentario)';
    } else if (contact.phone) {
      detectedOrigin = 'WhatsApp Directo';
    } else if (contact.instagramHandle) {
      detectedOrigin = 'Instagram DM Directo';
    } else {
      detectedOrigin = 'Canal Desconocido';
    }
  }

  const aiConfig = await getTenantAiConfig(tenantId);

  const tagsListPrompt = tags
    .map((t, idx) => `${idx + 1}. Nombre: "${t.name}" (ID: ${t.id})\n   Descripción/Regla: ${t.description || 'Sin descripción'}\n   Criterio: ${t.criteria || 'General'}`)
    .join('\n');

  const systemInstruction = `Eres un auditor analista de CRM experto en prospección y ventas.
Tu tarea es analizar el historial de mensajes de este cliente y clasificarlo en EXACTAMENTE UNA de las categorías disponibles.
Debes fundamentar con precisión el motivo basándote en el tono, las preguntas, objeciones y la actitud del usuario.

CATEGORÍAS DISPONIBLES:
${tagsListPrompt}

FORMATO ESTRICTO DE RESPUESTA EN JSON (sin bloques de código markdown):
{
  "tagId": "ID de la categoría elegida",
  "tagName": "Nombre exacto de la categoría",
  "reason": "Explicación concisa de 1 o 2 oraciones justificando la elección en base a lo que dijo el cliente"
}`;

  const prompt = `HISTORIAL DE LA CONVERSACIÓN DEL CLIENTE:
${conversationTranscript}

Clasifica a este cliente ahora según las reglas descritas.`;

  try {
    const rawResponse = await callUniversalLlm({
      provider: aiConfig.provider,
      apiKey: aiConfig.apiKey,
      model: aiConfig.model,
      baseUrl: aiConfig.baseUrl,
      systemPrompt: systemInstruction,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
    });

    const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);

    const chosenTag = tags.find((t) => t.id === parsed.tagId || t.name.toLowerCase() === (parsed.tagName || '').toLowerCase()) || tags[0];

    // Asignar etiqueta en DB
    await basePrisma.contactTagPivot.deleteMany({
      where: { contactId },
    });

    await basePrisma.contactTagPivot.create({
      data: {
        contactId,
        tagId: chosenTag.id,
      },
    });

    // Actualizar contacto con origen y justificación de IA
    await basePrisma.contact.update({
      where: { id: contactId },
      data: {
        sourceOrigin: detectedOrigin,
        aiClassificationReason: parsed.reason || 'Clasificado según el tono y preguntas del cliente en el historial.',
        lastClassifiedAt: new Date(),
      },
    });

    return {
      tagId: chosenTag.id,
      tagName: chosenTag.name,
      reason: parsed.reason || 'Clasificado por análisis de conversación.',
    };
  } catch (err: any) {
    console.warn('Fallback en clasificación IA:', err.message);
    const fallbackTag = tags[0];

    await basePrisma.contactTagPivot.deleteMany({ where: { contactId } });
    await basePrisma.contactTagPivot.create({ data: { contactId, tagId: fallbackTag.id } });
    await basePrisma.contact.update({
      where: { id: contactId },
      data: {
        sourceOrigin: detectedOrigin,
        aiClassificationReason: 'Asignado preliminarmente. Puedes re-clasificarlo cuando desees.',
        lastClassifiedAt: new Date(),
      },
    });

    return {
      tagId: fallbackTag.id,
      tagName: fallbackTag.name,
      reason: 'Asignación preliminar por falta de API Key o error temporal.',
    };
  }
}
