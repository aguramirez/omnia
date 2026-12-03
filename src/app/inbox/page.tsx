'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { io as socketIO, Socket } from 'socket.io-client';
import {
  MessageSquare,
  Bot,
  User,
  Send,
  PauseCircle,
  PlayCircle,
  Phone,
  Instagram,
  Video,
  Clock,
  Sparkles,
  Paperclip,
  CheckCheck,
  RefreshCw,
  Smile,
  ShieldCheck,
  Volume2,
  VolumeX,
  AlertTriangle,
  AlertCircle,
  X,
} from 'lucide-react';

interface DBMessage {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  senderType: 'CONTACT' | 'AI_BOT' | 'HUMAN_AGENT' | 'SYSTEM_CAMPAIGN';
  content: string;
  createdAt: string;
  deliveryStatus: string;
  errorDetails?: string | null;
}

interface SendErrorBanner {
  title: string;
  message: string;
  code?: string;
  channel?: string;
}

interface DBConversation {
  id: string;
  channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK';
  status: 'OPEN' | 'PENDING' | 'RESOLVED';
  isAiPaused: boolean;
  lastActivityAt: string;
  contact: {
    id: string;
    phone?: string;
    firstName?: string;
    lastName?: string;
    instagramHandle?: string;
    tiktokUsername?: string;
    customAttributes?: any;
  };
  messages: DBMessage[];
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<DBConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [contactTyping, setContactTyping] = useState<Record<string, boolean>>({});
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [sendError, setSendError] = useState<SendErrorBanner | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const soundEnabledRef = useRef<boolean>(true);

