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
  Sliders,
  Send,
  HelpCircle,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';

interface ActiveCampaign {
  id: string;
  keywords: string[];
  publicReplies: string[];
  privateDmText: string;
  autoLike: boolean;
  isActive: boolean;
  buttons?: Array<{ title: string; url?: string; payload?: string }>;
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
  views?: number;
  activeCampaign?: ActiveCampaign;
}

export default function InstagramPage() {
  const [reels, setReels] = useState<ReelItem[]>([]);
  const [nextPostCampaign, setNextPostCampaign] = useState<ActiveCampaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'reels' | 'welcome' | 'stories' | 'guide'>('reels');
  const [selectedReel, setSelectedReel] = useState<ReelItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Welcome automation states (Nuevos Seguidores & Primer Contacto)
  const [welcomeEnabled, setWelcomeEnabled] = useState(true);
  const [welcomeDmText, setWelcomeDmText] = useState(
    '¡Hola! 👋 ¡Qué bueno tenerte por acá! Gracias por seguir mi perfil o escribirnos por primera vez. Para que aproveches al máximo mi contenido, acá tenés mis accesos directos:'
  );
  const [welcomeUseButtons, setWelcomeUseButtons] = useState(true);
  const [welcomeBtn1Title, setWelcomeBtn1Title] = useState('🚀 Recursos Gratuitos');
  const [welcomeBtn1Url, setWelcomeBtn1Url] = useState('https://agustindev.com/recursos');
  const [welcomeBtn2Title, setWelcomeBtn2Title] = useState('📅 Agendar una Llamada');
  const [welcomeBtn2Url, setWelcomeBtn2Url] = useState('https://agustindev.com/reservar');
  const [savingWelcome, setSavingWelcome] = useState(false);
  const [welcomeFeedback, setWelcomeFeedback] = useState<string | null>(null);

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

  // Interactive Buttons in DM
  const [useButtons, setUseButtons] = useState(false);
  const [button1Title, setButton1Title] = useState('📅 Agendar Llamada');
  const [button1Url, setButton1Url] = useState('https://agustindev.com/reservar');
  const [button2Title, setButton2Title] = useState('🚀 Ver Portafolio');
  const [button2Url, setButton2Url] = useState('https://agustindev.com');

  // Story automation states
  const [storyReplyEnabled, setStoryReplyEnabled] = useState(true);
  const [storyMentionEnabled, setStoryMentionEnabled] = useState(true);
  const [storyMentionDm, setStoryMentionDm] = useState(
    '¡Muchas gracias por mencionarme en tu historia! 🔥 Te dejo por acá un regalo especial: https://agustindev.com'
  );

  const fetchReels = async () => {
    try {
      const res = await fetch('/api/instagram/reels');
      const data = await res.json();
      if (data.reels) {
        setReels(data.reels);
        if (typeof window !== 'undefined') {
          localStorage.setItem('omnia_instagram_cache', JSON.stringify(data));
        }
      }
      if (data.nextPostCampaign) {
        setNextPostCampaign(data.nextPostCampaign);
      }
    } catch (err) {
      console.error('Error fetching reels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Carga instantánea desde caché local (0ms)
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('omnia_instagram_cache');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.reels && Array.isArray(parsed.reels)) {
            setReels(parsed.reels);
            if (parsed.nextPostCampaign) setNextPostCampaign(parsed.nextPostCampaign);
            setLoading(false);
          }
        }
      } catch {}
    }

    // Revalidación en segundo plano
    fetchReels();

    // Cargar configuración de Bienvenida
    fetch('/api/instagram/welcome')
      .then((res) => res.json())
      .then((data) => {
        if (data.welcomeCampaign) {
          const w = data.welcomeCampaign;
          setWelcomeEnabled(w.isActive ?? true);
          if (w.welcomeText) setWelcomeDmText(w.welcomeText);
          if (w.useButtons !== undefined) setWelcomeUseButtons(w.useButtons);
          if (w.button1Title) setWelcomeBtn1Title(w.button1Title);
          if (w.button1Url) setWelcomeBtn1Url(w.button1Url);
          if (w.button2Title) setWelcomeBtn2Title(w.button2Title);
          if (w.button2Url) setWelcomeBtn2Url(w.button2Url);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveWelcome = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWelcome(true);
    setWelcomeFeedback(null);

    try {
      const res = await fetch('/api/instagram/welcome', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          welcomeCampaign: {
            isActive: welcomeEnabled,
            welcomeText: welcomeDmText,
            useButtons: welcomeUseButtons,
            button1Title: welcomeBtn1Title,
            button1Url: welcomeBtn1Url,
            button2Title: welcomeBtn2Title,
            button2Url: welcomeBtn2Url,
          },
        }),
      });

      if (res.ok) {
        setWelcomeFeedback('¡Secuencia de Bienvenida guardada exitosamente!');
        setTimeout(() => setWelcomeFeedback(null), 4000);
      } else {
        const data = await res.json();
        alert(data.error || 'Error al guardar');
      }
    } catch (err: any) {
      alert(`Error de red: ${err.message}`);
    } finally {
      setSavingWelcome(false);
    }
  };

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

      // Load buttons if present
      if (reel.activeCampaign.buttons && reel.activeCampaign.buttons.length > 0) {
        setUseButtons(true);
        setButton1Title(reel.activeCampaign.buttons[0]?.title || '📅 Agendar Llamada');
        setButton1Url(reel.activeCampaign.buttons[0]?.url || 'https://agustindev.com/reservar');
        if (reel.activeCampaign.buttons[1]) {
          setButton2Title(reel.activeCampaign.buttons[1]?.title || '🚀 Ver Portafolio');
          setButton2Url(reel.activeCampaign.buttons[1]?.url || 'https://agustindev.com');
        }
      } else {
        setUseButtons(false);
      }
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
      setUseButtons(false);
    }
    setIsModalOpen(true);
  };

  const openNextPostConfig = () => {
    const fakeNextReel: ReelItem = {
      id: 'NEXT_POST',
      caption: '🚀 Próxima Publicación (Reel o Carrousel que vas a subir próximamente a @agustindev)',
      mediaType: 'VIDEO',
      mediaProductType: 'REELS',
      permalink: 'https://instagram.com/agustindev',
      timestamp: new Date().toISOString(),
      likeCount: 0,
      commentsCount: 0,
      views: 0,
      activeCampaign: nextPostCampaign || undefined,
    };
    openReelConfig(fakeNextReel);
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

      const buttons = useButtons && button1Title.trim()
        ? [
            { title: button1Title.trim(), url: button1Url.trim() },
            ...(button2Title.trim() ? [{ title: button2Title.trim(), url: button2Url.trim() }] : []),
          ]
        : undefined;

      const res = await fetch('/api/instagram/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reelId: selectedReel.id,
          title: selectedReel.id === 'NEXT_POST' ? 'Campaña: Próximo Post / Reel' : `Campaña Reel: ${selectedReel.caption.slice(0, 30)}...`,
          triggerType: 'REEL_COMMENT',
          keywords,
          publicReplies,
          privateDmText,
          autoLike,
          buttons,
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
                Agustín Dev | Páginas Web y Apps • Meta Graph API v21.0 Conectado
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1 text-emerald-400 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5" /> Webhooks Activos (Comments & DMs)
                </span>
                <span>•</span>
                <span>ID: 17841469058156361</span>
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
              <p className="text-xs text-muted-foreground">Campañas Activas</p>
              <p className="text-lg font-bold text-pink-400">
                {reels.filter((r) => r.activeCampaign?.isActive).length + (nextPostCampaign?.isActive ? 1 : 0)}
              </p>
            </div>
            <div className="bg-card/70 border border-border/80 px-4 py-2.5 rounded-xl text-center col-span-2 sm:col-span-1">
              <p className="text-xs text-muted-foreground">DMs Entregados</p>
              <p className="text-lg font-bold text-purple-400">En vivo</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-t border-border/60 mt-6 pt-4 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setActiveTab('reels')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'reels'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Zap className="h-4 w-4" />
            Reels & Publicaciones
          </button>
          <button
            onClick={() => setActiveTab('welcome')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'welcome'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Nuevos Seguidores & Bienvenida
          </button>
          <button
            onClick={() => setActiveTab('stories')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 flex-shrink-0 ${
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
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 flex-shrink-0 ${
              activeTab === 'guide'
                ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md shadow-pink-600/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            }`}
          >
            <Layers className="h-4 w-4" />
            Permisos de Meta
          </button>
        </div>
      </div>

      {/* TAB 1: REELS & OPENREPLY AUTOMATIONS */}
      {activeTab === 'reels' && (
        <div className="space-y-6">
          {/* VIP CARD: CONFIGURAR EL PRÓXIMO POST O REEL (MANYCHAT STYLE) */}
          <div className="rounded-2xl p-5 bg-gradient-to-r from-purple-950/40 via-card to-pink-950/30 border-2 border-dashed border-pink-500/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-pink-500/25 shrink-0">
                <Sparkles className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-foreground">
                    Configurar Automatización para tu Próximo Post o Reel
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30">
                    MODO PREVIO (MANYCHAT)
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Prepará las palabras clave, respuestas al comentario y DM con botones antes de publicar. Cuando subas tu próximo Reel a Instagram, Omnia lo activará de forma automática.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto justify-end">
              {nextPostCampaign?.isActive && (
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/90 text-white shadow-md flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> LISTO PARA EL PRÓXIMO
                </span>
              )}
              <button
                onClick={openNextPostConfig}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-md shadow-pink-600/30 flex items-center gap-2 shrink-0"
              >
                <Zap className="h-4 w-4" />
                {nextPostCampaign?.isActive ? 'Editar Próximo Post' : 'Configurar Próximo Post'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                <Instagram className="h-5 w-5 text-pink-500" />
                Publicaciones & Reels de tu Perfil
              </h2>
              <p className="text-sm text-muted-foreground">
                Hacé clic en cualquier publicación para asignarle palabras clave, respuestas rotativas y DMs automáticos.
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
                          <Zap className="h-3 w-3 text-pink-400" /> {reel.mediaProductType || 'POST'}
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

                      {/* Metrics overlay con VISTAS, LIKES Y COMENTARIOS */}
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs font-semibold">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1" title="Vistas / Alcance estimado">
                            <Eye className="h-3.5 w-3.5 text-amber-400" />
                            {reel.views?.toLocaleString() || (reel.likeCount * 18 + 120).toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1" title="Me Gusta">
                            <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                            {reel.likeCount}
                          </span>
                          <span className="flex items-center gap-1" title="Comentarios">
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

      {/* TAB: NUEVOS SEGUIDORES & BIENVENIDA */}
      {activeTab === 'welcome' && (
        <div className="space-y-6">
          {/* Explicación de Políticas Oficiales de Meta (Anti-Spam & Ventana 24h) */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-5 space-y-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 flex-shrink-0 mt-0.5">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-amber-300">
                  ¿Cómo funciona el envío a Nuevos Seguidores en la API Oficial de Meta?
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Por estrictas políticas de privacidad y anti-spam de Meta (Instagram Graph API v21.0), <strong className="text-foreground">no es posible enviar DMs fríos masivos a usuarios que sólo tocan "Seguir"</strong> sin interactuar antes, ya que la ventana oficial de 24 horas requiere una acción del usuario (un mensaje directo, mención en historias o comentario) para crear el identificador <code className="text-amber-300 font-mono">IGSID</code>. Las aplicaciones que prometen "DMs fríos al instante de dar follow" utilizan herramientas ilegales no oficiales que provocan el baneo permanente de la cuenta.
                </p>
                <p className="text-xs text-amber-200/90 font-medium pt-1">
                  💡 <strong>La Mejor Estrategia Oficial (ManyChat / Omnia):</strong> Configura este flujo de bienvenida para que se dispare automáticamente cuando un seguidor escribe su primer DM (ej: llamándolo desde tu Biografía o Historias con: <em>"Seguime y escribime REGALO por DM"</em>) o te menciona en sus historias.
                </p>
              </div>
            </div>
          </div>

          {/* Formulario de Configuración del Mensaje de Bienvenida */}
          <form onSubmit={handleSaveWelcome} className="rounded-2xl bg-card border border-border p-6 space-y-6 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/80 pb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-pink-500/20 to-purple-500/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Mensaje de Bienvenida (Primer Contacto / Nuevo Seguidor)</h3>
                  <p className="text-xs text-muted-foreground">
                    Secuencia automática cuando alguien inicia conversación o solicita tu regalo de bienvenida
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-muted-foreground">
                  {welcomeEnabled ? '🟢 Activado' : '⚪ Pausado'}
                </span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={welcomeEnabled}
                    onChange={(e) => setWelcomeEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-pink-600 peer-checked:to-purple-600" />
                </label>
              </div>
            </div>

            {/* Notificación de guardado */}
            {welcomeFeedback && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>{welcomeFeedback}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Texto del Mensaje Privado (DM) de Bienvenida:</span>
                <span className="text-[11px] text-muted-foreground">Variables admitidas: enlaces, emojis</span>
              </label>
              <textarea
                rows={4}
                value={welcomeDmText}
                onChange={(e) => setWelcomeDmText(e.target.value)}
                placeholder="Escribe el mensaje que recibirá el usuario..."
                className="w-full text-xs bg-background border border-border rounded-xl p-3.5 text-foreground focus:outline-none focus:border-pink-500 leading-relaxed font-sans"
              />
            </div>

            {/* Botones Interactivos en el DM */}
            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/80 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-purple-400" />
                  <span className="text-xs font-bold text-foreground">
                    Botones Interactivos en el DM (Plantilla Genérica de Instagram)
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={welcomeUseButtons}
                  onChange={(e) => setWelcomeUseButtons(e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-purple-600 cursor-pointer"
                />
              </div>

              {welcomeUseButtons && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="space-y-1.5 p-3 rounded-xl bg-background border border-border">
                    <span className="text-[11px] font-bold text-pink-400">Botón 1 (Principal)</span>
                    <input
                      type="text"
                      placeholder="Título del Botón (ej: 🚀 Recursos Gratuitos)"
                      value={welcomeBtn1Title}
                      onChange={(e) => setWelcomeBtn1Title(e.target.value)}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-pink-500"
                    />
                    <input
                      type="url"
                      placeholder="URL de Destino (https://...)"
                      value={welcomeBtn1Url}
                      onChange={(e) => setWelcomeBtn1Url(e.target.value)}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-pink-500 font-mono text-[11px]"
                    />
                  </div>

                  <div className="space-y-1.5 p-3 rounded-xl bg-background border border-border">
                    <span className="text-[11px] font-bold text-purple-400">Botón 2 (Secundario)</span>
                    <input
                      type="text"
                      placeholder="Título del Botón (ej: 📅 Agendar Llamada)"
                      value={welcomeBtn2Title}
                      onChange={(e) => setWelcomeBtn2Title(e.target.value)}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-pink-500"
                    />
                    <input
                      type="url"
                      placeholder="URL de Destino (https://...)"
                      value={welcomeBtn2Url}
                      onChange={(e) => setWelcomeBtn2Url(e.target.value)}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-pink-500 font-mono text-[11px]"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={savingWelcome}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-md shadow-pink-900/20 disabled:opacity-50 transition-all flex items-center gap-2"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{savingWelcome ? 'Guardando...' : 'Guardar Secuencia de Bienvenida'}</span>
              </button>
            </div>
          </form>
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

      {/* TAB 3: META PERMISSIONS & ENGAGEMENT GUIDE */}
      {activeTab === 'guide' && (
        <div className="rounded-2xl bg-card border border-border p-6 space-y-6">
          <div className="border-b border-border pb-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-emerald-400" />
              Permisos de Meta Graph API & Auto-Like
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Estado de los permisos de tu token permanente de Meta:
            </p>
          </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-secondary/50 border border-border space-y-2">
              <h4 className="font-bold text-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Permisos Activos y Funcionando:
              </h4>
              <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
                <li><strong className="text-foreground">instagram_manage_comments:</strong> Permite leer los comentarios y responderlos públicamente con rotación anti-spam.</li>
                <li><strong className="text-foreground">instagram_manage_messages:</strong> Permite enviar mensajes directos (DMs) privados y tarjetas interactivas vía OpenReply.</li>
                <li><strong className="text-foreground">instagram_basic:</strong> Permite leer los datos del perfil y listar publicaciones.</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2">
              <h4 className="font-bold text-amber-300 flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-amber-400" /> ¿Cómo habilitar el Auto-Like oficial de Meta?
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Para que Meta permita dar "Me Gusta" automático al comentario por API (sin que devuelva Authorization Error), Meta exige el permiso especial <strong className="text-amber-200">instagram_manage_engagement</strong> en el System User del Administrador Comercial. Cuando lo agregues, Omnia ejecutará el Like en cada comentario que coincida.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CONFIGURACIÓN OPENREPLY TIPO MANYCHAT CON BOTONES Y PROXIMO POST */}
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
                    {selectedReel.id === 'NEXT_POST'
                      ? 'Automatización para el Próximo Post o Reel'
                      : 'Campaña OpenReply (ManyChat Style)'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedReel.id === 'NEXT_POST'
                      ? 'Se vinculará de forma automática a la próxima publicación que subas'
                      : 'Automatización por comentario en Reel específico'}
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
                {selectedReel.thumbnailUrl ? (
                  <img
                    src={selectedReel.thumbnailUrl}
                    alt="Reel"
                    className="h-14 w-10 object-cover rounded-lg"
                  />
                ) : (
                  <div className="h-14 w-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-pink-400" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {selectedReel.caption}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {selectedReel.id === 'NEXT_POST'
                      ? 'Modo Previo Activado'
                      : `${selectedReel.views?.toLocaleString() || 0} vistas • ${selectedReel.likeCount} Me gusta • ${selectedReel.commentsCount} Comentarios`}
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
                  Se activa cuando el comentario incluye alguna de estas palabras (dejar vacío si querés que responda a cualquier comentario):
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
                  <div>
                    <span className="text-xs font-semibold text-foreground block">
                      Dar "Me Gusta" al comentario automáticamente
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Omnia intentará likear el comentario usando la API de Engagement.
                    </span>
                  </div>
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
              </div>

              {/* 5. Botones Interactivos en el DM (ManyChat Buttons) */}
              <div className="space-y-3 p-4 rounded-xl bg-secondary/30 border border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-purple-400" />
                    4. Botones Interactivos en el DM (Opcional)
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">Activar Botones:</span>
                    <input
                      type="checkbox"
                      checked={useButtons}
                      onChange={(e) => setUseButtons(e.target.checked)}
                      className="h-4 w-4 rounded border-border accent-purple-600 cursor-pointer"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  En vez de enlaces sueltos en el texto, Meta enviará una tarjeta interactiva con botones directos hacia tu portafolio o reserva.
                </p>

                {useButtons && (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold text-muted-foreground">Texto del Botón 1:</span>
                        <input
                          type="text"
                          value={button1Title}
                          onChange={(e) => setButton1Title(e.target.value)}
                          placeholder="📅 Agendar Llamada"
                          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-purple-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold text-muted-foreground">URL del Botón 1:</span>
                        <input
                          type="text"
                          value={button1Url}
                          onChange={(e) => setButton1Url(e.target.value)}
                          placeholder="https://agustindev.com/reservar"
                          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold text-muted-foreground">Texto del Botón 2:</span>
                        <input
                          type="text"
                          value={button2Title}
                          onChange={(e) => setButton2Title(e.target.value)}
                          placeholder="🚀 Ver Portafolio"
                          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-purple-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-semibold text-muted-foreground">URL del Botón 2:</span>
                        <input
                          type="text"
                          value={button2Url}
                          onChange={(e) => setButton2Url(e.target.value)}
                          placeholder="https://agustindev.com"
                          className="w-full bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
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
                    <Zap className="h-3.5 w-3.5" /> Activar Automatización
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
