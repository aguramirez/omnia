'use client';

import React, { useState, useCallback } from 'react';
import {
  ReactFlow,
  Controls,
  Background,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Node,
  Edge,
  OnNodesChange,
  OnEdgesChange,
  OnConnect,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  GitBranch,
  Play,
  Save,
  Plus,
  Zap,
  MessageSquare,
  Bot,
  Instagram,
  CheckCircle2,
  Layers,
  Sparkles,
} from 'lucide-react';

const omnichannelFlowNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: '🎯 Disparador: Comentario en Instagram ("INFO") o WhatsApp ("HOLA")' },
    position: { x: 300, y: 30 },
    style: {
      background: '#090d16',
      color: '#ec4899',
      border: '2px solid #ec4899',
      borderRadius: '14px',
      padding: '14px',
      fontWeight: 'bold',
      boxShadow: '0 0 20px rgba(236, 72, 153, 0.2)',
    },
  },
  {
    id: '2',
    data: { label: '🔘 Mensaje Interactivo con Botones:\n• [🌐 Desarrollo Web]\n• [⚡ Automatización & Bots]\n• [📞 Reservar Llamada]' },
    position: { x: 300, y: 160 },
    style: {
      background: '#0f172a',
      color: '#a855f7',
      border: '1px solid #a855f7',
      borderRadius: '14px',
      padding: '14px',
      textAlign: 'left',
    },
  },
  {
    id: '3a',
    data: { label: '🌐 Rama Web: Enviar Portafolio Vercel con Casos de Éxito' },
    position: { x: 50, y: 320 },
    style: {
      background: '#0f172a',
      color: '#38bdf8',
      border: '1px solid #38bdf8',
      borderRadius: '12px',
      padding: '12px',
    },
  },
  {
    id: '3b',
    data: { label: '⚡ Rama Bots: Video Demo de Omnia + Repositorio GitHub' },
    position: { x: 320, y: 320 },
    style: {
      background: '#0f172a',
      color: '#f59e0b',
      border: '1px solid #f59e0b',
      borderRadius: '12px',
      padding: '12px',
    },
  },
  {
    id: '3c',
    data: { label: '🤖 Agente IA (Gemini): Calificar Lead & Agendar Turno en Calendario' },
    position: { x: 580, y: 320 },
    style: {
      background: '#0f172a',
      color: '#10b981',
      border: '2px solid #10b981',
      borderRadius: '12px',
      padding: '12px',
      fontWeight: 'bold',
      boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)',
    },
  },
  {
    id: '4',
    data: { label: '🏷️ CRM: Asignar Tag #LeadCalificado y Notificar a Bandeja Unificada' },
    position: { x: 450, y: 460 },
    style: {
      background: '#0f172a',
      color: '#cbd5e1',
      border: '1px solid #475569',
      borderRadius: '12px',
      padding: '12px',
    },
  },
];

const omnichannelFlowEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#ec4899', strokeWidth: 2 } },
  { id: 'e2-3a', source: '2', target: '3a', animated: true, label: 'Opción Web' },
  { id: 'e2-3b', source: '2', target: '3b', animated: true, label: 'Opción Bots' },
  { id: 'e2-3c', source: '2', target: '3c', animated: true, label: 'Opción Llamada', style: { stroke: '#10b981' } },
  { id: 'e3c-4', source: '3c', target: '4', animated: true },
];

export default function FlowsPage() {
  const [nodes, setNodes] = useState<Node[]>(omnichannelFlowNodes);
  const [edges, setEdges] = useState<Edge[]>(omnichannelFlowEdges);
  const [saved, setSaved] = useState(false);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect: OnConnect = useCallback(
    (connection) => setEdges((eds) => addEdge(connection, eds)),
    []
  );

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] md:h-screen">
      {/* Action Header */}
      <div className="h-16 px-6 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold">
            <GitBranch className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-sm text-foreground">
                Editor Visual de Flujos Omnicanal & Árboles de Decisión
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Instagram + WhatsApp + IA
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Conectá disparadores de comentarios o mensajes con botones interactivos, ramas y agentes autónomos.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const newNode: Node = {
                id: `${nodes.length + 1}`,
                data: { label: `🤖 Nuevo Nodo de Acción ${nodes.length + 1}` },
                position: { x: 300, y: 100 + nodes.length * 60 },
                style: {
                  background: '#0f172a',
                  color: '#e2e8f0',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  padding: '12px',
                },
              };
              setNodes((nds) => [...nds, newNode]);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 text-foreground transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar Nodo
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-md transition-all"
          >
            {saved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> Guardado
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" /> Guardar Flujo
              </>
            )}
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 bg-slate-950 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <Background color="#334155" gap={20} />
          <Controls />
        </ReactFlow>

        {/* Floating Help Banner */}
        <div className="absolute bottom-6 right-6 max-w-sm p-4 rounded-xl bg-card/90 backdrop-blur-md border border-border shadow-2xl text-xs space-y-1.5 pointer-events-none">
          <p className="font-semibold text-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-pink-400" /> ¿Cómo funciona el flujo completo?
          </p>
          <p className="text-muted-foreground leading-relaxed">
            OpenReply inicia la conversación al comentar un Reel. Desde ese momento, Meta habilita la mensajería privada bidireccional donde este flujo envía tarjetas interactivas con botones, deriva por ramas y activa el agente IA.
          </p>
        </div>
      </div>
    </div>
  );
}
