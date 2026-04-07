// ---------------------------------------------------------------------------
// treeFlow.tsx — Shared tree-to-ReactFlow utilities used by both App.tsx
// (interactive visualiser) and Docs.tsx (static examples).
// ---------------------------------------------------------------------------

import {
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "@xyflow/react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface InternalNodeData extends Record<string, unknown> {
  symbol: string;
}
export interface LeafNodeData extends Record<string, unknown> {
  kind: string;
  value: string;
  btype: number | null;
  bval: number | null;
}
export interface EpsilonNodeData extends Record<string, unknown> {
  symbol: string;
}

export type TreeJSON =
  | { type: "internal"; symbol: string; children: TreeJSON[] }
  | {
      type: "leaf";
      kind: string;
      value: string;
      btype: number | null;
      bval: number | null;
    }
  | { type: "epsilon"; symbol: string };

// ---------------------------------------------------------------------------
// Custom node components
// ---------------------------------------------------------------------------

export function InternalNode({ data }: NodeProps<Node<InternalNodeData>>) {
  return (
    <div className="rf-node rf-node--internal">
      <Handle type="target" position={Position.Top} />
      <span className="rf-node__label">{data.symbol}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

export function LeafNode({ data }: NodeProps<Node<LeafNodeData>>) {
  const hasBcode = data.btype !== null;
  return (
    <div
      className={`rf-node rf-node--leaf${hasBcode ? "" : " rf-node--syntactic"}`}
    >
      <Handle type="target" position={Position.Top} />
      <span className="rf-node__token-kind">{data.kind}</span>
      <span className="rf-node__token-value">{String(data.value)}</span>
      {hasBcode && (
        <span className="rf-node__bcode">
          ({data.btype}, {data.bval})
        </span>
      )}
    </div>
  );
}

export function EpsilonNode({ data }: NodeProps<Node<EpsilonNodeData>>) {
  return (
    <div className="rf-node rf-node--epsilon">
      <Handle type="target" position={Position.Top} />
      <span className="rf-node__label">ε</span>
      <span className="rf-node__sublabel">{data.symbol}</span>
    </div>
  );
}

export const nodeTypes = {
  internal: InternalNode,
  leaf: LeafNode,
  epsilon: EpsilonNode,
};

// ---------------------------------------------------------------------------
// Top-down tree layout
// ---------------------------------------------------------------------------

const H_GAP = 40;
const V_GAP = 110;

let _uid = 0;
function uid() {
  return String(++_uid);
}

export function treeToFlow(tree: TreeJSON): { nodes: Node[]; edges: Edge[] } {
  _uid = 0;
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  function place(
    t: TreeJSON,
    depth: number,
    parentId: string | null,
  ): { leftX: number; width: number } {
    const id = uid();

    if (t.type === "epsilon") {
      nodes.push({
        id,
        type: "epsilon",
        position: { x: 0, y: depth * V_GAP },
        data: { symbol: t.symbol },
      });
      if (parentId)
        edges.push({ id: `e${parentId}-${id}`, source: parentId, target: id });
      return { leftX: 0, width: 80 };
    }

    if (t.type === "leaf") {
      nodes.push({
        id,
        type: "leaf",
        position: { x: 0, y: depth * V_GAP },
        data: { kind: t.kind, value: t.value, btype: t.btype, bval: t.bval },
      });
      if (parentId)
        edges.push({ id: `e${parentId}-${id}`, source: parentId, target: id });
      return { leftX: 0, width: 120 };
    }

    // internal — save index so we can update position later
    const nodeIdx = nodes.length;
    nodes.push({
      id,
      type: "internal",
      position: { x: 0, y: depth * V_GAP },
      data: { symbol: t.symbol },
    });
    if (parentId)
      edges.push({ id: `e${parentId}-${id}`, source: parentId, target: id });

    const children = t.children ?? [];
    if (children.length === 0) return { leftX: 0, width: 120 };

    const childMeta: {
      startIdx: number;
      endIdx: number;
      leftX: number;
      width: number;
    }[] = [];
    for (const child of children) {
      const startIdx = nodes.length;
      const meta = place(child, depth + 1, id);
      childMeta.push({ startIdx, endIdx: nodes.length, ...meta });
    }

    let cursor = 0;
    const rootXs: number[] = [];
    for (const cm of childMeta) {
      const shift = cursor - cm.leftX;
      for (let i = cm.startIdx; i < cm.endIdx; i++) {
        nodes[i].position = {
          ...nodes[i].position,
          x: nodes[i].position.x + shift,
        };
      }
      rootXs.push(nodes[cm.startIdx].position.x);
      cursor += cm.width + H_GAP;
    }
    cursor -= H_GAP;

    const midX = (rootXs[0] + rootXs[rootXs.length - 1]) / 2;
    nodes[nodeIdx].position = { ...nodes[nodeIdx].position, x: midX };

    return { leftX: rootXs[0], width: cursor };
  }

  place(tree, 0, null);
  return { nodes, edges };
}
