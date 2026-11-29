'use client';

import React, { useState, useEffect } from 'react';
import {
  Instagram,
  Zap,
  CheckCircle2,
  Sparkles,
  MessageCircle,
  Eye,
  Heart,
  Settings,
  Plus,
  Trash2,
  ExternalLink,
  Bot,
  Layers,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';

interface ActiveCampaign {
  id: string;
  keywords: string[];
  publicReplies: string[];
  privateDmText: string;
  autoLike: boolean;
  isActive: boolean;
}

interface ReelItem {
  id: string;
  caption: string;
  mediaType: string;
  mediaProductType: string;
  thumbnailUrl?: string;
  permalink: string;
  timestamp: string;
  likeCount: number;
  commentsCount: number;
  activeCampaign?: ActiveCampaign;
}

export default function InstagramPage() {
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reels' | 'stories' | 'guide'>('reels');
  const [selectedReel, setSelectedReel] = useState<ReelItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states for the selected Reel campaign
  const [keywords, setKeywords] = useState<string[]>(['info', 'link']);
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const [publicReplies, setPublicReplies] = useState<string[]>([
    '¡Te envié los detalles por mensaje directo! 📩',
    '¡Listo genio! Revisá tu bandeja de DMs 🚀',
  ]);
  const [newReplyInput, setNewReplyInput] = useState('');
  const [privateDmText, setPrivateDmText] = useState(
    '¡Hola! 👋 Gracias por tu comentario. Acá tenés el enlace que me pediste:\n\n🔗 https://agustindev.com/recursos'
  );
  const [autoLike, setAutoLike] = useState(true);
  const [isCampaignActive, setIsCampaignActive] = useState(true);

  // Story automation states
  const [storyReplyEnabled, setStoryReplyEnabled] = useState(true);
  const [storyMentionEnabled, setStoryMentionEnabled] = useState(true);
  const [storyMentionDm, setStoryMentionDm] = useState(
    '¡Muchas gracias por mencionarme en tu historia! 🔥 Te dejo por acá un regalo especial: https://agustindev.com'
  );

  const fetchReels = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/instagram/reels');
      const data = await res.json();
      if (data.reels) {
        setReels(data.reels);
      }
    } catch (err) {
      console.error('Error fetching reels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReels();
  }, []);

  const openReelConfig = (reel: ReelItem) => {
    setSelectedReel(reel);
    if (reel.activeCampaign) {
      setKeywords(reel.activeCampaign.keywords || ['info']);
      setPublicReplies(
        reel.activeCampaign.publicReplies?.length
          ? reel.activeCampaign.publicReplies
          : ['¡Te envié toda la información por mensaje privado! 📩']
      );
      setPrivateDmText(
        reel.activeCampaign.privateDmText ||
          '¡Hola! 👋 Acá tenés el enlace exclusivo que me pediste:\n\n🔗 https://agustindev.com'
      );
      setAutoLike(reel.activeCampaign.autoLike ?? true);
      setIsCampaignActive(reel.activeCampaign.isActive ?? true);
    } else {
      setKeywords(['info', 'link', 'quiero']);
      setPublicReplies([
        '¡Te envié los detalles por mensaje directo! 📩',
        '¡Listo genio! Mirá tus DMs 🚀',
      ]);
      setPrivateDmText(
        `¡Hola crack! 👋 Gracias por tu comentario en mi Reel. Acá te dejo el enlace directo:\n\n🔗 https://agustindev.com\n\nCualquier duda consultame por acá.`
      );
      setAutoLike(true);
      setIsCampaignActive(true);
    }
    setIsModalOpen(true);
  };

  const handleAddKeyword = () => {
    if (newKeywordInput.trim() && !keywords.includes(newKeywordInput.trim().toLowerCase())) {
      setKeywords([...keywords, newKeywordInput.trim().toLowerCase()]);
      setNewKeywordInput('');
    }
  };

  const handleRemoveKeyword = (kwToRemove: string) => {
    setKeywords(keywords.filter((kw) => kw !== kwToRemove));
  };

  const handleAddReplyVariant = () => {
    if (newReplyInput.trim()) {
      setPublicReplies([...publicReplies, newReplyInput.trim()]);
      setNewReplyInput('');
    }
  };

  const handleRemoveReplyVariant = (idx: number) => {
    setPublicReplies(publicReplies.filter((_, i) => i !== idx));
  };

  const handleSaveCampaign = async () => {
    if (!selectedReel) return;
    try {
      setSaving(true);
      const res = await fetch('/api/instagram/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reelId: selectedReel.id,
          title: `Campaña Reel: ${selectedReel.caption.slice(0, 30)}...`,
          triggerType: 'REEL_COMMENT',
          keywords,
          publicReplies,
          privateDmText,
          autoLike,
          isActive: isCampaignActive,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        await fetchReels();
      }
    } catch (err) {
      console.error('Error saving campaign:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 p-4 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
      {/* Top Header / Account Profile Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-card via-card to-pink-950/20 border border-border p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-transparent blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="h-16 w-16 md:h-20 md:w-20 rounded-full p-1 bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 shadow-lg">
                <div className="h-full w-full rounded-full bg-background flex items-center justify-center overflow-hidden">
                  <Instagram className="h-8 w-8 text-pink-500" />
                </div>
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 h-5 w-5 rounded-full border-2 border-background flex items-center justify-center">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-white">@agustindev</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-400 border border-pink-500/30">
                  CREATOR OFICIAL
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">
                Agustín Ramírez • Meta Graph API v21.0 Conectado
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" /> Webhooks Activos
                </span>
                <span>•</span>
                <span>Ngrok: ejerciser-negligent-handgrip.ngrok-free.dev</span>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
            <div className="bg-card/70 border border-border/80 px-4 py-2.5 rounded-xl text-center">
              <p className="text-xs text-muted-foreground">Reels Sincronizados</p>
              <p className="text-lg font-bold text-foreground">{reels.length}</p>
            </div>
            <div className="bg-card/70 border border-border/80 px-4 py-2.5 rounded-xl text-center">
              <p className="text-xs text-muted-foreground">Campañas OpenReply</p>
              <p className="text-lg font-bold text-pink-400">
                {reels.filter((r) => r.activeCampaign?.isActive).length} Activas
              </p>
            </div>
            <div className="bg-card/70 border border-border/80 px-4 py-2.5 rounded-xl text-center col-span-2 sm:col-span-1">
              <p className="text-xs text-muted-foreground">DMs Enviados Hoy</p>
              <p className="text-lg font-bold text-purple-400">313</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-t border-border/60 mt-6 pt-4">
          <button
            onClick={() => setActiveTab('reels')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'reels'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Zap className="h-4 w-4" />
            Reels & Publicaciones
          </button>
          <button
            onClick={() => setActiveTab('stories')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'stories'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Automatización de Historias
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              activeTab === 'guide'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Layers className="h-4 w-4" />
            Pasos Conexión Meta API
          </button>
        </div>
      </div>

      {/* TAB 1: REELS & OPENREPLY AUTOMATIONS */}
      {activeTab === 'reels' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                <Instagram className="h-5 w-5 text-pink-500" />
                Catálogo de Reels & Campañas de Comentarios
              </h2>
              <p className="text-sm text-muted-foreground">
                Configurá palabras clave por cada Reel para responder comentarios y enviar DMs automáticos (estilo ManyChat).
              </p>
            </div>
            <button
              onClick={fetchReels}
              className="p-2 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border"
              title="Refrescar Reels"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 rounded-2xl bg-card border border-border animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {reels.map((reel) => {
                const hasCampaign = !!reel.activeCampaign && reel.activeCampaign.isActive;
                return (
                  <div
                    key={reel.id}
                    className="group rounded-2xl bg-card border border-border hover:border-pink-500/50 transition-all duration-300 overflow-hidden flex flex-col shadow-lg hover:shadow-pink-500/10"
                  >
                    {/* Thumbnail & Video Preview */}
                    <div className="relative aspect-[9/16] max-h-64 w-full bg-slate-900 overflow-hidden">
                      {reel.thumbnailUrl ? (
                        <img
                          src={reel.thumbnailUrl}
                          alt="Reel preview"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-800">
                          <Instagram className="h-12 w-12 text-muted-foreground/30" />
                        </div>
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/10 flex items-center gap-1">
                          <Zap className="h-3 w-3 text-pink-400" /> REEL
                        </span>

                        {hasCampaign ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/90 text-white shadow-md flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> ACTIVO
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-black/60 text-muted-foreground border border-white/10">
                            Sin Automatizar
                          </span>
                        )}
                      </div>

                      {/* Metrics overlay */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-semibold">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                            {reel.likeCount}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="h-3.5 w-3.5 text-sky-400" />
                            {reel.commentsCount}
                          </span>
                        </div>
                        <a
                          href={reel.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-pink-400 p-1 bg-black/40 rounded-full"
                          title="Ver en Instagram"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Content & Trigger Summary */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {reel.caption}
                        </p>

                        {/* Active trigger badges */}
                        {hasCampaign && reel.activeCampaign && (
                          <div className="mt-3 p-2.5 rounded-xl bg-pink-950/20 border border-pink-500/20 space-y-1.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-pink-300 font-semibold flex items-center gap-1">
                                <Sparkles className="h-3 w-3" /> Palabras Clave:
                              </span>
                              <span className="text-[10px] text-muted-foreground">OpenReply DM</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {reel.activeCampaign.keywords.map((kw, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-md bg-pink-500/20 text-pink-300 text-[10px] font-mono font-bold"
                                >
                                  "{kw.toUpperCase()}"
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <button
                        onClick={() => openReelConfig(reel)}
                        className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                          hasCampaign
                            ? 'bg-secondary hover:bg-secondary/80 text-foreground border border-border'
                            : 'bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-md shadow-pink-600/20'
                        }`}
                      >
                        <Zap className="h-3.5 w-3.5 text-pink-400" />
                        {hasCampaign ? 'Editar Automatización' : 'Configurar OpenReply'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: STORIES AUTOMATION */}
      {activeTab === 'stories' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Story Reply Trigger */}
            <div className="rounded-2xl bg-card border border-border p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">Respuestas a Historias</h3>
                    <p className="text-xs text-muted-foreground">
                      Cuando un usuario responde a cualquiera de tus Stories
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={storyReplyEnabled}
                  onChange={(e) => setStoryReplyEnabled(e.target.checked)}
                  className="h-5 w-5 rounded border-border accent-pink-600 cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-2">
                <label className="text-xs font-semibold text-foreground">Mensaje DM de Respuesta:</label>
                <textarea
                  rows={3}
                  defaultValue="¡Muchas gracias por ver mi historia! 👋 ¿En qué proyecto o idea estás trabajando actualmente?"
                  className="w-full text-xs bg-background border border-border rounded-lg p-3 text-foreground focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
                <span>Estado: {storyReplyEnabled ? '🟢 Activo en Meta' : '⚪ Pausado'}</span>
                <button className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
                  Guardar Regla
                </button>
              </div>
            </div>

            {/* Story Mention Trigger */}
            <div className="rounded-2xl bg-card border border-border p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">Menciones en Historias</h3>
                    <p className="text-xs text-muted-foreground">
                      Cuando alguien te etiqueta (@agustindev) en su Story
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={storyMentionEnabled}
                  onChange={(e) => setStoryMentionEnabled(e.target.checked)}
                  className="h-5 w-5 rounded border-border accent-pink-600 cursor-pointer"
                />
              </div>

              <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-2">
                <label className="text-xs font-semibold text-foreground">
                  DM Instantáneo de Agradecimiento:
                </label>
                <textarea
                  rows={3}
                  value={storyMentionDm}
                  onChange={(e) => setStoryMentionDm(e.target.value)}
                  className="w-full text-xs bg-background border border-border rounded-lg p-3 text-foreground focus:outline-none focus:border-pink-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
                <span>Estado: {storyMentionEnabled ? '🟢 Activo en Meta' : '⚪ Pausado'}</span>
                <button className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
                  Guardar Regla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: STEP-BY-STEP OFFICIAL META CONNECTION GUIDE */}
      {activeTab === 'guide' && (
        <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              Guía Oficial de Conexión: Instagram Graph API (@agustindev)
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Para que Meta envíe los webhooks de comentarios y DMs a Omnia, seguí estos 4 pasos oficiales:
            </p>
          </div>

          <div className="space-y-6">
            {/* Paso 1 */}
            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-pink-500/20 text-pink-400 font-bold flex items-center justify-center shrink-0 border border-pink-500/30">
                1
              </div>
              <div className="space-y-2 flex-1">
                <h4 className="font-bold text-foreground">Cuenta Profesional & Fan Page de Facebook</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Tu cuenta <strong className="text-foreground">@agustindev</strong> debe ser de tipo{' '}
                  <strong>Creador</strong> o <strong>Empresa</strong> (no cuenta personal). Además, debés
                  vincularla a una Fan Page de Facebook (por ejemplo: "Agustín Ramírez Dev") desde la
                  aplicación de Instagram en tu teléfono: <em>Configuración &gt; Cuenta &gt; Cuentas vinculadas &gt; Facebook</em>.
                </p>
              </div>
            </div>

            {/* Paso 2 */}
            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-purple-500/20 text-purple-400 font-bold flex items-center justify-center shrink-0 border border-purple-500/30">
                2
              </div>
              <div className="space-y-2 flex-1">
                <h4 className="font-bold text-foreground">Habilitar "Permitir acceso a mensajes" en Instagram</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  En la app móvil de Instagram con la cuenta @agustindev:
                  <br />
                  Andá a <strong>Configuración y privacidad</strong> &gt; <strong>Mensajes y respuestas a historias</strong> &gt; <strong>Herramientas para mensajes</strong> &gt; Activar <strong>"Permitir acceso a los mensajes"</strong>.
                  <br />
                  <em>(Sin este interruptor activado, Meta bloquea la lectura de DMs por API).</em>
                </p>
              </div>
            </div>

            {/* Paso 3 */}
            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center shrink-0 border border-sky-500/30">
                3
              </div>
              <div className="space-y-2 flex-1">
                <h4 className="font-bold text-foreground">Configurar Webhook en Meta for Developers</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  En tu aplicación de Meta Developers donde ya tenés configurado WhatsApp:
                </p>
                <div className="p-3 bg-secondary/60 rounded-xl space-y-2 text-xs font-mono">
                  <p>
                    <span className="text-muted-foreground">Callback URL:</span>{' '}
                    <span className="text-emerald-400 font-bold">
                      https://exerciser-negligent-handgrip.ngrok-free.dev/webhooks/instagram
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Verify Token:</span>{' '}
                    <span className="text-sky-400 font-bold">omnia_secreto_local_2026</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Campos a suscribir:</span>{' '}
                    <span className="text-pink-400 font-bold">messages, messaging_postbacks, comments</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Paso 4 */}
            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center shrink-0 border border-emerald-500/30">
                4
              </div>
              <div className="space-y-2 flex-1">
                <h4 className="font-bold text-foreground">Permisos de la Aplicación en Meta</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Asegurate de que tu Token de acceso de usuario o página tenga los siguientes permisos:
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'instagram_basic',
                    'instagram_manage_messages',
                    'instagram_manage_comments',
                    'pages_show_list',
                    'pages_read_engagement',
                  ].map((perm) => (
                    <span
                      key={perm}
                      className="px-2.5 py-1 rounded-md bg-secondary text-foreground text-xs font-mono font-semibold border border-border"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURACIÓN OPENREPLY TIPO MANYCHAT */}
      {isModalOpen && selectedReel && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex items-center justify-between sticky top-0 bg-card z-10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
                  <Zap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-foreground">
                    Campaña OpenReply (ManyChat Style)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Automatización por comentario en Reel específico
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold p-2"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Reel Preview Bar */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-secondary/50 border border-border">
                {selectedReel.thumbnailUrl && (
                  <img
                    src={selectedReel.thumbnailUrl}
                    alt="Reel"
                    className="h-14 w-10 object-cover rounded-lg"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {selectedReel.caption}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {selectedReel.likeCount} Me gusta • {selectedReel.commentsCount} Comentarios
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-muted-foreground font-medium">Activar:</label>
                  <input
                    type="checkbox"
                    checked={isCampaignActive}
                    onChange={(e) => setIsCampaignActive(e.target.checked)}
                    className="h-5 w-5 rounded border-border accent-pink-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* 1. Palabras Clave Disparadoras */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-pink-400" />
                  1. Palabras Clave Disparadoras (Keywords)
                </label>
                <p className="text-xs text-muted-foreground">
                  Se activa cuando el comentario del usuario incluye alguna de estas palabras:
                </p>

                <div className="flex flex-wrap gap-2 p-3 bg-secondary/40 border border-border rounded-xl min-h-[48px]">
                  {keywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2.5 py-1 rounded-lg bg-pink-500/20 text-pink-300 text-xs font-mono font-bold flex items-center gap-1 border border-pink-500/30"
                    >
                      {kw.toUpperCase()}
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(kw)}
                        className="hover:text-white"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                    <input
                      type="text"
                      placeholder="Escribir palabra y presionar Enter..."
                      value={newKeywordInput}
                      onChange={(e) => setNewKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddKeyword();
                        }
                      }}
                      className="bg-transparent text-xs text-foreground focus:outline-none w-full"
                    />
                    <button
                      type="button"
                      onClick={handleAddKeyword}
                      className="px-2 py-1 rounded bg-secondary text-xs hover:bg-muted font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Auto-Like al comentario */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-secondary/30 border border-border">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                  <span className="text-xs font-semibold text-foreground">
                    Dar "Me Gusta" al comentario automáticamente
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoLike}
                  onChange={(e) => setAutoLike(e.target.checked)}
                  className="h-4 w-4 rounded accent-rose-500 cursor-pointer"
                />
              </div>

              {/* 3. Respuesta Pública en el Comentario (Variantes Anti-Spam) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <MessageCircle className="h-3.5 w-3.5 text-sky-400" />
                    2. Respuesta Pública al Comentario (Variantes Anti-Spam)
                  </label>
                  <span className="text-[10px] text-muted-foreground">Rotación aleatoria</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Meta penaliza comentarios idénticos. Omnia alternará aleatoriamente entre estas respuestas:
                </p>

                <div className="space-y-2">
                  {publicReplies.map((reply, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-secondary/50 border border-border text-xs text-foreground"
                    >
                      <span className="text-muted-foreground font-mono">#{index + 1}</span>
                      <span className="flex-1">{reply}</span>
                      {publicReplies.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveReplyVariant(index)}
                          className="text-muted-foreground hover:text-rose-400 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}

                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="text"
                      placeholder="Agregar otra variante de respuesta..."
                      value={newReplyInput}
                      onChange={(e) => setNewReplyInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddReplyVariant();
                        }
                      }}
                      className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-pink-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddReplyVariant}
                      className="px-3 py-2 rounded-lg bg-secondary hover:bg-muted text-xs font-semibold"
                    >
                      Agregar
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Mensaje Privado DM (OpenReply Directo) */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-purple-400" />
                  3. Mensaje Privado DM (OpenReply Inmediato)
                </label>
                <p className="text-xs text-muted-foreground">
                  Este mensaje se enviará por mensaje privado al buzón del usuario de inmediato:
                </p>

                <textarea
                  rows={4}
                  value={privateDmText}
                  onChange={(e) => setPrivateDmText(e.target.value)}
                  placeholder="Escribí el mensaje que le llegará al DM..."
                  className="w-full bg-background border border-border rounded-xl p-3 text-xs text-foreground focus:outline-none focus:border-pink-500 font-sans leading-relaxed"
                />

                <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/20 flex items-start gap-2.5">
                  <Bot className="h-4 w-4 text-purple-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-purple-300 leading-relaxed">
                    <strong>Previsualización en Instagram:</strong> El usuario recibirá una notificación push de
                    @agustindev diciendo: <em>"Respondí a tu comentario"</em> y al abrir verá tu texto con el link interactivo.
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-border flex items-center justify-end gap-3 sticky bottom-0 bg-card">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCampaign}
                disabled={saving}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-lg shadow-pink-600/20 flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Guardando en Neon...
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" /> Activar en Instagram
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
