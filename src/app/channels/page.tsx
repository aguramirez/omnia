'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Plug,
  Phone,
  Instagram,
  Video,
  CheckCircle2,
  ExternalLink,
  CreditCard,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Key,
  Unplug,
  ArrowRight,
  Building2,
  Check,
  Lock,
} from 'lucide-react';

interface ChannelsResponse {
  tenant: {
    id: string;
    name: string;
    slug: string;
  };
  channels: {
    whatsapp: {
      connected: boolean;
      displayPhoneNumber: string | null;
      phoneNumberId: string | null;
      wabaId: string | null;
      qualityRating: string;
      messagingLimitTier: string;
      oauthUrl: string | null;
      hasEmbeddedConfig: boolean;
      billingUrl: string;
      updatedAt: string | null;
    };
    instagram: {
      connected: boolean;
      username: string | null;
      instagramBusinessId: string | null;
      facebookPageId: string | null;
      oauthUrl: string;
      billingUrl: string;
      updatedAt: string | null;
    };
    tiktok: {
      connected: boolean;
      username: string | null;
      businessId: string | null;
      oauthUrl: string | null;
      hasAppCredentials: boolean;
      billingUrl: string;
      updatedAt: string | null;
    };
  };
}

export default function ChannelsHubPage() {
  const [data, setData] = useState<ChannelsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal de conexión manual / sandbox para TikTok
  const [isTikTokModalOpen, setIsTikTokModalOpen] = useState(false);
  const [ttUsername, setTtUsername] = useState('');
  const [ttBusinessId, setTtBusinessId] = useState('');
  const [ttAccessToken, setTtAccessToken] = useState('');
  const [savingTikTok, setSavingTikTok] = useState(false);

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/channels');
      const json = await res.json();
      if (!json.error) {
        setData(json);
      }
    } catch (err) {
      console.error('Error cargando canales:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchChannels();

    // Revisar parámetros de retorno OAuth en la URL
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const connected = params.get('connected');
      const error = params.get('error');
      if (connected) {
        setFeedback({
          type: 'success',
          message: `¡Canal ${connected.toUpperCase()} conectado exitosamente en 1 clic!`,
        });
      } else if (error) {
        setFeedback({
          type: 'error',
          message: `No se pudo completar la conexión: ${error}`,
        });
      }
    }
  }, [fetchChannels]);

  const handleDisconnect = async (channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK') => {
    if (!confirm(`¿Seguro deseas desconectar ${channel} de este espacio de trabajo?`)) return;
    try {
      const res = await fetch(`/api/channels?channel=${channel}`, { method: 'DELETE' });
      const json = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: json.message });
        await fetchChannels();
      } else {
        setFeedback({ type: 'error', message: json.error || 'Error desconectando canal' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleConnectTikTokManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttBusinessId.trim() || !ttAccessToken.trim()) return;
    setSavingTikTok(true);

    try {
      const res = await fetch('/api/channels/tiktok/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tiktokUsername: ttUsername.trim() || 'mi_negocio_tiktok',
          tiktokBusinessId: ttBusinessId.trim(),
          accessToken: ttAccessToken.trim(),
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', message: json.message });
        setIsTikTokModalOpen(false);
        setTtAccessToken('');
        await fetchChannels();
      } else {
        setFeedback({ type: 'error', message: json.error || 'Error conectando TikTok' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setSavingTikTok(false);
    }
  };

  const wa = data?.channels.whatsapp;
  const ig = data?.channels.instagram;
  const tt = data?.channels.tiktok;

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card/80 backdrop-blur-md p-4 md:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-2xl bg-gradient-to-br from-emerald-500/20 via-pink-500/20 to-cyan-500/20 border border-border text-primary">
                <Plug className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-black tracking-tight">Centro de Canales & Onboarding 1-Clic</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Conecta WhatsApp, Instagram y TikTok en segundos estilo ManyChat — con facturación directa en cada red social.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchChannels}
            className="px-3.5 py-2 rounded-xl border border-border bg-secondary/60 hover:bg-secondary text-xs font-semibold flex items-center gap-2 self-start md:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar Estados</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`max-w-6xl mx-auto mt-4 p-3 rounded-xl border text-xs flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full space-y-8">
        {/* Tarjetas de Canales Oficiales */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. WHATSAPP CLOUD API */}
          <div className="rounded-3xl border border-emerald-500/30 bg-card/70 p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-36 h-36 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Phone className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base">WhatsApp Cloud API</h2>
                    <p className="text-[11px] text-muted-foreground">Meta Embedded Signup</p>
                  </div>
                </div>

                {wa?.connected ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Conectado
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-secondary text-muted-foreground">
                    Sin conectar
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Número activo:</span>
                  <span className="font-semibold text-foreground">{wa?.displayPhoneNumber || 'No asignado'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Calidad / Límite:</span>
                  <span className="font-semibold text-emerald-400">
                    {wa?.qualityRating || 'GREEN'} • {wa?.messagingLimitTier || 'TIER_1K'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Facturación Meta:</span>
                  <span className="text-emerald-300 font-medium">Directa al cliente</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Cada cliente conecta su propio número de WhatsApp en 3 minutos con el pop-up oficial de Meta y vincula su propia tarjeta directo en Meta Business Suite.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-border/70 space-y-2.5 relative z-10">
              {wa?.oauthUrl ? (
                <a
                  href={wa.oauthUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{wa.connected ? 'Reconectar con Meta (1-Clic)' : 'Conectar WhatsApp en 1 Clic'}</span>
                </a>
              ) : (
                <button
                  onClick={() =>
                    setFeedback({
                      type: 'success',
                      message:
                        'Para activar el pop-up de Embedded Signup para terceros, agrega META_WA_EMBEDDED_SIGNUP_CONFIG_ID en .env tras habilitar Tech Provider en Meta.',
                    })
                  }
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600/90 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 transition-all"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{wa?.connected ? 'WhatsApp Activo (Configurar Embedded)' : 'Activar Embedded Signup'}</span>
                </button>
              )}

              <a
                href={wa?.billingUrl || 'https://business.facebook.com/billing_hub/accounts'}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold border border-border bg-secondary/40 hover:bg-secondary text-foreground flex items-center justify-center gap-1.5 transition-all"
              >
                <CreditCard className="h-3.5 w-3.5 text-emerald-400" />
                <span>Tarjeta / Facturación Directa en Meta</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            </div>
          </div>

          {/* 2. INSTAGRAM BUSINESS / CREATOR */}
          <div className="rounded-3xl border border-pink-500/30 bg-card/70 p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-36 h-36 bg-pink-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-500/20 via-pink-500/20 to-purple-600/20 border border-pink-500/30 flex items-center justify-center text-pink-400">
                    <Instagram className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base">Instagram OpenReply</h2>
                    <p className="text-[11px] text-muted-foreground">Instagram Graph API v21.0</p>
                  </div>
                </div>

                {ig?.connected ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-pink-500/20 text-pink-300 border border-pink-500/30 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-pink-400 animate-pulse" />
                    Conectado
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-secondary text-muted-foreground">
                    Sin conectar
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Perfil vinculado:</span>
                  <span className="font-semibold text-pink-400">
                    {ig?.username ? `@${ig.username}` : 'No vinculado'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">IG Business ID:</span>
                  <span className="font-mono text-[11px] text-foreground">
                    {ig?.instagramBusinessId ? `${ig.instagramBusinessId.slice(0, 10)}...` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Costo por DM/Comentario:</span>
                  <span className="text-emerald-400 font-bold">$0 USD (Gratis)</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Inicio de sesión oficial con Facebook/Instagram en 1 clic. Automatiza comentarios en Reels, Historias y DMs sin costo por mensaje.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-border/70 space-y-2.5 relative z-10">
              <a
                href={ig?.oauthUrl || '#'}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <Instagram className="h-4 w-4" />
                <span>{ig?.connected ? 'Reconectar con Instagram (1-Clic)' : 'Conectar Instagram en 1 Clic'}</span>
              </a>

              <Link
                href="/instagram"
                className="w-full py-2 px-3 rounded-xl text-xs font-semibold border border-border bg-secondary/40 hover:bg-secondary text-foreground flex items-center justify-center gap-1.5 transition-all"
              >
                <span>Ir a Campañas OpenReply</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* 3. TIKTOK BUSINESS MESSAGING */}
          <div className="rounded-3xl border border-cyan-500/30 bg-card/70 p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-36 h-36 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

            <div className="space-y-4 relative z-10">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-black border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(37,244,238,0.18)]">
                    <Video className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-bold text-base">TikTok Business</h2>
                    <p className="text-[11px] text-muted-foreground">TikTok Open & Messaging API</p>
                  </div>
                </div>

                {tt?.connected ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    Conectado
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-secondary text-muted-foreground">
                    Listo para conectar
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-secondary/40 border border-border/70 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cuenta vinculada:</span>
                  <span className="font-semibold text-cyan-300">
                    {tt?.username ? `@${tt.username}` : 'No conectada aún'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Business / Open ID:</span>
                  <span className="font-mono text-[11px] text-foreground">
                    {tt?.businessId ? `${tt.businessId.slice(0, 12)}...` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Costo DMs Orgánicos:</span>
                  <span className="text-emerald-400 font-bold">$0 USD (Gratis)</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Conecta cuentas de TikTok Business con OAuth 2.0 en 1 clic para recibir DMs en la Bandeja Unificada y automatizar respuestas en tus videos.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-border/70 space-y-2.5 relative z-10">
              {tt?.oauthUrl ? (
                <a
                  href="/api/channels/tiktok/connect"
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <Video className="h-4 w-4" />
                  <span>{tt.connected ? 'Reconectar con TikTok (1-Clic)' : 'Conectar TikTok en 1 Clic'}</span>
                </a>
              ) : (
                <button
                  onClick={() => setIsTikTokModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white flex items-center justify-center gap-2 transition-all shadow-md"
                >
                  <Video className="h-4 w-4" />
                  <span>{tt?.connected ? 'Actualizar Credenciales TikTok' : 'Conectar Cuenta de TikTok'}</span>
                </button>
              )}

              <div className="flex items-center gap-2">
                <Link
                  href="/tiktok"
                  className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold border border-border bg-secondary/40 hover:bg-secondary text-foreground flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Panel TikTok</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>

                <button
                  onClick={() => setIsTikTokModalOpen(true)}
                  className="py-2 px-3 rounded-xl text-xs font-semibold border border-border bg-secondary/40 hover:bg-secondary text-muted-foreground hover:text-foreground"
                  title="Conectar con Token / Sandbox"
                >
                  <Key className="h-3.5 w-3.5" />
                </button>

                {tt?.connected && (
                  <button
                    onClick={() => handleDisconnect('TIKTOK')}
                    className="py-2 px-3 rounded-xl text-xs font-semibold border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                    title="Desconectar TikTok"
                  >
                    <Unplug className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Hoja de Ruta de Verificación SaaS (Estilo ManyChat) */}
        <div className="rounded-3xl border border-border bg-card/60 p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-primary/15 text-primary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold">
                  Roadmap Oficial: Cómo activar Onboarding 1-Clic + Pago Directo para tus Clientes (Estilo ManyChat)
                </h2>
                <p className="text-xs text-muted-foreground">
                  Para que tus clientes conecten sus redes sin entrar nunca a Meta Developers y paguen directo a Meta/TikTok:
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <Building2 className="h-4 w-4" />
                <span>Paso 1: Verificar Negocio en Meta</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                En Meta Business Suite → Centro de Seguridad, sube tu constancia fiscal (AFIP/Monotributo o LLC) y verifica tu dominio (ej. <code className="text-foreground">omnia.app</code>) con DNS TXT.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-400">
                <Sparkles className="h-4 w-4" />
                <span>Paso 2: Meta Tech Provider</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Activa el programa gratuito <strong>Tech Provider</strong> en tu App de Meta. Esto desbloquea <strong>WhatsApp Embedded Signup</strong>: un pop-up donde el cliente loguea su Facebook, conecta su número y coloca SU propia tarjeta de crédito en Meta.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-pink-400">
                <Check className="h-4 w-4" />
                <span>Paso 3: Meta App Review (Live)</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Envía un screencast de 2 minutos mostrando Omnia enviando/recibiendo mensajes para aprobar <code className="text-foreground">whatsapp_business_messaging</code>, <code className="text-foreground">instagram_manage_messages</code> y <code className="text-foreground">instagram_manage_comments</code> en Acceso Avanzado y pasar a Modo Live.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <Video className="h-4 w-4" />
                <span>Paso 4: TikTok Developer Review</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Crea tu App en <code className="text-foreground">developers.tiktok.com</code>, agrega Login Kit + Business Messaging API, configura <code className="text-foreground">TIKTOK_CLIENT_KEY</code> y <code className="text-foreground">TIKTOK_CLIENT_SECRET</code> en <code className="text-foreground">.env</code> y envía a revisión con demo en video.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal para conectar TikTok con Token o Sandbox */}
      {isTikTokModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-black border border-cyan-400/40 text-cyan-300">
                  <Video className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Conectar TikTok Business</h3>
                  <p className="text-xs text-muted-foreground">Conexión directa cifrada (AES-256-GCM)</p>
                </div>
              </div>
              <button
                onClick={() => setIsTikTokModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConnectTikTokManual} className="p-6 space-y-4">
              {!tt?.hasAppCredentials && (
                <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-[11px] text-cyan-200 leading-relaxed">
                  <strong>Tip OAuth 1-Clic:</strong> Cuando agregues <code className="font-mono">TIKTOK_CLIENT_KEY</code> y <code className="font-mono">TIKTOK_CLIENT_SECRET</code> en tu <code className="font-mono">.env</code>, el botón principal abrirá automáticamente el login oficial de TikTok. Mientras tanto, puedes conectar tu cuenta de prueba aquí abajo:
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold">Usuario de TikTok (@handle)</label>
                <input
                  type="text"
                  placeholder="Ej: agustindev"
                  value={ttUsername}
                  onChange={(e) => setTtUsername(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">TikTok Business ID / Open ID *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 7198234918273491827"
                  value={ttBusinessId}
                  onChange={(e) => setTtBusinessId(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Access Token de TikTok Business API *</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="act.xxxxxxxxxxxx..."
                  value={ttAccessToken}
                  onChange={(e) => setTtAccessToken(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsTikTokModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingTikTok}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#fe2c55] hover:bg-[#e0264b] text-white disabled:opacity-50"
                >
                  {savingTikTok ? 'Guardando...' : 'Guardar y Conectar TikTok'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