  // Reproducir sonido de notificación sintetizado (Web Audio API)
  const playNotificationChime = useCallback(() => {
    if (!soundEnabledRef.current || typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;

      // Nota 1: Re 5 (587 Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.18, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.12);

      // Nota 2: La 5 (880 Hz)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.08);
      gain2.gain.setValueAtTime(0.22, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.38);
    } catch (e) {
      console.warn('Audio notice:', e);
    }
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    if (typeof window !== 'undefined') {
      localStorage.setItem('omnia_sound_notifications', String(next));
    }
    if (next) {
      playNotificationChime();
    }
  };

  // 1. Cargar conversaciones reales de Neon (con Cache Local para carga instantánea 0ms)
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (res.ok && data.conversations) {
        setConversations(data.conversations);
        if (typeof window !== 'undefined') {
          localStorage.setItem('omnia_inbox_cache', JSON.stringify(data.conversations));
        }
        if (data.conversations.length > 0 && !selectedId) {
          setSelectedId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  }, [selectedId]);

  // 2. Conectar WebSocket, Caché Local y Notificaciones
  useEffect(() => {
    // Carga de preferencia de sonido
    if (typeof window !== 'undefined') {
      const savedSound = localStorage.getItem('omnia_sound_notifications');
      if (savedSound !== null) {
        const isEnabled = savedSound === 'true';
        setSoundEnabled(isEnabled);
        soundEnabledRef.current = isEnabled;
      }
    }

    // Carga ultra-rápida desde caché local (0ms)
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('omnia_inbox_cache');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setConversations(parsed);
            if (!selectedId) setSelectedId(parsed[0].id);
          }
        }
      } catch {}
    }

    fetchConversations();

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';
    const socket = socketIO(wsUrl, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    // Nuevo mensaje entrante o saliente
    socket.on('new_message', (data: { conversationId: string; message: DBMessage }) => {
      // Reproducir sonido si el mensaje es entrante de cualquier red social
      if (data?.message?.direction === 'INBOUND') {
        playNotificationChime();
      }

      setConversations((prev) => {
        const found = prev.find((c) => c.id === data.conversationId);
        if (!found) {
          fetchConversations();
          return prev;
        }

        const updated = prev.map((c) => {
          if (c.id === data.conversationId) {
            if (c.messages.some((m) => m.id === data.message.id)) return c;
            return {
              ...c,
              lastActivityAt: data.message.createdAt,
              messages: [...c.messages, data.message],
            };
          }
          return c;
        });

        if (typeof window !== 'undefined') {
          localStorage.setItem('omnia_inbox_cache', JSON.stringify(updated));
        }

        return updated;
      });

      // Detener typing si llega mensaje
      setContactTyping((prev) => ({ ...prev, [data.conversationId]: false }));
    });

    // Evento de "Escribiendo..."
    socket.on('typing', (data: { conversationId: string; isTyping: boolean }) => {
      setContactTyping((prev) => ({
        ...prev,
        [data.conversationId]: data.isTyping,
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchConversations, playNotificationChime]);

  const currentChat = conversations.find((c) => c.id === selectedId) || conversations[0];

  // 3. Auto-scroll suave hacia el último mensaje recibido/enviado
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    setSendError(null);
    scrollToBottom('auto');
  }, [selectedId]);

  useEffect(() => {
    scrollToBottom('smooth');
  }, [currentChat?.messages?.length, contactTyping[currentChat?.id]]);

  // 4. Enviar mensaje
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const messageText = inputText;
    const targetRecipient =
      currentChat?.channel === 'INSTAGRAM'
        ? (currentChat?.contact?.customAttributes as any)?.igsid ||
          currentChat?.contact?.instagramHandle ||
          'usuario_instagram'
        : currentChat?.channel === 'TIKTOK'
        ? (currentChat?.contact?.customAttributes as any)?.tiktokOpenId ||
          currentChat?.contact?.tiktokUsername ||
          'usuario_tiktok'
        : currentChat?.contact?.phone || '5493885056441';

    setSendError(null);
    setInputText('');
    setIsSending(true);

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentChat?.id,
          to: targetRecipient,
          text: messageText,
          channel: currentChat?.channel || 'WHATSAPP',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        // Restaurar el borrador para que el operador no pierda el texto escrito
        setInputText(messageText);
        setSendError({
          title: data.errorTitle || 'No se pudo enviar el mensaje',
          message: data.error || 'Error rechazado por la red social.',
          code: data.errorCode,
          channel: data.channel || currentChat?.channel,
        });
        // Refrescar para mostrar estado actualizado
        fetchConversations();
      }
    } catch (err: any) {
      setInputText(messageText);
      setSendError({
        title: 'Error de conexión con el servidor',
        message: err.message || 'No se pudo contactar con el servidor de Omnia.',
        code: 'NETWORK_ERROR',
      });
    } finally {
      setIsSending(false);
    }
  };

  // Simular animación de "escribiendo..." de contacto para testing
  const toggleTestTyping = () => {
    if (!currentChat) return;
    const currentStatus = !!contactTyping[currentChat.id];
    setContactTyping((prev) => ({ ...prev, [currentChat.id]: !currentStatus }));
  };

  const channel = currentChat?.channel || 'WHATSAPP';

  const getContactDisplayName = (contact?: DBConversation['contact']) => {
    if (!contact) return 'Contacto Desconocido';
    const name = `${contact.firstName || ''} ${contact.lastName || ''}`.trim();
    return name || contact.phone || contact.instagramHandle || 'Contacto';
  };

  // Estilos visuales por red social
  const getThemeStyles = () => {
    switch (channel) {
      case 'INSTAGRAM':
        return {
          chatBg: 'bg-slate-950',
          chatStyle: {
            background: 'radial-gradient(circle at 50% 20%, rgba(131, 58, 180, 0.18) 0%, rgba(253, 29, 29, 0.08) 50%, rgba(0, 0, 0, 0.95) 100%)',
          },
          headerBadge: 'bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600 text-white font-bold',
          outboundBubble: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-tr-none shadow-md',
          inboundBubble: 'bg-zinc-800/90 text-zinc-100 border border-white/10 rounded-tl-none shadow-sm',
          sendBtn: 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:opacity-90',
          accentText: 'text-pink-400',
          typingDot: 'bg-pink-400',
          label: 'Instagram Direct',
          borderAccent: 'border-pink-500/30',
        };
      case 'TIKTOK':
        return {
          chatBg: 'bg-[#010101]',
          chatStyle: {
            backgroundColor: '#050505',
          },
          headerBadge: 'bg-zinc-900 border border-cyan-400/40 text-cyan-300 font-bold shadow-[0_0_10px_rgba(37,244,238,0.2)]',
          outboundBubble: 'bg-[#fe2c55] text-white rounded-tr-none shadow-md',
          inboundBubble: 'bg-zinc-900 text-zinc-100 border border-zinc-800 rounded-tl-none',
          sendBtn: 'bg-[#fe2c55] text-white hover:bg-[#e0264b]',
          accentText: 'text-cyan-400',
          typingDot: 'bg-[#fe2c55]',
          label: 'TikTok Business Messaging',
          borderAccent: 'border-cyan-500/30',
        };
      case 'WHATSAPP':
      default:
        return {
          chatBg: 'bg-[#0b141a]',
          chatStyle: {
            backgroundImage: "url('/whatsapp-bg.jpg')",
            backgroundRepeat: 'repeat',
            backgroundSize: '410px',
            backgroundColor: '#0b141a',
          },
          headerBadge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold',
          outboundBubble: 'bg-[#005c4b] text-emerald-50 rounded-tr-none shadow-md border border-emerald-600/20',
          inboundBubble: 'bg-[#202c33] text-gray-100 rounded-tl-none shadow-md border border-white/5',
          sendBtn: 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-md shadow-emerald-950/40',
          accentText: 'text-emerald-400',
          typingDot: 'bg-emerald-400',
          label: 'WhatsApp Cloud API',
          borderAccent: 'border-emerald-500/30',
        };
    }
  };

  const theme = getThemeStyles();
  const isCurrentlyTyping = !!contactTyping[currentChat?.id];

  // ¿El chat actual está pendiente de respuesta?
  const currentChatLastMsg = currentChat?.messages?.[currentChat?.messages.length - 1];
  const isCurrentChatUnreplied = !!currentChatLastMsg && currentChatLastMsg.direction === 'INBOUND';

  // Cálculo real de ventana de conversación (24h en Meta / 48h en TikTok) desde el último mensaje INBOUND
  const windowLimitHours = channel === 'TIKTOK' ? 48 : 24;
  const lastInboundMsg = currentChat?.messages
    ? [...currentChat.messages].reverse().find((m) => m.direction === 'INBOUND')
    : undefined;

  let isWindowExpired = false;
  let windowLabel = `Ventana ${windowLimitHours}h Activa`;
  if (lastInboundMsg) {
    const elapsedMs = Date.now() - new Date(lastInboundMsg.createdAt).getTime();
    const elapsedHours = elapsedMs / (1000 * 60 * 60);
    if (elapsedHours >= windowLimitHours) {
      isWindowExpired = true;
      const daysAgo = Math.floor(elapsedHours / 24);
      windowLabel =
        daysAgo >= 1
          ? `Ventana ${windowLimitHours}h Vencida (hace ${daysAgo}d)`
          : `Ventana ${windowLimitHours}h Vencida`;
    } else {
      const remainingHours = Math.max(1, Math.ceil(windowLimitHours - elapsedHours));
      windowLabel = `Ventana ${windowLimitHours}h Activa (${remainingHours}h)`;
    }
  }

  return (
    <div className="flex-1 flex h-[calc(100vh-4rem)] md:h-screen max-h-screen overflow-hidden">
      {/* Columna Izquierda: Lista de Conversaciones */}
      <div className="w-full md:w-80 lg:w-96 border-r border-border bg-card flex flex-col flex-shrink-0 h-full overflow-hidden">
        {/* Cabecera de la lista */}
        <div className="p-4 border-b border-border flex items-center justify-between flex-shrink-0 bg-card">
          <div>
            <h2 className="font-bold text-lg flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Bandeja Unificada
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className="text-[11px] text-muted-foreground">
                {socketConnected ? 'WebSocket Conectado (0ms)' : 'Conectando...'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Botón de Sonido con Persistencia en LocalStorage */}
            <button
              onClick={toggleSound}
              title={soundEnabled ? 'Notificaciones con sonido activadas (clic para silenciar)' : 'Sonido silenciado (clic para activar)'}
              className={`p-2 rounded-lg transition-colors flex items-center gap-1 text-xs font-semibold ${
                soundEnabled
                  ? 'text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30'
                  : 'text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            <button
              onClick={fetchConversations}
              title="Sincronizar"
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Lista con scroll propio */}
        <div className="divide-y divide-border/60 overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
              <p>No hay conversaciones activas.</p>
              <p className="font-semibold text-foreground">
                Escribe un mensaje abajo para chatear con tu WhatsApp real o Instagram.
              </p>
            </div>
          ) : (
            conversations.map((chat) => {
              const lastMsg = chat.messages?.[chat.messages.length - 1];
              const contactName = getContactDisplayName(chat.contact);
              const isSelected = selectedId === chat.id || (!selectedId && currentChat?.id === chat.id);
              const isTypingThisChat = !!contactTyping[chat.id];

              // CONDICIÓN: El chat está "No respondido" si el último mensaje lo envió el contacto (INBOUND)
              const isUnreplied = !!lastMsg && lastMsg.direction === 'INBOUND';

              return (
                <button
                  key={chat.id}
                  onClick={() => setSelectedId(chat.id)}
                  className={`w-full p-4 text-left flex items-start gap-3 transition-colors relative ${
                    isSelected ? 'bg-muted/80' : 'hover:bg-muted/40'
                  } ${isUnreplied ? 'border-l-4 border-l-emerald-500 bg-emerald-950/15' : ''}`}
                >
                  <div className="relative flex-shrink-0">
                    <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                      {contactName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-card border border-border">
                      {chat.channel === 'WHATSAPP' && <Phone className="h-3 w-3 text-emerald-400" />}
                      {chat.channel === 'INSTAGRAM' && <Instagram className="h-3 w-3 text-pink-400" />}
                      {chat.channel === 'TIKTOK' && <Video className="h-3 w-3 text-sky-400" />}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className={`text-sm truncate ${isUnreplied ? 'font-bold text-foreground' : 'font-semibold'}`}>
                          {contactName}
                        </p>
                        {/* Punto brillante titilante para chats pendientes */}
                        {isUnreplied && (
                          <span className="relative flex h-2 w-2 shrink-0" title="Pendiente de respuesta">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                          </span>
                        )}
                      </div>
                      <span className={`text-[11px] flex-shrink-0 ${isUnreplied ? 'text-emerald-400 font-bold' : 'text-muted-foreground'}`}>
                        {lastMsg ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    {isTypingThisChat ? (
                      <p className="text-xs font-semibold text-emerald-400 animate-pulse">
                        escribiendo...
                      </p>
                    ) : (
                      <p className={`text-xs truncate ${isUnreplied ? 'font-semibold text-foreground/90' : 'text-muted-foreground'}`}>
                        {lastMsg ? lastMsg.content : 'Sin mensajes'}
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-secondary font-medium">
                        {chat.channel}
                      </span>
                      {isUnreplied && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          ● Sin responder
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Columna Derecha: Hilo de Chat Completo */}
      <div className="hidden md:flex flex-1 flex-col h-full overflow-hidden bg-background">
        {/* Cabecera del Chat con indicador visual de Red Social */}
        <div className={`h-16 px-6 border-b border-border bg-card/95 backdrop-blur-md flex items-center justify-between flex-shrink-0 z-10 ${theme.borderAccent}`}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                {currentChat ? getContactDisplayName(currentChat.contact).slice(0, 2).toUpperCase() : 'AR'}
              </div>
              <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-card border border-border">
                {channel === 'WHATSAPP' && <Phone className="h-3.5 w-3.5 text-emerald-400" />}
                {channel === 'INSTAGRAM' && <Instagram className="h-3.5 w-3.5 text-pink-400" />}
                {channel === 'TIKTOK' && <Video className="h-3.5 w-3.5 text-sky-400" />}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">
                  {currentChat ? getContactDisplayName(currentChat.contact) : 'Agustin Ramirez'}
                </h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] ${theme.headerBadge}`}>
                  {theme.label}
                </span>
                {isCurrentChatUnreplied && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Pendiente de respuesta
                  </span>
                )}
              </div>
              
              {isCurrentlyTyping ? (
                <p className={`text-xs font-bold animate-pulse ${theme.accentText}`}>
                  escribiendo...
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {currentChat?.contact?.phone || currentChat?.contact?.instagramHandle || '+54 9 388 505-6441'}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Botón interactivo para probar la animación de typing */}
            <button
              onClick={toggleTestTyping}
              className="text-[11px] px-2.5 py-1 rounded-lg border border-border bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              title="Prueba la animación de escribiendo..."
            >
              {isCurrentlyTyping ? 'Detener Animación' : 'Simular "Escribiendo..."'}
            </button>

            <div
              className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                isWindowExpired
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  : 'bg-muted text-muted-foreground border-transparent'
              }`}
              title={
                isWindowExpired
                  ? `Pasaron más de ${windowLimitHours} horas desde el último mensaje del cliente. Meta restringe el envío de mensajes libres hasta que el cliente vuelva a escribir.`
                  : `Podés enviar mensajes libres dentro de la ventana oficial de ${windowLimitHours}h.`
              }
            >
              {isWindowExpired ? (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
              <span>{windowLabel}</span>
            </div>
          </div>
        </div>

        {/* Área de Mensajes con Scroll Fijo y Fondo de WhatsApp Personalizado */}
        <div
          className={`flex-1 overflow-y-auto p-4 md:p-6 space-y-3 relative ${theme.chatBg}`}
          style={theme.chatStyle}
        >
          {currentChat?.messages?.map((msg) => {
            const isOutbound = msg.direction === 'OUTBOUND';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOutbound ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] md:max-w-md p-3 rounded-2xl text-sm transition-all duration-200 ${
                    isOutbound ? theme.outboundBubble : theme.inboundBubble
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  <div
                    className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${
                      isOutbound ? 'text-white/70' : 'text-gray-400'
                    }`}
                  >
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isOutbound &&
                      (msg.deliveryStatus === 'failed' ? (
                        <span
                          className="inline-flex items-center gap-1 text-rose-300 font-semibold"
                          title={msg.errorDetails || 'Error al entregar el mensaje'}
                        >
                          <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
                          <span>No enviado</span>
                        </span>
                      ) : (
                        <CheckCheck
                          className={`h-3.5 w-3.5 ${
                            msg.deliveryStatus === 'read' ? 'text-sky-300' : 'text-white/70'
                          }`}
                        />
                      ))}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Burbuja animada "Escribiendo..." estilo WhatsApp */}
          {isCurrentlyTyping && (
            <div className="flex flex-col items-start animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className={`p-3 rounded-2xl rounded-tl-none flex items-center gap-1.5 shadow-md ${theme.inboundBubble}`}>
                <span className="text-xs text-muted-foreground mr-1">escribiendo</span>
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce [animation-delay:-0.3s]`} />
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce [animation-delay:-0.15s]`} />
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce`} />
              </div>
            </div>
          )}

          {/* Ancla para el scroll automático */}
          <div ref={messagesEndRef} />
        </div>

        {/* Banner de Aviso de Ventana Vencida o Error de Envío */}
        {sendError ? (
          <div className="px-4 py-3 bg-rose-950/60 border-t border-rose-500/40 flex items-start justify-between gap-3 flex-shrink-0 animate-in fade-in duration-200">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircle className="h-4 w-4 text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-rose-200">{sendError.title}</p>
                <p className="text-rose-200/85 leading-relaxed">{sendError.message}</p>
                <div className="flex items-center gap-3 pt-1">
                  {sendError.code === 'TOKEN_EXPIRED' && (
                    <Link
                      href="/channels"
                      className="text-[11px] font-bold underline text-amber-300 hover:text-amber-200"
                    >
                      Ir a Conectar Canales →
                    </Link>
                  )}
                  {sendError.code === 'WINDOW_EXPIRED' && sendError.channel === 'WHATSAPP' && (
                    <Link
                      href="/broadcasts"
                      className="text-[11px] font-bold underline text-emerald-300 hover:text-emerald-200"
                    >
                      Enviar Plantilla Aprobada →
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSendError(null)}
              className="p-1 text-rose-300 hover:text-white rounded-lg hover:bg-rose-500/20"
              title="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : isWindowExpired ? (
          <div className="px-4 py-2.5 bg-amber-950/40 border-t border-amber-500/30 flex items-center justify-between gap-3 flex-shrink-0">
            <div className="flex items-center gap-2 text-xs text-amber-200/90">
              <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0" />
              <span>
                <strong>Ventana de {windowLimitHours}h vencida:</strong>{' '}
                {channel === 'INSTAGRAM'
                  ? 'Meta bloquea los DMs libres cuando pasan más de 24h sin respuesta del cliente. Se reabrirá apenas te vuelva a escribir.'
                  : channel === 'WHATSAPP'
                  ? 'Pasaron más de 24h desde el último mensaje del cliente. Para retomar contacto usá una Plantilla Aprobada en Envíos Masivos.'
                  : 'Pasaron más de 48h desde el último mensaje del usuario en TikTok.'}
              </span>
            </div>
            {channel === 'WHATSAPP' && (
              <Link
                href="/broadcasts"
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 flex-shrink-0"
              >
                Usar Plantilla
              </Link>
            )}
          </div>
        ) : null}

        {/* Input Bar fijado abajo */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 md:p-4 bg-card/95 border-t border-border flex items-center gap-2 flex-shrink-0"
        >
          <button
            type="button"
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
            title="Adjuntar archivo"
          >
            <Paperclip className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted"
            title="Emojis"
          >
            <Smile className="h-5 w-5" />
          </button>

          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Responder a ${currentChat ? getContactDisplayName(currentChat.contact) : 'contacto'} por ${theme.label}...`}
            className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors text-foreground placeholder:text-muted-foreground"
          />

          <button
            type="submit"
            disabled={isSending || !inputText.trim()}
            className={`p-2.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center ${theme.sendBtn}`}
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
