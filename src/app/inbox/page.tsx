'use client';

import React, { useState } from 'react';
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
} from 'lucide-react';

interface ChatItem {
  id: string;
  name: string;
  channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK';
  lastMessage: string;
  time: string;
  unread: number;
  isAiPaused: boolean;
  assignedTo?: string;
  phoneOrHandle: string;
}

const mockConversations: ChatItem[] = [
  {
    id: 'conv-1',
    name: 'Agustin Ramirez (Mi WhatsApp Real)',
    channel: 'WHATSAPP',
    lastMessage: '¡Hola Agustín! Mensaje de prueba enviado exitosamente desde Omnia y Meta WhatsApp Cloud API.',
    time: '23:47',
    unread: 1,
    isAiPaused: false,
    phoneOrHandle: '+54 9 388 505-6441',
  },
  {
    id: 'conv-2',
    name: 'martina_style',
    channel: 'INSTAGRAM',
    lastMessage: 'Te dejé un comentario en el reel del nuevo producto!',
    time: '19:15',
    unread: 0,
    isAiPaused: true,
    assignedTo: 'Agustín (Tú)',
    phoneOrHandle: '@martina_style',
  },
  {
    id: 'conv-3',
    name: 'lucas_tech22',
    channel: 'TIKTOK',
    lastMessage: 'Tienen soporte para integración con tienda online?',
    time: '18:50',
    unread: 0,
    isAiPaused: false,
    phoneOrHandle: '@lucas_tech22',
  },
];

export default function InboxPage() {
  const [conversations, setConversations] = useState<ChatItem[]>(mockConversations);
  const [selectedId, setSelectedId] = useState<string>('conv-1');
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const messageText = inputText;
    setInputText('');
    setIsSending(true);

    try {
      if (currentChat.channel === 'WHATSAPP') {
        const res = await fetch('/api/messages/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: currentChat.phoneOrHandle,
            text: messageText,
            channel: 'WHATSAPP',
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          alert(`Error enviando por WhatsApp Cloud API: ${data.error}`);
        }
      }
    } catch (err: any) {
      alert(`Error de conexión: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const currentChat = conversations.find((c) => c.id === selectedId) || conversations[0];

  const toggleAi = (id: string) => {
    setConversations((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isAiPaused: !item.isAiPaused } : item
      )
    );
  };

  const getChannelIcon = (channel: ChatItem['channel']) => {
    switch (channel) {
      case 'WHATSAPP':
        return <Phone className="h-3.5 w-3.5 text-emerald-400" />;
      case 'INSTAGRAM':
        return <Instagram className="h-3.5 w-3.5 text-pink-400" />;
      case 'TIKTOK':
        return <Video className="h-3.5 w-3.5 text-sky-400" />;
    }
  };

  return (
    <div className="flex-1 flex h-[calc(100vh-4rem)] md:h-screen overflow-hidden">
      {/* Conversations List */}
      <div className="w-full md:w-80 lg:w-96 border-r border-border bg-card flex flex-col flex-shrink-0">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Bandeja de Entrada
          </h2>
          <span className="text-xs bg-muted px-2 py-0.5 rounded-full font-semibold">
            {conversations.length} activas
          </span>
        </div>

        <div className="divide-y divide-border/60 overflow-y-auto flex-1">
          {conversations.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setSelectedId(chat.id)}
              className={`w-full p-4 text-left flex items-start gap-3 transition-colors ${
                selectedId === chat.id ? 'bg-muted/80' : 'hover:bg-muted/40'
              }`}
            >
              <div className="relative">
                <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center font-bold text-sm">
                  {chat.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="absolute -bottom-1 -right-1 p-0.5 rounded-full bg-card border border-border">
                  {getChannelIcon(chat.channel)}
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-semibold text-sm truncate">{chat.name}</p>
                  <span className="text-[11px] text-muted-foreground">{chat.time}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate">{chat.lastMessage}</p>
                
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
                  {chat.unread > 0 && (
                    <span className="ml-auto text-[10px] bg-primary text-primary-foreground font-bold px-1.5 py-0.2 rounded-full">
                      {chat.unread}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Chat Thread */}
      <div className="hidden md:flex flex-1 flex-col bg-background/50">
        {/* Chat Header */}
        <div className="h-16 px-6 border-b border-border bg-card flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center font-semibold text-sm">
              {currentChat.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm">{currentChat.name}</h3>
                {getChannelIcon(currentChat.channel)}
              </div>
              <p className="text-xs text-muted-foreground">{currentChat.phoneOrHandle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 24-hour window tag */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-muted text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Ventana 24h: 22h restantes</span>
            </div>

            {/* AI Pause Toggle Button */}
            <button
              onClick={() => toggleAi(currentChat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                currentChat.isAiPaused
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
              }`}
            >
              {currentChat.isAiPaused ? (
                <>
                  <PlayCircle className="h-3.5 w-3.5" /> Reanudar IA
                </>
              ) : (
                <>
                  <PauseCircle className="h-3.5 w-3.5" /> Pausar IA (Tomar control)
                </>
              )}
            </button>
          </div>
        </div>

        {/* Message Thread Body */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          <div className="text-center my-2">
            <span className="text-[11px] bg-muted/60 text-muted-foreground px-3 py-1 rounded-full">
              Canal {currentChat.channel} verificado — Sesión iniciada
            </span>
          </div>

          <div className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold">
              {currentChat.name.slice(0, 2)}
            </div>
            <div className="max-w-md p-3.5 rounded-2xl rounded-tl-none bg-card border border-border text-sm shadow-sm">
              <p>{currentChat.lastMessage}</p>
              <span className="text-[10px] text-muted-foreground block mt-1">19:42</span>
            </div>
          </div>

          {!currentChat.isAiPaused && (
            <div className="flex items-start gap-2.5 flex-row-reverse">
              <div className="h-8 w-8 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center">
                <Bot className="h-4 w-4" />
              </div>
              <div className="max-w-md p-3.5 rounded-2xl rounded-tr-none bg-primary text-primary-foreground text-sm shadow-sm">
                <div className="flex items-center gap-1 text-[11px] text-primary-foreground/80 font-semibold mb-1">
                  <Sparkles className="h-3 w-3" /> Asistente IA (Omnia RAG)
                </div>
                <p>
                  ¡Hola Carolina! Tenemos tres planes diseñados para tu escala: Starter, Pro y Enterprise con soporte multicanal completo. ¿Te gustaría agendar una demo o ver el tarifario?
                </p>
                <span className="text-[10px] text-primary-foreground/70 block text-right mt-1">
                  19:43 · Entregado
                </span>
              </div>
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
              placeholder={isSending ? "Enviando vía WhatsApp Cloud API..." : "Escribe una respuesta como agente o selecciona plantilla..."}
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
