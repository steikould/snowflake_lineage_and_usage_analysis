import { useRef, useEffect, useState } from "react";
import { LineageNode, LineageEdge } from "@/lib/mock-detail-data";

const levelColors: Record<number, { bg: string; border: string; text: string }> = {
  [-3]: { bg: "#fef3c7", border: "#f59e0b", text: "#92400e" },
  [-2]: { bg: "#e0f2fe", border: "#0ea5e9", text: "#0c4a6e" },
  [-1]: { bg: "#ede9fe", border: "#8b5cf6", text: "#5b21b6" },
  0: { bg: "#dcfce7", border: "#22c55e", text: "#166534" },
  1: { bg: "#fce7f3", border: "#ec4899", text: "#9d174d" },
};

const levelLabels: Record<number, string> = {
  [-3]: "Sources",
  [-2]: "Staging",
  [-1]: "Intermediate",
  0: "Current",
  1: "Downstream",
};

function getColor(level: number) {
  return levelColors[level] || levelColors[0]!;
}

export default function LineageGraph({
  nodes,
  edges,
  currentObject,
  onNodeClick,
}: {
  nodes: LineageNode[];
  edges: LineageEdge[];
  currentObject: string;
  onNodeClick?: (node: LineageNode) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  // Layout: group by level, position nodes
  const levels = Array.from(new Set(nodes.map((n) => n.level))).sort((a, b) => a - b);

  const nodeWidth = 180;
  const nodeHeight = 52;
  const levelGap = 220;
  const nodeGap = 20;
  const paddingX = 40;
  const paddingY = 60;

  // Compute positions
  const nodePositions = new Map<string, { x: number; y: number }>();
  const maxNodesInLevel = Math.max(...levels.map((l) => nodes.filter((n) => n.level === l).length));
  const svgWidth = levels.length * levelGap + paddingX * 2;
  const svgHeight = maxNodesInLevel * (nodeHeight + nodeGap) + paddingY * 2;

  levels.forEach((level, li) => {
    const levelNodes = nodes.filter((n) => n.level === level);
    const totalHeight = levelNodes.length * (nodeHeight + nodeGap) - nodeGap;
    const startY = (svgHeight - totalHeight) / 2;

    levelNodes.forEach((node, ni) => {
      nodePositions.set(node.id, {
        x: paddingX + li * levelGap,
        y: startY + ni * (nodeHeight + nodeGap),
      });
    });
  });

  // Draw edges as curved paths
  function getEdgePath(sourceId: string, targetId: string): string {
    const s = nodePositions.get(sourceId);
    const t = nodePositions.get(targetId);
    if (!s || !t) return "";
    const sx = s.x + nodeWidth;
    const sy = s.y + nodeHeight / 2;
    const tx = t.x;
    const ty = t.y + nodeHeight / 2;
    const midX = (sx + tx) / 2;
    return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Lineage Graph</h3>
          <p className="text-xs text-gray-400 mt-0.5">Click any node to navigate to its detail page</p>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-3">
          {levels.map((level) => {
            const color = getColor(level);
            return (
              <div key={level} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded" style={{ backgroundColor: color.bg, border: `1.5px solid ${color.border}` }} />
                <span className="text-[10px] text-gray-400">{levelLabels[level] || `Level ${level}`}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-100 bg-gray-50">
        <svg
          ref={svgRef}
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="min-w-full"
        >
          {/* Edges */}
          {edges.map((edge, i) => {
            const isHighlighted = hoveredNode === edge.source || hoveredNode === edge.target;
            return (
              <path
                key={i}
                d={getEdgePath(edge.source, edge.target)}
                fill="none"
                stroke={isHighlighted ? "#6366f1" : "#cbd5e1"}
                strokeWidth={isHighlighted ? 2 : 1.5}
                strokeDasharray={isHighlighted ? "none" : "none"}
                opacity={hoveredNode && !isHighlighted ? 0.2 : 1}
                className="transition-all duration-200"
              />
            );
          })}

          {/* Arrow markers on edges */}
          {edges.map((edge, i) => {
            const t = nodePositions.get(edge.target);
            if (!t) return null;
            const isHighlighted = hoveredNode === edge.source || hoveredNode === edge.target;
            return (
              <polygon
                key={`arrow-${i}`}
                points={`${t.x - 8},${t.y + nodeHeight / 2 - 4} ${t.x},${t.y + nodeHeight / 2} ${t.x - 8},${t.y + nodeHeight / 2 + 4}`}
                fill={isHighlighted ? "#6366f1" : "#cbd5e1"}
                opacity={hoveredNode && !isHighlighted ? 0.2 : 1}
                className="transition-all duration-200"
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const pos = nodePositions.get(node.id);
            if (!pos) return null;
            const color = getColor(node.level);
            const isCurrent = node.id === currentObject;
            const isHovered = hoveredNode === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${pos.x}, ${pos.y})`}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={() => onNodeClick?.(node)}
              >
                <rect
                  width={nodeWidth}
                  height={nodeHeight}
                  rx={10}
                  fill={color.bg}
                  stroke={isCurrent ? "#22c55e" : isHovered ? "#6366f1" : color.border}
                  strokeWidth={isCurrent ? 3 : isHovered ? 2 : 1.5}
                  className="transition-all duration-200"
                />
                <text
                  x={12}
                  y={22}
                  fontSize={12}
                  fontWeight={600}
                  fill={color.text}
                >
                  {node.name.length > 20 ? node.name.slice(0, 18) + "..." : node.name}
                </text>
                <text
                  x={12}
                  y={38}
                  fontSize={10}
                  fill={color.text}
                  opacity={0.6}
                >
                  {node.database}.{node.schema}
                </text>
                {/* Type badge */}
                <rect x={nodeWidth - 30} y={8} width={20} height={16} rx={4} fill={color.border} opacity={0.2} />
                <text x={nodeWidth - 25} y={20} fontSize={9} fontWeight={700} fill={color.text}>
                  {node.type === "SOURCE" ? "S" : node.type === "VIEW" ? "V" : "T"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
