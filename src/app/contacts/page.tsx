'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Sparkles,
  Tag,
  Phone,
  Instagram,
  Video,
  ExternalLink,
  MessageSquare,
  Plus,
  RefreshCw,
  Clock,
  HelpCircle,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  Layers,
  ChevronRight,
  Info,
  Trash2,
  Edit2,
  Sliders,
} from 'lucide-react';

interface ContactItem {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  instagramHandle: string;
  channel: 'WHATSAPP' | 'INSTAGRAM' | 'TIKTOK';
  sourceOrigin: string;
  aiClassificationReason: string;
  lastClassifiedAt: string | null;
  tag: {
    id: string;
    name: string;
    color: string;
    description: string;
  } | null;
  lastMessage: string;
  lastActivityAt: string;
  conversationId: string | null;
}

interface TagRule {
  id: string;
  name: string;
  color: string;
  description: string;
  criteria: string;
  contactsCount: number;
}

export default function ContactsCrmPage() {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [tags, setTags] = useState<TagRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState('');
  const [selectedChannelFilter, setSelectedChannelFilter] = useState('');

  // Estados de modales y acciones
  const [isTagsModalOpen, setIsTagsModalOpen] = useState(false);
  const [isClassifyingAll, setIsClassifyingAll] = useState(false);
  const [classifyingContactId, setClassifyingContactId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Formulario para crear/editar categorías
  const [editingTag, setEditingTag] = useState<TagRule | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#ef4444');
  const [tagDescription, setTagDescription] = useState('');
  const [tagCriteria, setTagCriteria] = useState('');
  const [savingTag, setSavingTag] = useState(false);

  // Cargar contactos
  const fetchContacts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (selectedTagFilter) params.set('tag', selectedTagFilter);

      const res = await fetch(`/api/contacts?${params.toString()}`);
      const data = await res.json();
      if (data.contacts) {
        setContacts(data.contacts);
      }
    } catch (err) {
      console.error('Error al cargar contactos:', err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedTagFilter]);

  // Cargar categorías
  const fetchTags = useCallback(async () => {
    try {
      const res = await fetch('/api/contacts/tags');
      const data = await res.json();
      if (data.tags) {
        setTags(data.tags);
      }
    } catch (err) {
      console.error('Error al cargar tags:', err);
    }
  }, []);

  useEffect(() => {
    fetchContacts();
    fetchTags();
  }, [fetchContacts, fetchTags]);

  // Clasificar un contacto individual con IA
  const handleClassifyContact = async (contactId: string) => {
    setClassifyingContactId(contactId);
    try {
      const res = await fetch('/api/contacts/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactId }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionFeedback(`Contacto clasificado como "${data.classification.tagName}" por la IA`);
        await fetchContacts();
        await fetchTags();
      } else {
        alert(data.error || 'Error al clasificar');
      }
    } catch (err: any) {
      alert(`Error de red: ${err.message}`);
    } finally {
      setClassifyingContactId(null);
      setTimeout(() => setActionFeedback(null), 4000);
    }
  };

  // Clasificar todos los contactos con IA
  const handleClassifyAll = async () => {
    if (!confirm('¿Deseas que el Agente de IA analice los historiales de chat y clasifique a todos tus clientes?')) return;
    setIsClassifyingAll(true);
    try {
      const res = await fetch('/api/contacts/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classifyAll: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionFeedback(data.message || 'Todos los contactos fueron clasificados con IA');
        await fetchContacts();
        await fetchTags();
      } else {
        alert(data.error || 'Error al clasificar');
      }
    } catch (err: any) {
      alert(`Error de red: ${err.message}`);
    } finally {
      setIsClassifyingAll(false);
      setTimeout(() => setActionFeedback(null), 5000);
    }
  };

  // Guardar categoría nueva o editada
  const handleSaveTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;
    setSavingTag(true);

    try {
      const res = await fetch('/api/contacts/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingTag?.id,
          name: tagName.trim(),
          color: tagColor,
          description: tagDescription.trim(),
          criteria: tagCriteria.trim(),
        }),
      });

      if (res.ok) {
        setTagName('');
        setTagDescription('');
        setTagCriteria('');
        setEditingTag(null);
        await fetchTags();
      } else {
        const data = await res.json();
        alert(data.error || 'Error al guardar categoría');
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSavingTag(false);
    }
  };

  const handleDeleteTag = async (tagId: string) => {
    if (!confirm('¿Eliminar esta categoría?')) return;
    try {
      const res = await fetch(`/api/contacts/tags?id=${tagId}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchTags();
        await fetchContacts();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  const startEditTag = (t: TagRule) => {
    setEditingTag(t);
    setTagName(t.name);
    setTagColor(t.color);
    setTagDescription(t.description || '');
    setTagCriteria(t.criteria || '');
  };

  const filteredContacts = contacts.filter((c) => {
    if (selectedChannelFilter && c.channel !== selectedChannelFilter) return false;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-background">
      {/* Cabecera Superior */}
      <div className="border-b border-border bg-card/80 backdrop-blur-md p-4 md:px-8 py-5 flex-shrink-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-xl text-primary">
                <Users className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-black tracking-tight">CRM & Clientes</h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-primary/20 text-primary font-bold">
                {contacts.length} contactos
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Visualiza tus clientes de WhatsApp e Instagram y clasifícalos automáticamente con IA según tus propias reglas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsTagsModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-muted text-foreground flex items-center gap-2 transition-all shadow-sm"
            >
              <Sliders className="h-4 w-4 text-purple-400" />
              <span>Reglas & Categorías IA</span>
            </button>

            <button
              onClick={handleClassifyAll}
              disabled={isClassifyingAll || contacts.length === 0}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white flex items-center gap-2 transition-all shadow-md shadow-pink-900/20 disabled:opacity-50"
            >
              <Sparkles className={`h-4 w-4 ${isClassifyingAll ? 'animate-spin' : ''}`} />
              <span>{isClassifyingAll ? 'Clasificando con IA...' : 'Clasificar Todos con IA'}</span>
            </button>
          </div>
        </div>

        {/* Notificación de acción */}
        {actionFeedback && (
          <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 animate-in fade-in duration-200">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Barra de Filtros */}
        <div className="flex flex-col sm:flex-row items-center gap-3 mt-4 pt-3 border-t border-border/60">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por nombre, teléfono o @usuario de Instagram..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-background border border-border rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-primary text-foreground"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            {/* Filtro por Red Social */}
            <select
              value={selectedChannelFilter}
              onChange={(e) => setSelectedChannelFilter(e.target.value)}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
            >
              <option value="">Todas las Redes</option>
              <option value="WHATSAPP">WhatsApp Cloud</option>
              <option value="INSTAGRAM">Instagram Direct</option>
              <option value="TIKTOK">TikTok</option>
            </select>

            {/* Filtro por Categoría */}
            <select
              value={selectedTagFilter}
              onChange={(e) => setSelectedTagFilter(e.target.value)}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
            >
              <option value="">Todas las Categorías</option>
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.contactsCount})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Contenido Principal: Tabla y Lista de Clientes */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center text-muted-foreground gap-3">
            <RefreshCw className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm">Cargando base de clientes...</p>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-16 px-4">
            <div className="h-16 w-16 mx-auto mb-4 rounded-2xl bg-secondary/60 flex items-center justify-center text-muted-foreground">
              <Users className="h-8 w-8" />
            </div>
            <h3 className="font-bold text-base mb-1">No se encontraron clientes</h3>
            <p className="text-xs text-muted-foreground mb-4">
              {search || selectedTagFilter || selectedChannelFilter
                ? 'No hay contactos que coincidan con los filtros seleccionados.'
                : 'Aún no tienes contactos registrados. Cada vez que alguien comente un reel o escriba por WhatsApp se añadirá automáticamente aquí.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 max-w-6xl mx-auto">
            {filteredContacts.map((contact) => {
              const isClassifying = classifyingContactId === contact.id;

              return (
                <div
                  key={contact.id}
                  className="p-4 rounded-2xl border border-border bg-card/60 hover:bg-card hover:border-primary/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  {/* Datos del Contacto */}
                  <div className="flex items-start gap-3.5 flex-1 min-w-0">
                    <div className="relative flex-shrink-0">
                      <div className="h-12 w-12 rounded-2xl bg-secondary flex items-center justify-center font-bold text-sm text-foreground shadow-sm">
                        {contact.fullName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-card border border-border">
                        {contact.channel === 'WHATSAPP' && <Phone className="h-3 w-3 text-emerald-400" />}
                        {contact.channel === 'INSTAGRAM' && <Instagram className="h-3 w-3 text-pink-400" />}
                        {contact.channel === 'TIKTOK' && <Video className="h-3 w-3 text-sky-400" />}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-bold text-sm text-foreground truncate">
                          {contact.fullName}
                        </h3>

                        {/* Etiqueta / Categoría Asignada */}
                        {contact.tag ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                            style={{
                              backgroundColor: `${contact.tag.color}20`,
                              borderColor: `${contact.tag.color}60`,
                              color: contact.tag.color,
                            }}
                          >
                            <Tag className="h-3 w-3" />
                            {contact.tag.name}
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground border border-border">
                            Sin categoría
                          </span>
                        )}

                        {/* Origen Detectado */}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary/80 text-foreground border border-border flex items-center gap-1">
                          <Layers className="h-2.5 w-2.5 text-primary" />
                          {contact.sourceOrigin}
                        </span>
                      </div>

                      {/* Teléfono o @Instagram */}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                        {contact.phone && <span>📞 {contact.phone}</span>}
                        {contact.instagramHandle && (
                          <span className="text-pink-400 font-medium">@{contact.instagramHandle}</span>
                        )}
                        <span className="text-[10px] text-muted-foreground/70">
                          {new Date(contact.lastActivityAt).toLocaleDateString([], {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      {/* Justificación de la IA para la clasificación */}
                      <div className="p-2.5 rounded-xl bg-secondary/40 border border-border/60 text-xs">
                        <div className="flex items-center gap-1.5 font-semibold text-primary text-[11px] mb-0.5">
                          <Sparkles className="h-3 w-3" />
                          <span>Análisis del Agente IA:</span>
                        </div>
                        <p className="text-muted-foreground italic leading-relaxed text-[11px]">
                          "{contact.aiClassificationReason}"
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Acciones del Contacto */}
                  <div className="flex items-center gap-2 flex-shrink-0 self-end md:self-center">
                    <button
                      onClick={() => handleClassifyContact(contact.id)}
                      disabled={isClassifying}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-purple-500/40 bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 flex items-center gap-1.5 transition-all disabled:opacity-50"
                      title="Analizar conversación y reclasificar con IA"
                    >
                      <Sparkles className={`h-3.5 w-3.5 ${isClassifying ? 'animate-spin' : ''}`} />
                      <span>{isClassifying ? 'Analizando...' : 'Clasificar con IA'}</span>
                    </button>

                    <Link
                      href="/inbox"
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Ver Chat</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal de Gestión de Reglas y Categorías para la IA */}
      {isTagsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-purple-400" />
                  Reglas de Categorización por IA
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Define las categorías de tus clientes y sus descripciones semánticas. La IA usará estas reglas para clasificarlos según el tono de sus conversaciones.
                </p>
              </div>
              <button
                onClick={() => {
                  setIsTagsModalOpen(false);
                  setEditingTag(null);
                }}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Formulario Crear / Editar */}
              <form onSubmit={handleSaveTag} className="p-4 rounded-2xl border border-border bg-secondary/30 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  <span>{editingTag ? 'Editar Categoría' : 'Crear Nueva Categoría'}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-semibold">Nombre de la Categoría *</label>
                    <input
                      type="text"
                      placeholder='Ej: "No quiere nada", "Lead Caliente", "VIP"'
                      value={tagName}
                      onChange={(e) => setTagName(e.target.value)}
                      required
                      className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold">Color Distintivo</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={tagColor}
                        onChange={(e) => setTagColor(e.target.value)}
                        className="h-9 w-9 rounded-xl border border-border bg-background cursor-pointer p-0.5"
                      />
                      <span className="text-xs font-mono text-muted-foreground">{tagColor}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    Descripción / Regla Semántica para la IA *
                  </label>
                  <p className="text-[11px] text-muted-foreground">
                    Explica a la IA qué perfil de cliente representa y qué actitud o patrones buscar en el chat.
                  </p>
                  <textarea
                    rows={3}
                    placeholder='Ej: "Esta categoría corresponde a los usuarios que solo buscan cosas gratis, regatean agresivamente y potencialmente nunca van a comprar."'
                    value={tagDescription}
                    onChange={(e) => setTagDescription(e.target.value)}
                    required
                    className="w-full bg-background border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-primary leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    Criterios Específicos o Palabras de Detección (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder='Ej: "pide muestras gratis, dice que es caro, pide descuentos sin motivo"'
                    value={tagCriteria}
                    onChange={(e) => setTagCriteria(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  {editingTag && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTag(null);
                        setTagName('');
                        setTagDescription('');
                        setTagCriteria('');
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium text-muted-foreground hover:bg-secondary"
                    >
                      Cancelar Edición
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingTag || !tagName.trim() || !tagDescription.trim()}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
                  >
                    {savingTag ? 'Guardando...' : editingTag ? 'Guardar Cambios' : 'Crear Categoría'}
                  </button>
                </div>
              </form>

              {/* Lista de Categorías Existentes */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Categorías Activas ({tags.length})
                </h4>

                <div className="space-y-2">
                  {tags.map((t) => (
                    <div
                      key={t.id}
                      className="p-3.5 rounded-2xl border border-border bg-card flex items-start justify-between gap-3 hover:border-border/80 transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="h-3 w-3 rounded-full flex-shrink-0"
                            style={{ backgroundColor: t.color }}
                          />
                          <h5 className="font-bold text-xs text-foreground">{t.name}</h5>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                            {t.contactsCount} clientes
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {t.description || 'Sin descripción semántica'}
                        </p>
                        {t.criteria && (
                          <p className="text-[11px] text-muted-foreground/70 mt-1">
                            <strong>Criterios:</strong> {t.criteria}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => startEditTag(t)}
                          className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary"
                          title="Editar"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTag(t.id)}
                          className="p-1.5 text-muted-foreground hover:text-rose-400 rounded-lg hover:bg-rose-500/10"
                          title="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-border bg-secondary/20 flex justify-end">
              <button
                onClick={() => {
                  setIsTagsModalOpen(false);
                  setEditingTag(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground"
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
