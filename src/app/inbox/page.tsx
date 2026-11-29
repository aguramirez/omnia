'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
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
} from 'lucide-react';

interface DBMessage {
  id: string;
  direction: 'INBOUND' | 'OUTBOUND';
  senderType: 'CONTACT' | 'AI_BOT' | 'HUMAN_AGENT' | 'SYSTEM_CAMPAIGN';
  content: string;
  createdAt: string;
  deliveryStatus: string;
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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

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

  // 2. Conectar WebSocket y Carga Inicial Instantánea desde Caché
  useEffect(() => {
    // Carga ultra-rápida desde caché local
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
  }, [fetchConversations]);

  const currentChat = conversations.find((c) => c.id === selectedId) || conversations[0];

  // 3. Auto-scroll suave hacia el último mensaje recibido/enviado
  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    // Scroll inmediato al cambiar de chat o al cargar
    scrollToBottom('auto');
  }, [selectedId]);

  useEffect(() => {
    // Scroll suave al llegar nuevos mensajes o al activarse el typing
    scrollToBottom('smooth');
  }, [currentChat?.messages?.length, contactTyping[currentChat?.id]]);

  // 4. Enviar mensaje
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const messageText = inputText;
    const targetRecipient = currentChat?.channel === 'INSTAGRAM'
      ? ((currentChat?.contact?.customAttributes as any)?.igsid || currentChat?.contact?.instagramHandle || 'usuario_instagram')
      : (currentChat?.contact?.phone || '5493885056441');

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
        alert(`Error enviando mensaje: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Error de conexión: ${err.message}`);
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
          chatBg: 'bg-gradient-to-b from-slate-950 via-purple-950/20 to-slate-950',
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
          chatBg: "bg-[url('/whatsapp-bg.jpg')] bg-repeat bg-[length:420px] bg-slate-950/80 bg-blend-soft-light",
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
          <button
            onClick={fetchConversations}
            title="Sincronizar"
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Lista con scroll propio */}
        <div className="divide-y divide-border/60 overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
              <p>No hay conversaciones activas.</p>
              <p className="font-semibold text-foreground">
                Escribe un mensaje abajo para chatear con tu WhatsApp real.
              </p>
            </div>
          ) : (
            conversations.map((chat) => {
              const lastMsg = chat.messages?.[chat.messages.length - 1];
              const contactName = getContactDisplayName(chat.contact);
              const isSelected = selectedId === chat.id || (!selectedId && currentChat?.id === chat.id);
              const isTypingThisChat = !!contactTyping[chat.id];

              return (
                <button
                  key={chat.id}
                  onClick={() => setSelectedId(chat.id)}
                  className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                    isSelected ? 'bg-muted/80' : 'hover:bg-muted/40'
                  }`}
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
                      <p className="font-semibold text-sm truncate">{contactName}</p>
                      <span className="text-[11px] text-muted-foreground flex-shrink-0">
                        {lastMsg ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    {isTypingThisChat ? (
                      <p className="text-xs font-semibold text-emerald-400 animate-pulse">
                        escribiendo...
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground truncate">
                        {lastMsg ? lastMsg.content : 'Sin mensajes'}
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-secondary font-medium">
                        {chat.channel}
                      </span>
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
              </div>
              
              {isCurrentlyTyping ? (
                <p className={`text-xs font-bold animate-pulse ${theme.accentText}`}>
                  escribiendo...
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {currentChat?.contact?.phone || '+54 9 388 505-6441'}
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

            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-muted text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Ventana 24h Activa</span>
            </div>
          </div>
        </div>

        {/* Área de Mensajes con Scroll Fijo y Fondo de WhatsApp Personalizado */}
        <div className={`flex-1 overflow-y-auto min-h-0 p-4 md:p-6 space-y-3 relative ${theme.chatBg}`}>
          {/* Badge de cifrado / canal */}
          <div className="text-center my-2">
            <span className="text-[11px] bg-card/80 backdrop-blur-sm border border-border/60 text-muted-foreground px-3 py-1 rounded-full shadow-sm inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Canal {channel} conectado a Neon PostgreSQL
            </span>
          </div>

          {/* Renderizado de los mensajes */}
          {currentChat && currentChat.messages && currentChat.messages.length > 0 ? (
            currentChat.messages.map((msg) => {
              const isOutbound = msg.direction === 'OUTBOUND';
              const timeStr = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${isOutbound ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] md:max-w-md lg:max-w-lg p-3 rounded-2xl text-sm leading-relaxed ${
                    isOutbound ? theme.outboundBubble : theme.inboundBubble
                  }`}>
                    {msg.senderType === 'AI_BOT' && (
                      <div className="flex items-center gap-1 text-[11px] text-sky-300 font-semibold mb-1">
                        <Sparkles className="h-3 w-3" /> Asistente IA
                      </div>
                    )}

                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                    <div className={`flex items-center gap-1 text-[10px] mt-1 ${isOutbound ? 'justify-end text-white/70' : 'text-zinc-400'}`}>
                      <span>{timeStr}</span>
                      {isOutbound && <CheckCheck className="h-3.5 w-3.5 text-emerald-300" />}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center text-muted-foreground text-xs py-12">
              No hay mensajes grabados todavía en este chat. Escribe abajo para enviar el primero a tu celular.
            </div>
          )}

          {/* Burbuja Animada de "Escribiendo..." con los 3 puntos rebotando */}
          {isCurrentlyTyping && (
            <div className="flex items-end gap-2 justify-start animate-fade-in">
              <div className={`p-3.5 rounded-2xl ${theme.inboundBubble} flex items-center gap-1.5 shadow-md`}>
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce [animation-delay:-0.3s]`} />
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce [animation-delay:-0.15s]`} />
                <span className={`h-2 w-2 rounded-full ${theme.typingDot} animate-bounce`} />
              </div>
            </div>
          )}

          {/* Referencia invisible para el auto-scroll */}
          <div ref={messagesEndRef} className="h-1" />
        </div>

        {/* Barra de Entrada Pinned (Fija en la parte inferior) */}
        <div className="p-3 md:p-4 border-t border-border bg-card flex-shrink-0 z-10">
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2 max-w-5xl mx-auto"
          >
            <button
              type="button"
              className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
            >
              <Smile className="h-5 w-5" />
            </button>
            <button
              type="button"
              className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
            >
              <Paperclip className="h-5 w-5" />
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isSending ? "Enviando vía WhatsApp Cloud API..." : `Escribe un mensaje a ${getContactDisplayName(currentChat?.contact)}...`}
              disabled={isSending}
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground"
            />

            <button
              type="submit"
              disabled={isSending || !inputText.trim()}
              className={`h-10 px-5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed ${theme.sendBtn}`}
            >
              <Send className="h-4 w-4" />
              <span>{isSending ? "Enviando..." : "Enviar"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
