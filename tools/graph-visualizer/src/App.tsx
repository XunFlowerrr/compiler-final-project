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
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";
import "@xyflow/react/dist/style.css";
import "./App.css";
import Docs from "./Docs";
import { nodeTypes, treeToFlow, type TreeJSON } from "./treeFlow";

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
