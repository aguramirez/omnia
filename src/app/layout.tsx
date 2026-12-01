import type { Metadata, Viewport } from 'next';
import './globals.css';
import Link from 'next/link';
import {
  MessageSquare,
  GitBranch,
  Send,
  BarChart3,
  Settings,
  ShieldAlert,
  Zap,
  Instagram,
  Users,
  Brain,
  Plug,
  Video,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'OMNIA — Plataforma Omnicanal & Automation Engine',
  description: 'SaaS Omnicanal WhatsApp Cloud API, Instagram OpenReply y TikTok Business',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen bg-background text-foreground antialiased flex flex-col md:flex-row pb-16 md:pb-0">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card/60 backdrop-blur-md p-4">
          <div className="flex items-center gap-3 px-2 py-4 border-b border-border mb-4">
            <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-black text-xl shadow-lg shadow-primary/30">
              Ω
            </div>
            <div>
              <h1 className="font-bold tracking-tight text-lg">OMNIA</h1>
              <p className="text-xs text-muted-foreground font-medium">Omnichannel Suite</p>
            </div>
          </div>

          <nav className="flex-1 space-y-1">
            <Link
              href="/inbox"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              Bandeja Unificada
            </Link>
            <Link
              href="/contacts"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Users className="h-4 w-4 text-cyan-400" />
              CRM & Clientes
            </Link>
            <Link
              href="/instagram"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Instagram className="h-4 w-4 text-pink-500" />
              Instagram OpenReply
            </Link>
            <Link
              href="/tiktok"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Video className="h-4 w-4 text-[#25f4ee]" />
              TikTok Business
            </Link>
            <Link
              href="/channels"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Plug className="h-4 w-4 text-emerald-400" />
              Conectar Canales
            </Link>
            <Link
              href="/ai-agents"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Brain className="h-4 w-4 text-purple-400" />
              Agentes IA & RAG
            </Link>
            <Link
              href="/flows"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <GitBranch className="h-4 w-4 text-sky-400" />
              Editor de Flujos
            </Link>
            <Link
              href="/broadcasts"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <Send className="h-4 w-4 text-purple-400" />
              Envíos Masivos
            </Link>
            <Link
              href="/metrics"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <BarChart3 className="h-4 w-4 text-amber-400" />
              Consumo & Costos
            </Link>
            <Link
              href="/superadmin/tenants"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-muted text-foreground transition-colors"
            >
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              Superadmin
            </Link>
          </nav>

          <div className="pt-4 border-t border-border mt-auto">
            <div className="p-3 bg-secondary/50 rounded-xl flex items-center gap-3">
              <Zap className="h-5 w-5 text-emerald-400" />
              <div className="text-xs">
                <p className="font-semibold">Tenant Demo</p>
                <p className="text-muted-foreground">Plan Pro Multi-Tenant</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar (Capacitor & Smartphone Friendly) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card/90 backdrop-blur-lg border-t border-border flex items-center justify-around px-2 z-50">
          <Link
            href="/inbox"
            className="flex flex-col items-center justify-center text-[10px] text-muted-foreground hover:text-primary gap-0.5"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chats</span>
          </Link>
          <Link
            href="/contacts"
            className="flex flex-col items-center justify-center text-[10px] text-muted-foreground hover:text-primary gap-0.5"
          >
            <Users className="h-4 w-4" />
            <span>CRM</span>
          </Link>
          <Link
            href="/instagram"
            className="flex flex-col items-center justify-center text-[10px] text-muted-foreground hover:text-primary gap-0.5"
          >
            <Instagram className="h-4 w-4" />
            <span>OpenReply</span>
          </Link>
          <Link
            href="/ai-agents"
            className="flex flex-col items-center justify-center text-[10px] text-muted-foreground hover:text-primary gap-0.5"
          >
            <Brain className="h-4 w-4" />
            <span>Agentes IA</span>
          </Link>
          <Link
            href="/metrics"
            className="flex flex-col items-center justify-center text-[10px] text-muted-foreground hover:text-primary gap-0.5"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Costos</span>
          </Link>
        </nav>
      </body>
    </html>
  );
}
