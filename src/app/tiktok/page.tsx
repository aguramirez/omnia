'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Video,
  Zap,
  Sparkles,
  CheckCircle2,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  ExternalLink,
  Plug,
  Plus,
  Trash2,
  ShieldCheck,
  RefreshCw,
  HelpCircle,
  Send,
} from 'lucide-react';

interface TikTokVideoItem {
  id: string;
  title: string;
  caption: string;
  thumbnailUrl?: string;
  shareUrl: string;
  createTime: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount: number;
  activeCampaign?: {
    id: string;
    keywords: string[];
    publicReplies: string[];
    privateDmText: string;
    isActive: boolean;
  };
}

export default function TikTokPage() {
  const [connected, setConnected] = useState(false);
  const [username, setUsername] = useState<string | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(true);
  const [videos, setVideos] = useState<TikTokVideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'videos' | 'welcome' | 'guide'>('videos');

  // Modal de campaña en video
  const [selectedVideo, setSelectedVideo] = useState<TikTokVideoItem | null>(null);
  const [keywords, setKeywords] = useState<string[]>(['info', 'omnia']);
  const [newKeyword, setNewKeyword] = useState('');
  const [publicReplies, setPublicReplies] = useState<string[]>([
    '¡Genial! Escribime por mensaje directo y te paso el enlace al instante 🚀',
    '¡Gracias por comentar! Mandame un DM con la palabra INFO y te lo envío 📩',
  ]);
  const [newReply, setNewReply] = useState('');
  const [privateDmText, setPrivateDmText] = useState(
    '¡Hola! 👋 Gracias por comentar mi video en TikTok. Acá tenés el recurso que me pediste: https://agustindev.com'
  );
  const [isCampaignActive, setIsCampaignActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Welcome DM state
  const [welcomeEnabled, setWelcomeEnabled] = useState(false);
  const [welcomeText, setWelcomeText] = useState(
    '¡Hola! 👋 Bienvenido a nuestro TikTok oficial. Contanos en qué te podemos ayudar hoy:'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchVideos = useCallback(async () => {
    try {
      const res = await fetch('/api/tiktok/videos');
      const data = await res.json();
      if (!data.error) {
        setConnected(!!data.connected);
        setUsername(data.username || null);
        setBusinessId(data.businessId || null);
        setIsPreviewMode(!!data.isPreviewMode);
        setVideos(data.videos || []);
        if (data.welcomeCampaign) {
          setWelcomeEnabled(!!data.welcomeCampaign.isActive);
          if (data.welcomeCampaign.welcomeText) {
            setWelcomeText(data.welcomeCampaign.welcomeText);
          }
        }
      }
    } catch (err) {
      console.error('Error cargando TikTok:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const openVideoConfig = (video: TikTokVideoItem) => {
    setSelectedVideo(video);
    if (video.activeCampaign) {
      setKeywords(video.activeCampaign.keywords || ['info']);
      setPublicReplies(video.activeCampaign.publicReplies || []);
      setPrivateDmText(video.activeCampaign.privateDmText || '');
      setIsCampaignActive(video.activeCampaign.isActive);
    } else {
      setKeywords(['info', 'link']);
      setPublicReplies([
        '¡Listo! Mandame un DM para recibir el enlace automático 🚀',
        '¡Gracias por tu comentario! Revisá el link de mi perfil o escribime al privado 📩',
      ]);
      setPrivateDmText(
        '¡Hola! 👋 Gracias por tu interés en el video. Te dejo toda la información aquí: https://agustindev.com'
      );
      setIsCampaignActive(true);
    }
  };

  const handleSaveVideoCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVideo) return;
    setSaving(true);

    try {
      const res = await fetch('/api/tiktok/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'VIDEO_COMMENT',
          videoId: selectedVideo.id,
          videoTitle: selectedVideo.title,
          keywords,
          publicReplies,
          privateDmText,
          isActive: isCampaignActive,
        }),
      });

      if (res.ok) {
        setSelectedVideo(null);
        setFeedback('¡Automatización de video de TikTok guardada en Neon DB!');
        await fetchVideos();
        setTimeout(() => setFeedback(null), 4000);
      }
    } catch (err) {
      console.error('Error guardando campaña TikTok:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWelcome = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/tiktok/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WELCOME',
          privateDmText: welcomeText,
          isActive: welcomeEnabled,
        }),
      });
      if (res.ok) {
        setFeedback('¡Mensaje de bienvenida de TikTok guardado correctamente!');
        setTimeout(() => setFeedback(null), 4000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Banner Perfil TikTok */}
      <div className="rounded-3xl bg-gradient-to-r from-[#09090b] via-[#09090b] to-cyan-950/30 border border-cyan-500/30 p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 right-0 w-96 h-96 bg-gradient-to-br from-[#25f4ee]/10 via-[#fe2c55]/10 to-transparent blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 md:h-20 md:w-20 rounded-full p-1 bg-gradient-to-tr from-[#25f4ee] via-black to-[#fe2c55] shadow-lg">
              <div className="h-full w-full rounded-full bg-black flex items-center justify-center">
                <Video className="h-8 w-8 text-[#25f4ee]" />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black tracking-tight text-white">
                  {username ? `@${username}` : 'TikTok Business Messaging'}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    connected
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {connected ? 'CONECTADO OFICIAL' : 'MODO PREVIEW — CONECTAR CUENTA'}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Automatiza respuestas a comentarios en videos y gestiona mensajes directos desde tu Bandeja Unificada.
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 text-cyan-300 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" /> Webhook: /webhooks/tiktok
                </span>
                {businessId && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-[11px]">ID: {businessId}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/channels"
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white flex items-center gap-2 shadow-md transition-all"
            >
              <Plug className="h-4 w-4" />
              <span>{connected ? 'Gestionar Conexión' : 'Conectar TikTok en 1 Clic'}</span>
            </Link>
            <button
              onClick={fetchVideos}
              className="p-2.5 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-foreground"
              title="Refrescar videos"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-t border-border/60 mt-6 pt-4 overflow-x-auto">
          <button
            onClick={() => setActiveTab('videos')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'videos'
                ? 'bg-[#fe2c55] text-white shadow-md'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Zap className="h-4 w-4" />
            Videos & Comentarios ({videos.length})
          </button>
          <button
            onClick={() => setActiveTab('welcome')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'welcome'
                ? 'bg-[#fe2c55] text-white shadow-md'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Send className="h-4 w-4" />
            DM de Bienvenida
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'guide'
                ? 'bg-[#fe2c55] text-white shadow-md'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            Guía TikTok API
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* TAB 1: VIDEOS */}
      {activeTab === 'videos' && (
        <div className="space-y-4">
          {isPreviewMode && (
            <div className="p-4 rounded-2xl border border-cyan-500/30 bg-cyan-950/15 text-xs text-cyan-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>
                <strong>Vista Previa Interactiva:</strong> Conecta tu cuenta de TikTok Business desde el Centro de Canales para sincronizar tus videos reales y activar los webhooks en vivo.
              </span>
              <Link
                href="/channels"
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-bold hover:bg-cyan-500/30 flex-shrink-0 text-center"
              >
                Conectar ahora →
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((video) => {
              const hasCampaign = !!video.activeCampaign?.isActive;
              return (
                <div
                  key={video.id}
                  className="rounded-2xl bg-card border border-border hover:border-cyan-400/50 transition-all overflow-hidden flex flex-col shadow-lg"
                >
                  <div className="relative h-56 bg-gradient-to-br from-zinc-900 via-black to-cyan-950/40 p-4 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-black/70 text-cyan-300 border border-cyan-400/30">
                        TIKTOK VIDEO
                      </span>
                      {hasCampaign ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> ACTIVO
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/60 text-muted-foreground border border-white/10">
                          Sin Automatizar
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-bold text-sm text-white line-clamp-2">{video.title}</h3>
                      <div className="flex items-center justify-between text-xs text-white/90 font-semibold">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5 text-cyan-300" />
                            {video.viewCount.toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5 text-[#fe2c55]" />
                            {video.likeCount.toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="h-3.5 w-3.5 text-sky-400" />
                            {video.commentCount}
                          </span>
                          <span className="flex items-center gap-1">
                            <Share2 className="h-3.5 w-3.5 text-zinc-400" />
                            {video.shareCount}
                          </span>
                        </div>
                        <a
                          href={video.shareUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 rounded-full bg-white/10 hover:bg-white/20"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{video.caption}</p>

                      {hasCampaign && video.activeCampaign && (
                        <div className="mt-3 p-2.5 rounded-xl bg-cyan-950/20 border border-cyan-500/20 space-y-1.5">
                          <span className="text-[11px] font-semibold text-cyan-300 flex items-center gap-1">
                            <Sparkles className="h-3 w-3" /> Palabras Clave Activas:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {video.activeCampaign.keywords.map((kw, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-mono font-bold"
                              >
                                &quot;{kw.toUpperCase()}&quot;
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => openVideoConfig(video)}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                        hasCampaign
                          ? 'bg-secondary hover:bg-secondary/80 text-foreground border border-border'
                          : 'bg-[#fe2c55] hover:bg-[#e0264b] text-white shadow-md'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>{hasCampaign ? 'Editar Automatización' : 'Automatizar Comentarios'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: DM DE BIENVENIDA */}
      {activeTab === 'welcome' && (
        <form onSubmit={handleSaveWelcome} className="rounded-3xl bg-card border border-border p-6 space-y-5 max-w-3xl">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h3 className="font-bold text-base">Mensaje de Bienvenida en TikTok Business</h3>
              <p className="text-xs text-muted-foreground">
                Se envía automáticamente cuando un usuario inicia una conversación por DM con tu cuenta Business.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={welcomeEnabled}
                onChange={(e) => setWelcomeEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-secondary rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#fe2c55]" />
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold">Mensaje Privado de Bienvenida:</label>
            <textarea
              rows={4}
              value={welcomeText}
              onChange={(e) => setWelcomeText(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar Bienvenida de TikTok'}
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: GUÍA */}
      {activeTab === 'guide' && (
        <div className="rounded-3xl bg-card border border-border p-6 space-y-4 max-w-4xl">
          <h3 className="font-bold text-base flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-400" />
            Requisitos Oficiales de TikTok Business Messaging API
          </h3>
          <ul className="text-xs text-muted-foreground space-y-2.5 list-disc list-inside leading-relaxed">
            <li>
              <strong className="text-foreground">Cuenta TikTok Business:</strong> El usuario debe cambiar su perfil a Cuenta de Empresa (gratis desde Ajustes de TikTok).
            </li>
            <li>
              <strong className="text-foreground">Ventana de 48 horas:</strong> TikTok permite responder DMs ilimitadamente durante 48 horas desde el último mensaje del usuario sin cobrar costo por mensaje.
            </li>
            <li>
              <strong className="text-foreground">Comentarios en Videos:</strong> Omnia puede responder públicamente con rotación de respuestas en cuanto detecta una palabra clave, invitando al usuario a enviar DM para abrir la ventana de mensajería.
            </li>
            <li>
              <strong className="text-foreground">Variables de Entorno para 1-Clic OAuth:</strong> Define{' '}
              <code className="text-cyan-300 font-mono">TIKTOK_CLIENT_KEY</code>,{' '}
              <code className="text-cyan-300 font-mono">TIKTOK_CLIENT_SECRET</code> y{' '}
              <code className="text-cyan-300 font-mono">TIKTOK_REDIRECT_URI</code> en tu <code className="font-mono">.env</code>.
            </li>
          </ul>
        </div>
      )}

      {/* MODAL CONFIGURAR VIDEO */}
      {selectedVideo && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Automatizar Video de TikTok</h3>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{selectedVideo.title}</p>
              </div>
              <button onClick={() => setSelectedVideo(null)} className="text-muted-foreground hover:text-foreground">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVideoCampaign} className="p-5 overflow-y-auto space-y-4 flex-1">
              <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border">
                <span className="text-xs font-semibold">Estado de la automatización</span>
                <input
                  type="checkbox"
                  checked={isCampaignActive}
                  onChange={(e) => setIsCampaignActive(e.target.checked)}
                  className="h-4 w-4 accent-[#fe2c55]"
                />
              </div>

              {/* Palabras clave */}
              <div className="space-y-2">
                <label className="text-xs font-semibold">Palabras Clave Disparadoras</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="Ej: info, precio, guia"
                    className="flex-1 bg-background border border-border rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newKeyword.trim()) {
                        setKeywords([...keywords, newKeyword.trim().toLowerCase()]);
                        setNewKeyword('');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-secondary text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Agregar
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-xs flex items-center gap-1.5"
                    >
                      {kw}
                      <button
                        type="button"
                        onClick={() => setKeywords(keywords.filter((_, i) => i !== idx))}
                        className="hover:text-white"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Respuestas públicas */}
              <div className="space-y-2">
                <label className="text-xs font-semibold">Respuestas Públicas al Comentario (Rotación Anti-Spam)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newReply}
                    onChange={(e) => setNewReply(e.target.value)}
                    placeholder="Añadir variante de respuesta..."
                    className="flex-1 bg-background border border-border rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newReply.trim()) {
                        setPublicReplies([...publicReplies, newReply.trim()]);
                        setNewReply('');
                      }
                    }}
                    className="px-3 py-1.5 rounded-xl bg-secondary text-xs font-bold"
                  >
                    +
                  </button>
                </div>
                <div className="space-y-1.5">
                  {publicReplies.map((r, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-secondary/40 border border-border text-xs flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{r}</span>
                      <button
                        type="button"
                        onClick={() => setPublicReplies(publicReplies.filter((_, i) => i !== idx))}
                        className="text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedVideo(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white disabled:opacity-50"
                >
                  {saving ? 'Guardando...' : 'Guardar Automatización'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
