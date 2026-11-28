import Link from 'next/link';
import {
  MessageSquare,
  GitBranch,
  Send,
  BarChart3,
  Bot,
  Layers,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';

export default function Home() {
  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight">
            Panel de Control Omnia
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Motor omnicanal para WhatsApp Cloud API, Instagram OpenReply y TikTok Business
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Worker 24/7 Activo
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ShieldCheck className="h-3.5 w-3.5" />
            Multi-Tenant RLS
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Conversaciones Hoy</span>
            <MessageSquare className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold">1,248</div>
          <p className="text-xs text-emerald-400 flex items-center gap-1">
            <ArrowUpRight className="h-3 w-3" /> +14% vs ayer
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Respuestas de IA</span>
            <Bot className="h-4 w-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold">89.4%</div>
          <p className="text-xs text-muted-foreground">
            Resolución sin intervención humana
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">DMs por Reels (OpenReply)</span>
            <Layers className="h-4 w-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold">4,120</div>
          <p className="text-xs text-purple-400 flex items-center gap-1">
            <ArrowUpRight className="h-3 w-3" /> +28% conversión
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Costo Estimado Meta (Mes)</span>
            <BarChart3 className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold">$ 38.40 USD</div>
          <p className="text-xs text-muted-foreground">
            ~ $ 42,240 ARS (1000 gratis aplicados)
          </p>
        </div>
      </div>

      {/* Module Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <Link
          href="/inbox"
          className="group p-6 rounded-2xl bg-card border border-border hover:border-emerald-500/50 hover:shadow-lg transition-all"
        >
          <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-lg flex items-center justify-between">
            Bandeja Unificada
            <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-emerald-400" />
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            Inspirada en Chatwoot. Gestiona WhatsApp, Instagram DMs y TikTok con toggle de pausa de IA y derivación humana.
          </p>
        </Link>

        <Link
          href="/flows"
          className="group p-6 rounded-2xl bg-card border border-border hover:border-sky-500/50 hover:shadow-lg transition-all"
        >
          <div className="h-10 w-10 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <GitBranch className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-lg flex items-center justify-between">
            Constructor de Flujos
            <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-sky-400" />
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            Diagramador visual con React Flow. Triggers por palabras clave, respuestas a Reels, menús y condicionales.
          </p>
        </Link>

        <Link
          href="/broadcasts"
          className="group p-6 rounded-2xl bg-card border border-border hover:border-purple-500/50 hover:shadow-lg transition-all"
        >
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Send className="h-5 w-5" />
          </div>
          <h3 className="font-semibold text-lg flex items-center justify-between">
            Envíos Masivos
            <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-purple-400" />
          </h3>
          <p className="text-sm text-muted-foreground mt-2">
            Despacho con BullMQ respetando el rate-limit de Meta por tier, con cálculo transparente de costos en USD y ARS.
          </p>
        </Link>
      </div>
    </div>
  );
}
