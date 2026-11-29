'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { io as socketIO } from 'socket.io-client';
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
  Check,
  CheckCheck,
  RefreshCw,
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
  };
  messages: DBMessage[];
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<DBConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [loading, setLoading] = useState(true);

  // Cargar conversaciones reales desde Neon PostgreSQL
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      const data = await res.json();
      if (res.ok && data.conversations) {
        setConversations(data.conversations);
        if (!selectedId && data.conversations.length > 0) {
          setSelectedId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    fetchConversations();

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000';
    const socket = socketIO(wsUrl, { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('new_message', (data: { conversationId: string; message: DBMessage }) => {
      setConversations((prev) => {
        const found = prev.find((c) => c.id === data.conversationId);
        if (!found) {
          fetchConversations();
          return prev;
        }

        return prev.map((c) => {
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
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchConversations]);

  const currentChat = conversations.find((c) => c.id === selectedId) || conversations[0];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const messageText = inputText;
    const recipientPhone = currentChat?.contact?.phone || '5493885056441';

    setInputText('');
    setIsSending(true);

    try {
      const res = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipientPhone,
          text: messageText,
          channel: currentChat?.channel || 'WHATSAPP',
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(`Error enviando por WhatsApp Cloud API: ${data.error}`);
      } else {
        await fetchConversations();
      }
    } catch (err: any) {
      alert(`Error de conexión: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'WHATSAPP':
        return <Phone className="h-3.5 w-3.5 text-emerald-400" />;
      case 'INSTAGRAM':
        return <Instagram className="h-3.5 w-3.5 text-pink-400" />;
      case 'TIKTOK':
        return <Video className="h-3.5 w-3.5 text-sky-400" />;
      default:
        return <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />;
    }
  };

  const getContactDisplayName = (contact?: DBConversation['contact']) => {
    if (!contact) return 'Contacto Desconocido';
    const name = `${contact.firstName || ''} ${contact.lastName || ''}`.trim();
    return name || contact.phone || contact.instagramHandle || 'Contacto';
  };

  return (
    <div className="flex-1 flex h-[calc(100vh-4rem)] md:h-screen overflow-hidden">
      {/* Conversations List */}
      <div className="w-full md:w-80 lg:w-96 border-r border-border bg-card flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Bandeja en Vivo
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`h-2 w-2 rounded-full ${socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
              <span className="text-[11px] text-muted-foreground">
                {socketConnected ? 'WebSocket en vivo (0ms)' : 'Conectando...'}
              </span>
            </div>
          </div>
          <button
            onClick={fetchConversations}
            className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
          >
            <RefreshCw className="h-3 w-3" />
            <span>{conversations.length}</span>
          </button>
        </div>

        <div className="divide-y divide-border/60 overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground space-y-2">
              <p>No hay conversaciones aún en Neon.</p>
              <p className="font-semibold text-foreground">
                Escribe un mensaje en el campo inferior para iniciar el chat con tu WhatsApp real (+54 9 388 505-6441).
              </p>
            </div>
          ) : (
            conversations.map((chat) => {
              const lastMsg = chat.messages?.[chat.messages.length - 1];
              const contactName = getContactDisplayName(chat.contact);

              return (
                <button
                  key={chat.id}
                  onClick={() => setSelectedId(chat.id)}
                  className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                    (selectedId === chat.id || (!selectedId && currentChat?.id === chat.id))
                      ? 'bg-muted/80'
                      : 'hover:bg-muted/40'
                  }`}
                >
                  <div className="relative">
                    <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                      {contactName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-card border border-border">
                      {getChannelIcon(chat.channel)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-sm truncate">{contactName}</p>
                      <span className="text-[11px] text-muted-foreground">
                        {lastMsg ? new Date(lastMsg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {lastMsg ? lastMsg.content : 'Sin mensajes'}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                      {chat.isAiPaused ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-medium border border-amber-500/20">
                          <User className="h-2.5 w-2.5" /> Asesor
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 font-medium border border-sky-500/20">
                          <Bot className="h-2.5 w-2.5" /> IA Activa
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

      {/* Main Chat Thread */}
      <div className="hidden md:flex flex-1 flex-col bg-background/50">
        {/* Chat Header */}
        <div className="h-16 px-6 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center font-semibold text-sm">
              {currentChat ? getContactDisplayName(currentChat.contact).slice(0, 2).toUpperCase() : 'AR'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">
                  {currentChat ? getContactDisplayName(currentChat.contact) : 'Agustin Ramirez (+54 9 388 505-6441)'}
                </h3>
                {getChannelIcon(currentChat?.channel || 'WHATSAPP')}
              </div>
              <p className="text-xs text-muted-foreground">
                {currentChat?.contact?.phone || '+54 9 388 505-6441'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-muted text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Ventana Meta 24h Activa</span>
            </div>
          </div>
        </div>

        {/* Message Thread Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          <div className="text-center my-2">
            <span className="text-[11px] bg-muted/60 text-muted-foreground px-3 py-1 rounded-full">
              Canal WhatsApp Cloud API sincronizado con Neon PostgreSQL
            </span>
          </div>

          {currentChat && currentChat.messages && currentChat.messages.length > 0 ? (
            currentChat.messages.map((msg) => {
              const isOutbound = msg.direction === 'OUTBOUND';
              const timeStr = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isOutbound ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    isOutbound ? 'bg-primary/20 text-primary' : 'bg-secondary'
                  }`}>
                    {isOutbound ? (msg.senderType === 'AI_BOT' ? <Bot className="h-4 w-4 text-sky-400" /> : 'TÚ') : 'AR'}
                  </div>

                  <div className={`max-w-md p-3.5 rounded-2xl text-sm shadow-sm ${
                    isOutbound
                      ? 'bg-primary text-primary-foreground rounded-tr-none'
                      : 'bg-card border border-border text-foreground rounded-tl-none'
                  }`}>
                    {msg.senderType === 'AI_BOT' && (
                      <div className="flex items-center gap-1 text-[11px] text-primary-foreground/80 font-semibold mb-1">
                        <Sparkles className="h-3 w-3" /> Asistente IA
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    <div className={`flex items-center gap-1 text-[10px] mt-1 ${isOutbound ? 'justify-end text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      <span>{timeStr}</span>
                      {isOutbound && <CheckCheck className="h-3 w-3" />}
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
        </div>

        {/* Input Composer */}
        <div className="p-4 border-t border-border bg-card">
          <form
            onSubmit={handleSendMessage}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              className="p-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-muted"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isSending ? "Enviando vía WhatsApp Cloud API..." : "Escribe un mensaje real a tu WhatsApp (+54 9 388 505-6441)..."}
              disabled={isSending}
              className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <button
              type="submit"
              disabled={isSending}
              className="h-10 px-4 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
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
