'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot,
  Brain,
  Key,
  Sparkles,
  FileText,
  Upload,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Send,
  Sliders,
  ShieldCheck,
  Zap,
  Layers,
  ChevronRight,
  ExternalLink,
  MessageSquare,
  Lock,
} from 'lucide-react';

interface KnowledgeDoc {
  id: string;
  title: string;
  description: string;
  targetAgent: 'CUSTOMER_BOT' | 'INTERNAL_COPILOT' | 'ALL';
  fileType: string;
  rawContent: string;
  chunkCount: number;
  createdAt: string;
}

interface AiConfigState {
  useCustomApiKey: boolean;
  customProvider: string;
  customModel: string;
  customBaseUrl: string;
  maskedApiKey: string;
  hasKey: boolean;
  temperature: number;
  isCustomerBotActive: boolean;
  customerBotPrompt: string;
  isInternalCopilotActive: boolean;
  internalCopilotPrompt: string;
  defaultProviderAvailable: boolean;
}

export default function AiAgentsPage() {
  const [activeTab, setActiveTab] = useState<'agents' | 'rag' | 'byok' | 'copilot_chat'>('agents');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Estados de Configuración de IA
  const [aiConfig, setAiConfig] = useState<AiConfigState>({
    useCustomApiKey: false,
    customProvider: 'gemini',
    customModel: 'gemini-1.5-flash',
    customBaseUrl: '',
    maskedApiKey: '',
    hasKey: false,
    temperature: 0.3,
    isCustomerBotActive: true,
    customerBotPrompt: '',
    isInternalCopilotActive: true,
    internalCopilotPrompt: '',
    defaultProviderAvailable: true,
  });

  const [inputApiKey, setInputApiKey] = useState('');
  const [testingConnection, setTestingConnection] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  // Estados de Base de Conocimiento (RAG)
  const [documents, setDocuments] = useState<KnowledgeDoc[]>([]);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docDescription, setDocDescription] = useState('');
  const [docTargetAgent, setDocTargetAgent] = useState<'CUSTOMER_BOT' | 'INTERNAL_COPILOT' | 'ALL'>('ALL');
  const [docContent, setDocContent] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);

  // Estados del Chat interactivo con el Copiloto
  const [copilotMessages, setCopilotMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content:
        '¡Hola! 👋 Soy tu Copiloto Estratégico de OMNIA. Conozco las políticas y documentos de tu negocio. ¿En qué te ayudo hoy? (estrategias de marketing, flujos de automatización para reels o análisis de clientes).',
    },
  ]);
  const [copilotInput, setCopilotInput] = useState('');
  const [copilotSending, setCopilotSending] = useState(false);

  const fetchAiConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/settings/ai');
      const data = await res.json();
      if (!data.error) {
        setAiConfig(data);
      }
    } catch (e) {
      console.error('Error al cargar config de IA:', e);
    }
  }, []);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/knowledge');
      const data = await res.json();
      if (data.documents) {
        setDocuments(data.documents);
      }
    } catch (e) {
      console.error('Error al cargar documentos RAG:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAiConfig();
    fetchDocuments();
  }, [fetchAiConfig, fetchDocuments]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Guardar configuración general de IA
  const handleSaveAiConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingConfig(true);

    try {
      const payload: any = {
        useCustomApiKey: aiConfig.useCustomApiKey,
        customProvider: aiConfig.customProvider,
        customModel: aiConfig.customModel,
        customBaseUrl: aiConfig.customBaseUrl,
        temperature: aiConfig.temperature,
        isCustomerBotActive: aiConfig.isCustomerBotActive,
        customerBotPrompt: aiConfig.customerBotPrompt,
        isInternalCopilotActive: aiConfig.isInternalCopilotActive,
        internalCopilotPrompt: aiConfig.internalCopilotPrompt,
      };

      if (inputApiKey.trim()) {
        payload.customApiKey = inputApiKey.trim();
      }

      const res = await fetch('/api/settings/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        showFeedback('success', 'Configuración de IA guardada exitosamente.');
        setInputApiKey('');
        await fetchAiConfig();
      } else {
        showFeedback('error', data.error || 'Error al guardar configuración');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setSavingConfig(false);
    }
  };

  // Probar conexión con la API Key ingresada
  const handleTestConnection = async () => {
    setTestingConnection(true);
    try {
      const res = await fetch('/api/settings/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testConnection: true,
          customApiKey: inputApiKey.trim() || undefined,
          customProvider: aiConfig.customProvider,
          customModel: aiConfig.customModel,
          customBaseUrl: aiConfig.customBaseUrl,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showFeedback('success', `¡Conexión verificada con ${aiConfig.customProvider}! (${data.details})`);
      } else {
        showFeedback('error', data.error || 'Fallo al verificar la clave');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setTestingConnection(false);
    }
  };

  // Guardar nuevo documento RAG
  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;
    setSavingDoc(true);

    try {
      const res = await fetch('/api/knowledge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: docTitle.trim(),
          description: docDescription.trim(),
          targetAgent: docTargetAgent,
          rawContent: docContent.trim(),
          fileType: 'text',
        }),
      });

      if (res.ok) {
        setDocTitle('');
        setDocDescription('');
        setDocContent('');
        setIsDocModalOpen(false);
        showFeedback('success', 'Documento indexado en la Base de Conocimiento RAG.');
        await fetchDocuments();
      } else {
        const data = await res.json();
        showFeedback('error', data.error || 'Error al guardar documento');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDeleteDoc = async (id: string) => {
    if (!confirm('¿Eliminar este documento de la base de conocimiento?')) return;
    try {
      const res = await fetch(`/api/knowledge?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchDocuments();
        showFeedback('success', 'Documento eliminado.');
      }
    } catch (err: any) {
      showFeedback('error', err.message);
    }
  };

  // Enviar mensaje al Copiloto
  const handleSendCopilotMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!copilotInput.trim() || copilotSending) return;

    const userText = copilotInput.trim();
    setCopilotInput('');
    setCopilotMessages((prev) => [...prev, { role: 'user', content: userText }]);
    setCopilotSending(true);

    try {
      const res = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: copilotMessages,
        }),
      });

      const data = await res.json();
      if (res.ok && data.reply) {
        setCopilotMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
      } else {
        setCopilotMessages((prev) => [
          ...prev,
          { role: 'assistant', content: `⚠️ Error: ${data.error || 'No se pudo generar respuesta'}` },
        ]);
      }
    } catch (err: any) {
      setCopilotMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `⚠️ Error de conexión: ${err.message}` },
      ]);
    } finally {
      setCopilotSending(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
      {/* Cabecera Superior */}
      <div className="border-b border-border bg-card/80 backdrop-blur-md p-4 md:px-8 py-5 flex-shrink-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl text-purple-400 border border-purple-500/30">
                <Brain className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-black tracking-tight">Agentes IA & Base de Conocimiento (RAG)</h1>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Configura tus propios modelos de IA (BYOK), alimenta a tus agentes con documentos de negocio y asesórate con tu Copiloto interno.
            </p>
          </div>

          {/* Selector de Pestañas */}
          <div className="flex items-center p-1 bg-secondary/80 rounded-2xl border border-border/80 self-start md:self-auto overflow-x-auto">
            <button
              onClick={() => setActiveTab('agents')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'agents' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Agentes (Dual)</span>
            </button>

            <button
              onClick={() => setActiveTab('rag')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'rag' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Base RAG ({documents.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('byok')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'byok' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Key className="h-3.5 w-3.5" />
              <span>API Keys (BYOK)</span>
            </button>

            <button
              onClick={() => setActiveTab('copilot_chat')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'copilot_chat' ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Chatear con Copiloto</span>
            </button>
          </div>
        </div>

        {/* Banner de Feedback */}
        {feedback && (
          <div
            className={`mt-3 p-3 rounded-xl border text-xs flex items-center gap-2 animate-in fade-in duration-200 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>

      {/* Contenido según pestaña */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        {/* PESTAÑA 1: AGENTES DUALES */}
        {activeTab === 'agents' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Agente 1: Bot de Redes Sociales */}
              <div className="p-6 rounded-3xl border border-border bg-card/60 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                        📱
                      </div>
                      <div>
                        <h3 className="font-bold text-sm">Bot Comercial de Redes Sociales</h3>
                        <p className="text-[11px] text-muted-foreground">WhatsApp Cloud & Instagram Direct</p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiConfig.isCustomerBotActive}
                        onChange={(e) =>
                          setAiConfig((prev) => ({ ...prev, isCustomerBotActive: e.target.checked }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
                    </label>
                  </div>

                  <p className="text-xs text-muted-foreground mb-4">
                    Responde automáticamente las preguntas de tus clientes en WhatsApp e Instagram con información comercial, resolución de dudas y venta al público.
                  </p>

                  <div className="space-y-2 mb-4">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <span>Prompt de Personalidad & Instrucciones Comerciales</span>
                    </label>
                    <textarea
                      rows={5}
                      value={aiConfig.customerBotPrompt}
                      onChange={(e) =>
                        setAiConfig((prev) => ({ ...prev, customerBotPrompt: e.target.value }))
                      }
                      placeholder="Instrucciones para el bot comercial..."
                      className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary leading-relaxed text-foreground"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 text-[11px] text-muted-foreground flex items-center gap-2">
                    <Layers className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                    <span>
                      RAG Vinculado: Consulta automáticamente documentos con intención comercial y precios antes de responder.
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-border flex justify-end">
                  <button
                    onClick={() => handleSaveAiConfig()}
                    disabled={savingConfig}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {savingConfig ? 'Guardando...' : 'Guardar Bot de Redes'}
                  </button>
                </div>
              </div>

              {/* Agente 2: Copiloto Interno OMNIA */}
              <div className="p-6 rounded-3xl border border-border bg-card/60 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                        🧠
                      </div>
                      <div>
                        <h3 className="font-bold text-sm">Copiloto Estratégico Interno</h3>
                        <p className="text-[11px] text-muted-foreground">Asesor de Negocio & Marketing para el Usuario</p>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aiConfig.isInternalCopilotActive}
                        onChange={(e) =>
                          setAiConfig((prev) => ({ ...prev, isInternalCopilotActive: e.target.checked }))
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
                    </label>
                  </div>

                  <p className="text-xs text-muted-foreground mb-4">
                    Tu asistente privado dentro de Omnia para diseñar estrategias de captación, redactar copys de reels, configurar flujos y analizar métricas conociendo tu negocio.
                  </p>

                  <div className="space-y-2 mb-4">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <span>Instrucciones de Asesoría & Enfoque de Negocio</span>
                    </label>
                    <textarea
                      rows={5}
                      value={aiConfig.internalCopilotPrompt}
                      onChange={(e) =>
                        setAiConfig((prev) => ({ ...prev, internalCopilotPrompt: e.target.value }))
                      }
                      placeholder="Instrucciones para el copiloto estratégico..."
                      className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary leading-relaxed text-foreground"
                    />
                  </div>

                  <div className="p-3 rounded-xl bg-secondary/30 border border-border/60 text-[11px] text-muted-foreground flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-400 flex-shrink-0" />
                    <span>
                      Disponible 24/7 en la pestaña "Chatear con Copiloto" con todo el contexto de tu empresa.
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-border flex justify-end">
                  <button
                    onClick={() => handleSaveAiConfig()}
                    disabled={savingConfig}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {savingConfig ? 'Guardando...' : 'Guardar Copiloto Interno'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 2: BASE DE CONOCIMIENTO (RAG CON REGLAS DE INTENCIÓN) */}
        {activeTab === 'rag' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Documentos & Políticas de Negocio (RAG)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Sube listas de precios, preguntas frecuentes, catálogos o políticas con una regla de activación para que la IA sepa exactamente cuándo recurrir a cada documento.
                </p>
              </div>

              <button
                onClick={() => setIsDocModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 flex items-center gap-2 self-start sm:self-auto shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Agregar Documento</span>
              </button>
            </div>

            {/* Lista de Documentos */}
            {documents.length === 0 ? (
              <div className="p-12 text-center border border-dashed border-border rounded-3xl bg-card/40">
                <FileText className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <h4 className="font-bold text-sm mb-1">Sin documentos en la Base de Conocimiento</h4>
                <p className="text-xs text-muted-foreground max-w-md mx-auto mb-4">
                  Agrega listas de precios, políticas de envío o catálogos para que tus agentes de IA tengan el contexto exacto de tu negocio.
                </p>
                <button
                  onClick={() => setIsDocModalOpen(true)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-secondary hover:bg-muted text-foreground"
                >
                  Agregar el primer documento
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-5 rounded-3xl border border-border bg-card/60 hover:bg-card transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 rounded-xl bg-primary/10 text-primary">
                            <FileText className="h-4 w-4" />
                          </div>
                          <h4 className="font-bold text-sm text-foreground">{doc.title}</h4>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary font-medium">
                          {doc.targetAgent === 'CUSTOMER_BOT'
                            ? 'Bot Redes'
                            : doc.targetAgent === 'INTERNAL_COPILOT'
                            ? 'Copiloto'
                            : 'Todos'}
                        </span>
                      </div>

                      {/* Regla de Activación Semántica (Requerimiento 5) */}
                      <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 text-xs my-3">
                        <p className="text-[10px] font-bold text-primary uppercase tracking-wider mb-1">
                          Regla de Activación Semántica:
                        </p>
                        <p className="text-foreground text-xs leading-relaxed italic">
                          "{doc.description || 'Información de consulta general.'}"
                        </p>
                      </div>

                      <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed mb-3">
                        {doc.rawContent}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-border/60 text-[11px] text-muted-foreground">
                      <span>{doc.chunkCount} fragmentos indexados</span>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="text-rose-400 hover:text-rose-300 p-1 rounded-lg hover:bg-rose-500/10 transition-colors"
                        title="Eliminar documento"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PESTAÑA 3: CONFIGURACIÓN DE API KEYS (BYOK) */}
        {activeTab === 'byok' && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="p-6 rounded-3xl border border-border bg-card/60 shadow-sm space-y-6">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <Key className="h-5 w-5 text-amber-400" />
                  Modelo & Proveedor de Inteligencia Artificial
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Elige entre usar la infraestructura de IA incluida por defecto en Omnia o conectar tu propia API Key de cualquier proveedor.
                </p>
              </div>

              {/* Selector de Modo: Default vs BYOK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setAiConfig((prev) => ({ ...prev, useCustomApiKey: false }))}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    !aiConfig.useCustomApiKey
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-border bg-secondary/30 hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <Zap className="h-4 w-4 text-emerald-400" />
                      IA Incluida de OMNIA (Por Defecto)
                    </span>
                    {!aiConfig.useCustomApiKey && <CheckCircle2 className="h-4 w-4 text-primary" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Cero configuración. Omnia gestiona el cómputo y consumo de los modelos de forma transparente.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setAiConfig((prev) => ({ ...prev, useCustomApiKey: true }))}
                  className={`p-4 rounded-2xl border text-left transition-all ${
                    aiConfig.useCustomApiKey
                      ? 'border-purple-500 bg-purple-500/10 shadow-sm'
                      : 'border-border bg-secondary/30 hover:bg-secondary/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
                      <Key className="h-4 w-4 text-purple-400" />
                      Usar mi Propia API Key (BYOK)
                    </span>
                    {aiConfig.useCustomApiKey && <CheckCircle2 className="h-4 w-4 text-purple-400" />}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Conecta tus credenciales privadas de OpenAI, Claude, Gemini, DeepSeek o modelos locales.
                  </p>
                </button>
              </div>

              {/* Formulario BYOK cuando está activado */}
              {aiConfig.useCustomApiKey && (
                <div className="p-5 rounded-2xl border border-purple-500/30 bg-purple-950/10 space-y-4 animate-in fade-in duration-200">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Proveedor de IA</label>
                      <select
                        value={aiConfig.customProvider}
                        onChange={(e) => {
                          const p = e.target.value;
                          let defaultModel = 'gemini-1.5-flash';
                          if (p === 'openai') defaultModel = 'gpt-4o-mini';
                          if (p === 'anthropic') defaultModel = 'claude-3-5-sonnet-20241022';
                          if (p === 'deepseek') defaultModel = 'deepseek-chat';
                          if (p === 'groq') defaultModel = 'llama-3.3-70b-versatile';
                          setAiConfig((prev) => ({ ...prev, customProvider: p, customModel: defaultModel }));
                        }}
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      >
                        <option value="gemini">Google Gemini (Oficial)</option>
                        <option value="openai">OpenAI (ChatGPT)</option>
                        <option value="anthropic">Anthropic (Claude)</option>
                        <option value="deepseek">DeepSeek (V3 / R1)</option>
                        <option value="groq">Groq (Ultra-Rápido)</option>
                        <option value="custom">Endpoint Personalizado (OpenAI-compatible / Ollama)</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Modelo</label>
                      <input
                        type="text"
                        value={aiConfig.customModel}
                        onChange={(e) => setAiConfig((prev) => ({ ...prev, customModel: e.target.value }))}
                        placeholder="Ej: gpt-4o, gemini-1.5-flash, claude-3-5-sonnet"
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      />
                    </div>
                  </div>

                  {aiConfig.customProvider === 'custom' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold">Base URL (Opcional para Ollama / Servidores locales)</label>
                      <input
                        type="text"
                        value={aiConfig.customBaseUrl}
                        onChange={(e) => setAiConfig((prev) => ({ ...prev, customBaseUrl: e.target.value }))}
                        placeholder="http://localhost:11434/v1"
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold">API Key Privada</label>
                      {aiConfig.hasKey && (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                          <Lock className="h-3 w-3" /> Clave guardada: {aiConfig.maskedApiKey}
                        </span>
                      )}
                    </div>
                    <input
                      type="password"
                      value={inputApiKey}
                      onChange={(e) => setInputApiKey(e.target.value)}
                      placeholder={aiConfig.hasKey ? '•••••••••••••••••••••••••••••••• (dejar vacío para conservar)' : 'Pega tu clave sk-...'}
                      className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary font-mono text-foreground"
                    />
                  </div>

                  {/* Botón de prueba de conexión en vivo */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={handleTestConnection}
                      disabled={testingConnection || (!inputApiKey.trim() && !aiConfig.hasKey)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-purple-500/40 text-purple-300 hover:bg-purple-500/10 flex items-center gap-1.5 transition-all disabled:opacity-50"
                    >
                      <Sparkles className={`h-3.5 w-3.5 ${testingConnection ? 'animate-spin' : ''}`} />
                      <span>{testingConnection ? 'Verificando con proveedor...' : 'Probar Conexión en Vivo'}</span>
                    </button>

                    <span className="text-[11px] text-muted-foreground">
                      Cifrado seguro con AES-256 en base de datos.
                    </span>
                  </div>
                </div>
              )}

              {/* Botón Guardar */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => handleSaveAiConfig()}
                  disabled={savingConfig}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 shadow-md transition-all disabled:opacity-50"
                >
                  {savingConfig ? 'Guardando...' : 'Guardar Preferencias de IA'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PESTAÑA 4: CHAT INTERACTIVO CON EL COPILOTO */}
        {activeTab === 'copilot_chat' && (
          <div className="max-w-4xl mx-auto h-[calc(100vh-14rem)] flex flex-col rounded-3xl border border-border bg-card/60 shadow-lg overflow-hidden">
            {/* Cabecera del chat */}
            <div className="p-4 border-b border-border bg-card/90 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white flex items-center justify-center font-bold text-sm shadow-md">
                  Ω
                </div>
                <div>
                  <h3 className="font-bold text-sm">OMNIA Copilot Estratégico</h3>
                  <p className="text-[10px] text-muted-foreground">
                    Modo RAG Activo • {documents.length} documentos indexados
                  </p>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold">
                Online
              </span>
            </div>

            {/* Mensajes */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
              {copilotMessages.map((msg, idx) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div
                    key={idx}
                    className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[85%] md:max-w-xl p-3.5 rounded-2xl text-xs leading-relaxed ${
                        isAssistant
                          ? 'bg-secondary/70 text-foreground border border-border/80'
                          : 'bg-primary text-primary-foreground'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              })}

              {copilotSending && (
                <div className="flex items-center gap-1.5 p-3 rounded-2xl bg-secondary/60 text-muted-foreground text-xs w-32">
                  <Sparkles className="h-3.5 w-3.5 animate-spin text-purple-400" />
                  <span>Pensando...</span>
                </div>
              )}
            </div>

            {/* Input del Chat */}
            <form onSubmit={handleSendCopilotMessage} className="p-3 border-t border-border bg-card/90 flex items-center gap-2">
              <input
                type="text"
                value={copilotInput}
                onChange={(e) => setCopilotInput(e.target.value)}
                placeholder="Pregúntale a tu copiloto sobre estrategias de reels, precios o automatización..."
                disabled={copilotSending}
                className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-primary text-foreground"
              />
              <button
                type="submit"
                disabled={copilotSending || !copilotInput.trim()}
                className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:opacity-90 disabled:opacity-50 transition-all"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Modal para Agregar Documento a la Base RAG */}
      {isDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  Indexar Documento en Base de Conocimiento (RAG)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Establece el contenido y la condición de activación semántica para tus agentes de IA.
                </p>
              </div>
              <button onClick={() => setIsDocModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDoc} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Título del Documento *</label>
                <input
                  type="text"
                  placeholder='Ej: "Lista de Precios y Formas de Pago 2026", "Políticas de Devolución"'
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  required
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                />
              </div>

              {/* REGLA DE ACTIVACIÓN SEMÁNTICA (Requerimiento 5) */}
              <div className="space-y-1">
                <label className="text-xs font-semibold text-primary flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Regla de Activación Semántica (¿Cuándo debe recurrir la IA a este documento?) *
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Escribe la instrucción semántica exacta, por ejemplo: <em>"recurrir a este documento si el usuario pregunta por precios, formas de pago o financiación"</em>.
                </p>
                <input
                  type="text"
                  placeholder='Ej: "recurrir a este documento si el usuario pregunta por precios o formas de pago"'
                  value={docDescription}
                  onChange={(e) => setDocDescription(e.target.value)}
                  required
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">¿Qué Agente de IA tiene acceso a este documento?</label>
                <select
                  value={docTargetAgent}
                  onChange={(e) => setDocTargetAgent(e.target.value as any)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                >
                  <option value="ALL">Ambos Agentes (Redes Sociales + Copiloto Interno)</option>
                  <option value="CUSTOMER_BOT">Solo Bot Comercial de Redes Sociales (Clientes)</option>
                  <option value="INTERNAL_COPILOT">Solo Copiloto Estratégico (Uso Interno)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Contenido del Documento / Políticas *</label>
                <p className="text-[11px] text-muted-foreground">
                  Pega el texto, lista de productos, precios o información comercial.
                </p>
                <textarea
                  rows={8}
                  placeholder={`Ejemplo:\n- Plan Inicial: $25 USD / mes (incluye 1 red social y 500 DMs)\n- Plan Pro: $60 USD / mes (incluye WhatsApp + Instagram ilimitado)\n- Medios de pago: Tarjeta de crédito, Mercado Pago, Transferencia bancaria (10% descuento).`}
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  required
                  className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingDoc || !docTitle.trim() || !docContent.trim()}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {savingDoc ? 'Indexando...' : 'Indexar Documento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
