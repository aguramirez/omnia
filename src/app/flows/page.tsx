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
import { GitBranch, Play, Save, Plus, Zap, MessageSquare, Bot } from 'lucide-react';

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: '🎯 Disparador: Comentario en Reel ("INFO")' },
    position: { x: 250, y: 50 },
    style: {
      background: '#0f172a',
      color: '#38bdf8',
      border: '1px solid #38bdf8',
      borderRadius: '12px',
      padding: '12px',
      fontWeight: 'bold',
    },
  },
  {
    id: '2',
    data: { label: '⚡ Acción: Enviar DM Privado con Enlace' },
    position: { x: 250, y: 180 },
    style: {
      background: '#0f172a',
      color: '#a855f7',
      border: '1px solid #a855f7',
      borderRadius: '12px',
      padding: '12px',
    },
  },
  {
    id: '3',
    data: { label: '🤖 Agente IA: Consulta Catálogo y Asignar Tag' },
    position: { x: 250, y: 310 },
    style: {
      background: '#0f172a',
      color: '#34d399',
      border: '1px solid #34d399',
      borderRadius: '12px',
      padding: '12px',
    },
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e2-3', source: '2', target: '3', animated: true },
];

export default function FlowsPage() {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);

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

  return (
    <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] md:h-screen">
      {/* Action Header */}
      <div className="h-16 px-6 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center font-bold">
            <GitBranch className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-sm">Flujo de Crecimiento: OpenReply Instagram</h2>
            <p className="text-xs text-muted-foreground">Disparador automático para Reels y DMs</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const newNode: Node = {
                id: `${nodes.length + 1}`,
                data: { label: `Nuevo Paso ${nodes.length + 1}` },
                position: { x: 250, y: 100 + nodes.length * 80 },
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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" /> Agregar Nodo
          </button>
          <button className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
            <Save className="h-3.5 w-3.5" /> Guardar Flujo
          </button>
        </div>
      </div>

      {/* React Flow Canvas */}
      <div className="flex-1 bg-slate-950">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <Background color="#334155" gap={16} />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}
