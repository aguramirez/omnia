'use client';

import React, { useState } from 'react';
import { ShieldAlert, KeyRound, CheckCircle, Clock, ExternalLink } from 'lucide-react';

interface TenantItem {
  id: string;
  name: string;
  slug: string;
  plan: string;
  usersCount: number;
  active: boolean;
  lastSupportDate?: string;
}

const mockTenants: TenantItem[] = [
  {
    id: 't-1',
    name: 'Tienda Urbana Argentina',
    slug: 'tienda-urbana',
    plan: 'Enterprise',
    usersCount: 8,
    active: true,
    lastSupportDate: '24/10/2026',
  },
  {
    id: 't-2',
    name: 'Estudio Jurídico & Asociados',
    slug: 'estudio-juridico',
    plan: 'Pro',
    usersCount: 3,
    active: true,
  },
  {
    id: 't-3',
    name: 'Clínica Dental San Martín',
    slug: 'clinica-san-martin',
    plan: 'Pro',
    usersCount: 4,
    active: true,
  },
];

export default function SuperadminTenantsPage() {
  const [tenants] = useState<TenantItem[]>(mockTenants);
  const [selectedTenant, setSelectedTenant] = useState<TenantItem | null>(null);
  const [ticketId, setTicketId] = useState('');
  const [justification, setJustification] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleStartSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketId || !justification) return;

    setSuccessMsg(
      `Sesión de soporte iniciada para ${selectedTenant?.name}. Token firmado emitido (Validez: 30 minutos). Registro inmutable creado en SuperadminAuditLog.`
    );
    setTimeout(() => {
      setSelectedTenant(null);
      setTicketId('');
      setJustification('');
      setSuccessMsg('');
    }, 4000);
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto w-full space-y-8">
      <div>
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-rose-500" />
          Panel de Superadmin & Auditoría de Acceso
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Acceso controlado y restringido a cuentas de clientes. Toda intervención requiere consentimiento explícito y queda registrada permanentemente.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle className="h-5 w-5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="p-4 border-b border-border bg-muted/30">
          <h3 className="font-semibold text-sm">Cuentas de Clientes (Tenants Activos)</h3>
        </div>

        <div className="divide-y divide-border">
          {tenants.map((tenant) => (
            <div
              key={tenant.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
            >
              <div>
                <h4 className="font-semibold text-sm">{tenant.name}</h4>
                <p className="text-xs text-muted-foreground">
                  slug: <span className="font-mono text-foreground">{tenant.slug}</span> · Plan: {tenant.plan} · {tenant.usersCount} usuarios
                </p>
                {tenant.lastSupportDate && (
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" /> Última intervención técnica autorizada: {tenant.lastSupportDate}
                  </p>
                )}
              </div>

              <button
                onClick={() => setSelectedTenant(tenant)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-colors w-fit"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Solicitar Sesión de Soporte
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Support Impersonation Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center font-bold">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-base">Solicitar Sesión de Soporte Técnico</h3>
                <p className="text-xs text-muted-foreground">Tenant: {selectedTenant.name}</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Por políticas estrictas de privacidad y seguridad multi-tenant, para ingresar a la cuenta de un cliente debes proporcionar el Ticket ID y el motivo técnico. Esta acción se grabará con tu IP y usuario en el log de auditoría.
            </p>

            <form onSubmit={handleStartSession} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Ticket ID o Referencia de Consentimiento *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: TICKET-94812 o Autorización WhatsApp"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-1">
                  Justificación Técnica *
                </label>
                <textarea
                  required
                  placeholder="Describe la intervención autorizada (ej: Corrección de nodo en flujo OpenReply)..."
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  rows={3}
                  className="w-full bg-background border border-border rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTenant(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-muted hover:bg-muted/80 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors"
                >
                  Emitir Token y Acceder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
