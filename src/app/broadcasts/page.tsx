'use client';

import React, { useState } from 'react';
import { Send, Users, DollarSign, Calculator, AlertCircle, CheckCircle2, Clock } from 'lucide-react';

export default function BroadcastsPage() {
  const [recipientsCount, setRecipientsCount] = useState<number>(2500);
  const [category, setCategory] = useState<'MARKETING' | 'UTILITY'>('MARKETING');
  const usdToArs = 1100; // Tipo de cambio estimado

  // WhatsApp Meta Cloud API official pricing for Argentina (approx USD 0.0618 marketing, 0.035 utility)
  const costPerRecipient = category === 'MARKETING' ? 0.0618 : 0.035;
  const totalCostUsd = recipientsCount * costPerRecipient;
  const totalCostArs = totalCostUsd * usdToArs;

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-8">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Send className="h-6 w-6 text-purple-400" />
          Envíos Masivos & Estimación Transparente
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Despacho por lotes mediante BullMQ respetando los límites de velocidad de Meta Cloud API.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Campaign Setup Form */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-card border border-border space-y-6">
          <h3 className="font-semibold text-base border-b border-border pb-3">Configurar Campaña</h3>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Nombre de la Campaña
              </label>
              <input
                type="text"
                defaultValue="Lanzamiento Cyber Week 2026"
                className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Plantilla Aprobada por Meta
                </label>
                <select className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50">
                  <option>promo_lanzamiento_v1 (es_AR)</option>
                  <option>recordatorio_evento (es_AR)</option>
                  <option>cupon_descuento_vip (es_AR)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Categoría Meta
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="MARKETING">Marketing (USD $0.0618 / contacto)</option>
                  <option value="UTILITY">Utilidad (USD $0.0350 / contacto)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">
                Cantidad de Destinatarios (Segmento)
              </label>
              <input
                type="number"
                value={recipientsCount}
                onChange={(e) => setRecipientsCount(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-border">
            <button className="px-4 py-2 rounded-xl text-xs font-semibold bg-muted hover:bg-muted/80 transition-colors">
              Guardar Borrador
            </button>
            <button className="px-5 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2">
              <Send className="h-3.5 w-3.5" />
              Programar Despacho
            </button>
          </div>
        </div>

        {/* Cost Calculation Card */}
        <div className="p-6 rounded-2xl bg-card border border-border space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-base flex items-center gap-2 border-b border-border pb-3">
              <Calculator className="h-4 w-4 text-amber-400" />
              Calculadora de Costos
            </h3>

            <div className="mt-4 space-y-4">
              <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-1">
                <span className="text-xs text-muted-foreground font-medium">Costo Total Estimado</span>
                <div className="text-2xl font-black text-amber-400">
                  ${totalCostUsd.toFixed(2)} USD
                </div>
                <div className="text-sm font-semibold text-muted-foreground">
                  ~ ${totalCostArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })} ARS
                </div>
              </div>

              <div className="text-xs space-y-2 text-muted-foreground">
                <div className="flex justify-between">
                  <span>Destinatarios:</span>
                  <span className="font-semibold text-foreground">{recipientsCount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tarifa Meta por mensaje:</span>
                  <span className="font-semibold text-foreground">${costPerRecipient} USD</span>
                </div>
                <div className="flex justify-between">
                  <span>Tasa de despacho:</span>
                  <span className="font-semibold text-foreground">80 msgs / seg (Tier 1K)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-300 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-purple-400" />
            <span>
              La facturación de los mensajes de WhatsApp la cobra Meta directamente a la tarjeta de tu cliente mediante Embedded Signup.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
