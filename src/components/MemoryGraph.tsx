import React, { useState, useEffect } from "react";
import { GraphNode, GraphEdge } from "../types";
import { Network, Database, RefreshCw, Zap, Award } from "lucide-react";

interface MemoryGraphProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  onNodeClick?: (nodeId: string) => void;
  activeSearchPath?: string[]; // IDs of nodes traversed during search
  isDark: boolean;
}

export const MemoryGraph: React.FC<MemoryGraphProps> = ({
  nodes,
  edges,
  onNodeClick,
  activeSearchPath = [],
  isDark,
}) => {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  // Distribute nodes in a beautiful circular or force-directed radial pattern
  useEffect(() => {
    const width = 600;
    const height = 350;
    const centerX = width / 2;
    const centerY = height / 2;
    const newPositions: Record<string, { x: number; y: number }> = {};

    if (nodes.length === 0) return;

    if (nodes.length === 1) {
      newPositions[nodes[0].id] = { x: centerX, y: centerY };
    } else {
      // Let's place the first node (often the primary person/event) in the center, or space them out
      nodes.forEach((node, idx) => {
        if (idx === 0) {
          // Central anchor
          newPositions[node.id] = { x: centerX, y: centerY };
        } else {
          // Radial distribution
          const angle = ((idx - 1) * 2 * Math.PI) / (nodes.length - 1);
          const radius = Math.min(width, height) * 0.35 + (idx % 2 === 0 ? 15 : -15);
          newPositions[node.id] = {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle),
          };
        }
      });
    }

    setPositions(newPositions);
  }, [nodes]);

  // Node type category styles
  const getNodeColor = (type: string, isTraversed: boolean) => {
    if (isTraversed) {
      return {
        bg: "bg-amber-500",
        border: "border-amber-300 ring-4 ring-amber-400/30",
        text: "text-amber-500",
        glow: "rgba(245, 158, 11, 0.5)",
      };
    }

    switch (type.toLowerCase()) {
      case "person":
        return {
          bg: "bg-indigo-600 dark:bg-indigo-500",
          border: "border-indigo-400 ring-2 ring-indigo-500/20",
          text: "text-indigo-600 dark:text-indigo-400",
          glow: "rgba(99, 102, 241, 0.4)",
        };
      case "location":
        return {
          bg: "bg-emerald-600 dark:bg-emerald-500",
          border: "border-emerald-400 ring-2 ring-emerald-500/20",
          text: "text-emerald-600 dark:text-emerald-400",
          glow: "rgba(16, 185, 129, 0.4)",
        };
      case "event":
        return {
          bg: "bg-rose-600 dark:bg-rose-500",
          border: "border-rose-400 ring-2 ring-rose-500/20",
          text: "text-rose-600 dark:text-rose-400",
          glow: "rgba(244, 63, 94, 0.4)",
        };
      case "preference":
        return {
          bg: "bg-purple-600 dark:bg-purple-500",
          border: "border-purple-400 ring-2 ring-purple-500/20",
          text: "text-purple-600 dark:text-purple-400",
          glow: "rgba(168, 85, 247, 0.4)",
        };
      case "date":
        return {
          bg: "bg-amber-600 dark:bg-amber-500",
          border: "border-amber-400 ring-2 ring-amber-500/20",
          text: "text-amber-600 dark:text-amber-400",
          glow: "rgba(245, 158, 11, 0.4)",
        };
      default:
        return {
          bg: "bg-cyan-600 dark:bg-cyan-500",
          border: "border-cyan-400 ring-2 ring-cyan-500/20",
          text: "text-cyan-600 dark:text-cyan-400",
          glow: "rgba(6, 182, 212, 0.4)",
        };
    }
  };

  const handleNodeSelect = (nodeId: string) => {
    setSelectedNode(nodeId === selectedNode ? null : nodeId);
    if (onNodeClick) {
      onNodeClick(nodeId);
    }
  };

  return (
    <div className="relative w-full rounded-2xl border border-gray-200/80 dark:border-gray-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md p-4 overflow-hidden shadow-lg transition-all duration-300">
      <div className="absolute top-3 left-4 flex items-center gap-2">
        <Network className="w-5 h-5 text-indigo-500 animate-pulse" />
        <span className="text-sm font-semibold tracking-wide text-gray-800 dark:text-gray-100">
          Knowledge Schema Map
        </span>
      </div>

      <div className="absolute top-3 right-4 flex items-center gap-3 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 inline-block"></span>
          <span>Entity</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
          <span>Location</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
          <span>Preferences</span>
        </div>
      </div>

      <div className="w-full flex justify-center mt-6">
        {nodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[280px] text-center px-4">
            <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-950/40 flex items-center justify-center mb-3">
              <Database className="w-6 h-6 text-indigo-500" />
            </div>
            <p className="text-sm text-gray-500 max-w-sm">
              Input facts to dynamically generate the graph-vector Cognee database schema in real-time.
            </p>
          </div>
        ) : (
          <div className="relative w-full h-[320px]">
            <svg className="w-full h-full" viewBox="0 0 600 350">
              {/* Definitions for arrow markers */}
              <defs>
                <marker
                  id="arrow"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={isDark ? "#475569" : "#cbd5e1"} />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="18"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#f59e0b" />
                </marker>
              </defs>

              {/* Render relationship links (edges) */}
              {edges.map((edge, idx) => {
                const sourcePos = positions[edge.source];
                const targetPos = positions[edge.target];

                if (!sourcePos || !targetPos) return null;

                const isActive =
                  activeSearchPath.includes(edge.source) &&
                  activeSearchPath.includes(edge.target);

                const isHighlighted =
                  selectedNode === edge.source || selectedNode === edge.target;

                return (
                  <g key={`edge-${idx}`}>
                    {/* Background thicker interaction line */}
                    <line
                      x1={sourcePos.x}
                      y1={sourcePos.y}
                      x2={targetPos.x}
                      y2={targetPos.y}
                      stroke="transparent"
                      strokeWidth={10}
                      className="cursor-pointer"
                    />

                    {/* Actual line */}
                    <line
                      x1={sourcePos.x}
                      y1={sourcePos.y}
                      x2={targetPos.x}
                      y2={targetPos.y}
                      stroke={
                        isActive
                          ? "#f59e0b"
                          : isHighlighted
                          ? "#6366f1"
                          : isDark
                          ? "#334155"
                          : "#e2e8f0"
                      }
                      strokeWidth={isActive ? 2.5 : isHighlighted ? 2 : 1.5}
                      strokeDasharray={isActive ? "none" : isHighlighted ? "4,4" : "none"}
                      markerEnd={isActive ? "url(#arrow-active)" : "url(#arrow)"}
                      className="transition-all duration-300"
                    />

                    {/* Glowing memory flow dashes for Cognee active lookup */}
                    {isActive && (
                      <line
                        x1={sourcePos.x}
                        y1={sourcePos.y}
                        x2={targetPos.x}
                        y2={targetPos.y}
                        stroke="#fbbf24"
                        strokeWidth={3}
                        strokeDasharray="8 12"
                        className="animate-[dash_1.5s_linear_infinite]"
                      />
                    )}

                    {/* Text Label on edge */}
                    <g
                      transform={`translate(${(sourcePos.x + targetPos.x) / 2}, ${
                        (sourcePos.y + targetPos.y) / 2 - 4
                      })`}
                    >
                      <rect
                        x="-35"
                        y="-8"
                        width="70"
                        height="16"
                        rx="3"
                        fill={isDark ? "#1e293b" : "#ffffff"}
                        stroke={isDark ? "#334155" : "#f1f5f9"}
                        strokeWidth="1"
                      />
                      <text
                        className="text-[9px] font-medium text-center"
                        fill={isActive ? "#f59e0b" : isDark ? "#94a3b8" : "#64748b"}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {edge.relation}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Render nodes */}
              {nodes.map((node) => {
                const pos = positions[node.id];
                if (!pos) return null;

                const isTraversed = activeSearchPath.includes(node.id);
                const isHighlighted = selectedNode === node.id;
                const colors = getNodeColor(node.type, isTraversed);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => handleNodeSelect(node.id)}
                    className="cursor-pointer group"
                  >
                    {/* Glow Filter ring */}
                    <circle
                      r={isHighlighted ? 22 : 18}
                      fill="transparent"
                      stroke={colors.glow}
                      strokeWidth={6}
                      className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    />

                    {/* Core node circle */}
                    <circle
                      r={isHighlighted ? 15 : 12}
                      className={`${colors.bg} ${colors.border} transition-all duration-300`}
                    />

                    {/* Visual icon marker or index inside node */}
                    <text
                      fill="#ffffff"
                      fontSize="9px"
                      fontWeight="bold"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {node.type.substring(0, 1).toUpperCase()}
                    </text>

                    {/* Text labels below node */}
                    <g transform="translate(0, 26)">
                      {/* Background protective box for readability */}
                      <rect
                        x="-45"
                        y="-10"
                        width="90"
                        height="18"
                        rx="4"
                        fill={isDark ? "#0f172a" : "#ffffff"}
                        fillOpacity="0.85"
                        className="stroke-gray-200 dark:stroke-slate-800"
                        strokeWidth={0.5}
                      />
                      <text
                        className="text-[10px] font-semibold"
                        fill={isDark ? "#f1f5f9" : "#1e293b"}
                        textAnchor="middle"
                      >
                        {node.label}
                      </text>
                    </g>

                    {/* Small category tag */}
                    {isHighlighted && (
                      <g transform="translate(0, -22)">
                        <rect
                          x="-30"
                          y="-8"
                          width="60"
                          height="14"
                          rx="3"
                          fill="#4f46e5"
                        />
                        <text
                          fill="#ffffff"
                          fontSize="8px"
                          fontWeight="bold"
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          {node.type}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Styled animation keyframe inject */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -20;
          }
        }
      `}</style>
    </div>
  );
};
