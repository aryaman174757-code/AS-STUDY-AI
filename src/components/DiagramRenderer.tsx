import React, { useState } from 'react';
import { DiagramItem } from '../types/study';
import { GitBranch, Info, Move, Zap } from 'lucide-react';
import { motion } from 'motion/react';

interface DiagramRendererProps {
  diagrams: DiagramItem[];
}

export const DiagramRenderer: React.FC<DiagramRendererProps> = ({ diagrams }) => {
  const [selectedNode, setSelectedNode] = useState<{ id: string; label: string } | null>(null);
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);

  if (!diagrams || diagrams.length === 0) return null;

  return (
    <div id="diagram-engine-container" className="my-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
            <GitBranch className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Vector Diagram Engine v2.0</h4>
            <p className="text-xs text-slate-500">Interactive SVG Synthesizer & Concept Graphics</p>
          </div>
        </div>
        <span className="text-[10px] font-mono px-2 py-0.5 bg-white text-slate-500 rounded border border-slate-200">SVG Output</span>
      </div>

      <div className="p-4 space-y-6">
        {diagrams.map((diag) => (
          <div key={diag.id} className="space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-indigo-700 uppercase tracking-wider">{diag.title}</h5>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-full font-bold capitalize">
                {diag.type} Map
              </span>
            </div>

            {/* Interactive SVG Canvas Area */}
            <div className="relative w-full aspect-[16/9] bg-slate-50 border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center p-2 group">
              <div className="absolute top-2 left-2 flex items-center gap-1.5 text-[10px] text-slate-500 bg-white px-2 py-1 rounded border border-slate-200 shadow-sm">
                <Info className="w-3 h-3 text-indigo-600" />
                <span>Hover nodes for logic flow. Click for explanation.</span>
              </div>

              <svg viewBox="0 0 100 100" className="w-full h-full max-w-2xl select-none">
                {/* Draw Connection Edges */}
                {diag.edges.map((edge, index) => {
                  const fromNode = diag.nodes.find(n => n.id === edge.from);
                  const toNode = diag.nodes.find(n => n.id === edge.to);
                  if (!fromNode || !toNode) return null;

                  const isActive = hoverNodeId === fromNode.id || hoverNodeId === toNode.id;

                  // Simple straight line or curved edge calculations
                  const x1 = fromNode.x;
                  const y1 = fromNode.y;
                  const x2 = toNode.x;
                  const y2 = toNode.y;

                  // Compute visual arrow offset so it does not hide inside the node
                  const angle = Math.atan2(y2 - y1, x2 - x1);
                  const radiusOffset = 8; // Offset from node edge
                  const sx = x1 + radiusOffset * Math.cos(angle);
                  const sy = y1 + radiusOffset * Math.sin(angle);
                  const ex = x2 - radiusOffset * Math.cos(angle);
                  const ey = y2 - radiusOffset * Math.sin(angle);

                  // Calculate manual arrowhead polygon points to avoid html2canvas marker crash
                  const arrowLength = 2.5;
                  const backAngle = angle + Math.PI;
                  const ax = ex;
                  const ay = ey;
                  const lx = ex + arrowLength * Math.cos(backAngle + 0.35);
                  const ly = ey + arrowLength * Math.sin(backAngle + 0.35);
                  const rx = ex + arrowLength * Math.cos(backAngle - 0.35);
                  const ry = ey + arrowLength * Math.sin(backAngle - 0.35);
                  const arrowPoints = `${ax},${ay} ${lx},${ly} ${rx},${ry}`;

                  return (
                    <g key={index}>
                      <line
                        x1={sx}
                        y1={sy}
                        x2={ex}
                        y2={ey}
                        stroke={isActive ? "#4f46e5" : "#94a3b8"}
                        strokeWidth={isActive ? "0.8" : "0.4"}
                        strokeDasharray={diag.type === 'concept' ? "1,1" : "none"}
                        className="transition duration-300"
                      />
                      <polygon
                        points={arrowPoints}
                        fill={isActive ? "#4f46e5" : "#94a3b8"}
                        className="transition duration-300"
                      />
                      {edge.label && (
                        <text
                          x={(x1 + x2) / 2}
                          y={(y1 + y2) / 2 - 2}
                          fill={isActive ? "#4f46e5" : "#64748b"}
                          fontSize="2"
                          textAnchor="middle"
                          className="font-mono transition duration-300 font-bold"
                        >
                          {edge.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Draw Diagram Nodes */}
                {diag.nodes.map((node) => {
                  const isHovered = hoverNodeId === node.id;
                  const isSelected = selectedNode?.id === node.id;

                  return (
                    <g
                      key={node.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverNodeId(node.id)}
                      onMouseLeave={() => setHoverNodeId(null)}
                      onClick={() => setSelectedNode({ id: node.id, label: node.label })}
                    >
                      {/* Node Pulse Shadow */}
                      {isHovered && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="6.5"
                          fill="none"
                          stroke="#6366f1"
                          strokeWidth="0.5"
                          opacity="0.5"
                        />
                      )}

                      {/* Node Shape */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="5.5"
                        fill={isSelected ? "#4f46e5" : isHovered ? "#e0e7ff" : "#ffffff"}
                        stroke={isSelected ? "#4338ca" : isHovered ? "#6366f1" : "#cbd5e1"}
                        strokeWidth={isSelected ? "1" : "0.6"}
                        className="transition duration-200"
                      />

                      {/* Node Icon Accent Dot */}
                      <circle
                        cx={node.x}
                        cy={node.y - 3}
                        r="0.8"
                        fill={isSelected ? "#ffffff" : "#4f46e5"}
                      />

                      {/* Node Label Text */}
                      <text
                        x={node.x}
                        y={node.y + 1}
                        fill={isSelected ? "#ffffff" : isHovered ? "#1e293b" : "#334155"}
                        fontSize="2.2"
                        fontWeight="700"
                        textAnchor="middle"
                        className="pointer-events-none transition duration-200 font-sans select-none"
                      >
                        {node.label.length > 14 ? node.label.slice(0, 12) + ".." : node.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Clicked Node Detailed Explain Card */}
            {selectedNode && (
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex items-start gap-2.5 animate-fadeIn shadow-sm">
                <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <span className="text-xs font-bold text-indigo-900">{selectedNode.label}</span>
                  <p className="text-xs text-slate-600 leading-relaxed select-text">
                    This component represents a critical milestone in the active pipeline. Hover adjacent connected branches to track logic streams and trigger dependent child events in the study context.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="text-xs text-indigo-600 hover:text-indigo-800 ml-auto shrink-0 font-bold cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
