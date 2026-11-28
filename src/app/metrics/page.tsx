'use client';

import React from 'react';
import { BarChart3, TrendingUp, DollarSign, CheckCircle2, MessageSquare, Bot } from 'lucide-react';

export default function MetricsPage() {
  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-8">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-amber-400" />
          Métricas Diarias de Consumo y Costos
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Transparencia de consumo en WhatsApp Cloud API, Instagram OpenReply y modelos de Inteligencia Artificial.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted-foreground font-medium">WhatsApp Mensajes Gratuitos</span>
          <div className="text-2xl font-bold text-emerald-400">742 / 1,000</div>
          <p className="text-xs text-muted-foreground">Primeros 1,000 mensajes de servicio del mes sin cargo por Meta</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted-foreground font-medium">Instagram & TikTok DMs</span>
          <div className="text-2xl font-bold text-sky-400">12,850</div>
          <p className="text-xs text-muted-foreground">Costo de API de mensajería: $0 USD (100% Bonificado)</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2">
          <span className="text-xs text-muted-foreground font-medium">Gasto Total en IA (Tokens)</span>
          <div className="text-2xl font-bold text-purple-400">$ 4.12 USD</div>
          <p className="text-xs text-muted-foreground">Gemini 1.5 Flash + pgvector RAG embeddings</p>
        </div>
      </div>
    </div>
  );
}
