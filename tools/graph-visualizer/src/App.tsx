import { useCallback, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  getNodesBounds,
  getViewportForBounds,
  type Node,
  type Edge,
  type Connection,
  Handle,
  Position,
  type NodeProps,
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";
import "@xyflow/react/dist/style.css";
import "./App.css";
import Docs from "./Docs";

// ---------------------------------------------------------------------------
// Tree node data types (mirror Python tree.py serialisation)
// ---------------------------------------------------------------------------
interface InternalNodeData extends Record<string, unknown> {
  symbol: string;
}
interface LeafNodeData extends Record<string, unknown> {
  kind: string;
  value: string;
  btype: number | null;
  bval: number | null;
}
interface EpsilonNodeData extends Record<string, unknown> {
  symbol: string;
}

type TreeJSON =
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
function InternalNode({ data }: NodeProps<Node<InternalNodeData>>) {
  return (
    <div className="rf-node rf-node--internal">
      <Handle type="target" position={Position.Top} />
      <span className="rf-node__label">{data.symbol}</span>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function LeafNode({ data }: NodeProps<Node<LeafNodeData>>) {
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

function EpsilonNode({ data }: NodeProps<Node<EpsilonNodeData>>) {
  return (
    <div className="rf-node rf-node--epsilon">
      <Handle type="target" position={Position.Top} />
      <span className="rf-node__label">ε</span>
      <span className="rf-node__sublabel">{data.symbol}</span>
    </div>
  );
}

const nodeTypes = {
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

function treeToFlow(tree: TreeJSON): { nodes: Node[]; edges: Edge[] } {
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

    // recursively place children, then pack them left-to-right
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

    // centre parent over children
    const midX = (rootXs[0] + rootXs[rootXs.length - 1]) / 2;
    nodes[nodeIdx].position = { ...nodes[nodeIdx].position, x: midX };

    return { leftX: rootXs[0], width: cursor };
  }

  place(tree, 0, null);
  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------
const PLACEHOLDER = `Paste JSON from:\n  uv run main.py --dump-tree examples/print1-10.bas`;

function download(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export default function App() {
  const [jsonText, setJsonText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"png" | "svg" | null>(null);
  const [tab, setTab] = useState<"tree" | "docs">("tree");
  const [isDark, setIsDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const docsRef = useRef<HTMLDivElement>(null);

  function toggleTheme() {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.setAttribute(
        "data-theme",
        next ? "dark" : "light",
      );
      return next;
    });
  }

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  async function handleExportDocs() {
    const el = docsRef.current;
    if (!el) return;
    setExporting("svg");
    try {
      const url = await toSvg(el, {
        cacheBust: true,
        backgroundColor: "var(--bg)",
      });
      download(url, "retro-basic-grammar.svg");
    } finally {
      setExporting(null);
    }
  }

  async function handleExport(format: "png" | "svg") {
    const viewportEl = canvasRef.current?.querySelector<HTMLElement>(
      ".react-flow__viewport",
    );
    if (!viewportEl || nodes.length === 0) return;
    setExporting(format);
    try {
      // Compute a transform that fits every node (visible or not) into the export canvas.
      const EXPORT_W = 2400;
      const EXPORT_H = 1600;
      const bounds = getNodesBounds(nodes);
      const { x, y, zoom } = getViewportForBounds(
        bounds,
        EXPORT_W,
        EXPORT_H,
        0.05,
        2,
        0.12,
      );
      const sharedOpts = {
        cacheBust: true,
        width: EXPORT_W,
        height: EXPORT_H,
        // Override the viewport transform so all nodes land inside the canvas.
        style: {
          width: `${EXPORT_W}px`,
          height: `${EXPORT_H}px`,
          transform: `translate(${x}px, ${y}px) scale(${zoom})`,
        },
      };
      if (format === "png") {
        const url = await toPng(viewportEl, { ...sharedOpts, pixelRatio: 2 });
        download(url, "parse-tree.png");
      } else {
        const url = await toSvg(viewportEl, sharedOpts);
        download(url, "parse-tree.svg");
      }
    } finally {
      setExporting(null);
    }
  }

  function handleVisualize() {
    setError(null);
    let parsed: TreeJSON;
    try {
      parsed = JSON.parse(jsonText) as TreeJSON;
    } catch {
      setError(
        "Invalid JSON – paste the output of: uv run main.py --dump-tree <file.bas>",
      );
      return;
    }
    const { nodes: n, edges: e } = treeToFlow(parsed);
    setNodes(n);
    setEdges(e);
  }

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar__header">
          <h1 className="sidebar__title">
            {tab === "tree" ? "Parse Tree Visualizer" : "Grammar Reference"}
          </h1>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? "☀️" : "🌙"}
          </button>
        </div>
        <div className="sidebar__tabs">
          <button
            className={`tab-btn${tab === "tree" ? " tab-btn--active" : ""}`}
            onClick={() => setTab("tree")}
          >
            Tree
          </button>
          <button
            className={`tab-btn${tab === "docs" ? " tab-btn--active" : ""}`}
            onClick={() => setTab("docs")}
          >
            Docs
          </button>
        </div>
        {tab === "tree" && (
          <>
            <p className="sidebar__hint">
              Generate JSON with:
              <br />
              <code>uv run main.py --dump-tree &lt;file.bas&gt;</code>
            </p>
            <textarea
              className="sidebar__textarea"
              placeholder={PLACEHOLDER}
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
            />
            {error && <p className="sidebar__error">{error}</p>}
            <button className="sidebar__btn" onClick={handleVisualize}>
              Visualize
            </button>
            <div className="sidebar__export">
              <button
                className="sidebar__btn sidebar__btn--export"
                onClick={() => handleExport("png")}
                disabled={nodes.length === 0 || exporting !== null}
              >
                {exporting === "png" ? "Exporting…" : "Export PNG"}
              </button>
              <button
                className="sidebar__btn sidebar__btn--export"
                onClick={() => handleExport("svg")}
                disabled={nodes.length === 0 || exporting !== null}
              >
                {exporting === "svg" ? "Exporting…" : "Export SVG"}
              </button>
            </div>
            <div className="sidebar__legend">
              <div className="legend-item">
                <span className="legend-dot legend-dot--internal" />
                Non-terminal
              </div>
              <div className="legend-item">
                <span className="legend-dot legend-dot--leaf" />
                Token + B-code
              </div>
              <div className="legend-item">
                <span className="legend-dot legend-dot--syntactic" />
                Syntactic token
              </div>
              <div className="legend-item">
                <span className="legend-dot legend-dot--epsilon" />ε (epsilon)
              </div>
            </div>
          </>
        )}

        {tab === "docs" && (
          <button
            className="sidebar__btn"
            onClick={handleExportDocs}
            disabled={exporting !== null}
          >
            {exporting === "svg" ? "Exporting…" : "Export SVG"}
          </button>
        )}
      </aside>

      <main
        className="canvas"
        ref={canvasRef}
        style={{ display: tab === "tree" ? undefined : "none" }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={{
            style: { stroke: "var(--accent)", strokeWidth: 1.5 },
          }}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background gap={20} />
        </ReactFlow>
      </main>

      {tab === "docs" && (
        <main className="docs-canvas">
          <div className="docs-scroll" ref={docsRef}>
            <Docs />
          </div>
        </main>
      )}
    </div>
  );
}
