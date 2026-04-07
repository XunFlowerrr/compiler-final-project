// ---------------------------------------------------------------------------
// Docs.tsx — Styled reference card for the Retro Basic grammar, FIRST/FOLLOW
// sets and LL(1) parsing table.  All content is static (mirrors README.md).
// ---------------------------------------------------------------------------

import { useRef, useState } from "react";
import { toSvg } from "html-to-image";

function DocSection({
  title,
  filename,
  children,
}: {
  title: string;
  filename: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  async function handleExport() {
    if (!ref.current) return;
    setExporting(true);
    try {
      const url = await toSvg(ref.current, {
        cacheBust: true,
        filter: (node) =>
          !(
            node instanceof Element &&
            node.classList.contains("docs-section__export-btn")
          ),
      });
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="docs-section">
      <div ref={ref} className="docs-section__capture">
        <div className="docs-section__header">
          <h2 className="docs-section__title">{title}</h2>
          <button
            className="docs-section__export-btn"
            onClick={handleExport}
            disabled={exporting}
            title={`Export "${title}" as SVG`}
          >
            {exporting ? "…" : "↓ SVG"}
          </button>
        </div>
        <div className="docs-section__body">{children}</div>
      </div>
    </section>
  );
}

export default function Docs() {
  return (
    <div className="docs">
      {/* ------------------------------------------------------------------ */}
      {/* Retro Basic — Language Description & Examples                      */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Retro Basic — Language Overview"
        filename="retro-basic-overview.svg"
      >
        {/* Language description */}
        <h3 className="docs-sub">Language Description</h3>
        <p className="docs-note">
          A <strong>Retro Basic</strong> program is a sequence of numbered
          lines. Each line starts with a <code>LINE_NUM</code> (1–1000) followed
          by exactly one statement.
        </p>
        <table
          className="docs-table docs-table--striped"
          style={{ marginTop: 4 }}
        >
          <thead>
            <tr>
              <th>Statement</th>
              <th>Syntax</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <strong>Assignment</strong>
              </td>
              <td>
                <code>id = expr</code>
              </td>
              <td>
                Assigns an expression to a variable.
                <code>id</code> is a single uppercase letter A–Z.
                <code>expr</code> is <code>id</code>, <code>const</code>, or{" "}
                <code>id&nbsp;±&nbsp;const</code>.
              </td>
            </tr>
            <tr>
              <td>
                <strong>IF</strong>
              </td>
              <td>
                <code>IF cond line_num</code>
              </td>
              <td>
                Conditional jump. <code>cond</code> is{" "}
                <code>term&nbsp;op&nbsp;term</code>
                where <code>op</code> is <code>&lt;</code> or <code>=</code>.
                Jumps to <code>line_num</code> when the condition is{" "}
                <strong>false</strong>.
              </td>
            </tr>
            <tr>
              <td>
                <strong>PRINT</strong>
              </td>
              <td>
                <code>PRINT id</code>
              </td>
              <td>Prints the current value of a variable.</td>
            </tr>
            <tr>
              <td>
                <strong>GOTO</strong>
              </td>
              <td>
                <code>GOTO line_num</code>
              </td>
              <td>Unconditional jump to the given line number.</td>
            </tr>
            <tr>
              <td>
                <strong>STOP</strong>
              </td>
              <td>
                <code>STOP</code>
              </td>
              <td>Terminates the program.</td>
            </tr>
          </tbody>
        </table>
        <p className="docs-note" style={{ marginTop: 6 }}>
          <strong>Constants</strong> are integers 0–100. &nbsp;
          <strong>Line numbers</strong> are integers 1–1000.
        </p>

        {/* Examples — 2-column */}
        <h3 className="docs-sub" style={{ marginTop: 8 }}>
          Example Programs
        </h3>
        <div className="example-grid">
          <div className="example-card">
            <div className="example-card__title">Print 1 to 10</div>
            <pre className="example-card__code">{`10 A = 1
20 IF 10 < A 60
30 PRINT A
40 A = A + 1
50 GOTO 20
60 STOP`}</pre>
            <p className="example-card__desc">
              Initialise <code>A = 1</code>. Loop: if <code>A &gt; 10</code>{" "}
              (i.e. <code>10 &lt; A</code> is true), jump past STOP — otherwise
              print <code>A</code>, increment, and repeat.
            </p>
          </div>

          <div className="example-card">
            <div className="example-card__title">Sum 1 to 10</div>
            <pre className="example-card__code">{`10 A = 1
20 S = 0
30 IF 10 < A 70
40 S = S + A
50 A = A + 1
60 GOTO 30
70 PRINT S
80 STOP`}</pre>
            <p className="example-card__desc">
              Accumulate <code>S</code> while <code>A ≤ 10</code>. When the loop
              exits, print the sum (55) and stop.
            </p>
          </div>
        </div>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Original Grammar (Before Transformations)                          */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Original Grammar (Before Transformations)"
        filename="original-grammar.svg"
      >
        <p className="docs-note">
          The naive grammar has two rules that prevent LL(1) parsing.
          Highlighted rules must be rewritten before the grammar can be parsed
          top-down without backtracking.
        </p>
        <div className="grammar-block">
          <GrammarGroup label="program" badge="⚠ needs left factoring">
            <GrammarProd lhs="program" rhs={["line", "program"]} />
            <GrammarProd lhs="" rhs={["line"]} />
          </GrammarGroup>
          <GrammarGroup label="line">
            <GrammarProd lhs="line" rhs={["LINE_NUM", "statement"]} />
          </GrammarGroup>
          <GrammarGroup label="statement">
            <GrammarProd lhs="statement" rhs={["assignment"]} />
            <GrammarProd lhs="" rhs={["if_stmt"]} />
            <GrammarProd lhs="" rhs={["print_stmt"]} />
            <GrammarProd lhs="" rhs={["goto_stmt"]} />
            <GrammarProd lhs="" rhs={["stop_stmt"]} />
          </GrammarGroup>
          <GrammarGroup label="assignment">
            <GrammarProd lhs="assignment" rhs={["ID", "=", "expr"]} />
          </GrammarGroup>
          <GrammarGroup label="expr" badge="⚠ left recursive">
            <GrammarProd lhs="expr" rhs={["expr", "addop", "term"]} />
            <GrammarProd lhs="" rhs={["term"]} />
          </GrammarGroup>
          <GrammarGroup label="addop">
            <GrammarProd lhs="addop" rhs={["+"]} isTerminal />
            <GrammarProd lhs="" rhs={["−"]} isTerminal />
          </GrammarGroup>
          <GrammarGroup label="term">
            <GrammarProd lhs="term" rhs={["ID"]} isTerminal />
            <GrammarProd lhs="" rhs={["CONST"]} isTerminal />
          </GrammarGroup>
          <GrammarGroup label="if_stmt / cond / cmpop">
            <GrammarProd lhs="if_stmt" rhs={["IF", "cond", "CONST"]} />
            <GrammarProd lhs="cond" rhs={["term", "cmpop", "term"]} />
            <GrammarProd lhs="cmpop" rhs={["<"]} isTerminal />
            <GrammarProd lhs="" rhs={["="]} isTerminal />
          </GrammarGroup>
          <GrammarGroup label="print / goto / stop">
            <GrammarProd lhs="print_stmt" rhs={["PRINT", "ID"]} />
            <GrammarProd lhs="goto_stmt" rhs={["GOTO", "CONST"]} />
            <GrammarProd lhs="stop_stmt" rhs={["STOP"]} isTerminal />
          </GrammarGroup>
        </div>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Grammar Transformations                                             */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Grammar Transformations"
        filename="grammar-transformations.svg"
      >
        <p className="docs-note">
          Two systematic rewrites produce an equivalent LL(1) grammar with no
          left recursion and no common prefixes among alternatives.
        </p>

        {/* --- Transformation 1: Left Factoring ----------------------------- */}
        <TransformBlock
          tag="Left Factoring"
          note="program → line program | line — both alternatives share the prefix 'line'"
          before={
            <GrammarGroup label="program">
              <GrammarProd lhs="program" rhs={["line", "program"]} />
              <GrammarProd lhs="" rhs={["line"]} />
            </GrammarGroup>
          }
          after={
            <>
              <GrammarGroup label="program">
                <GrammarProd lhs="program" rhs={["line", "more"]} />
              </GrammarGroup>
              <GrammarGroup label="more">
                <GrammarProd lhs="more" rhs={["line", "more"]} />
                <GrammarProd lhs="" rhs={["ε"]} isEps />
              </GrammarGroup>
            </>
          }
        />

        {/* --- Transformation 2: Left Recursion Elimination ----------------- */}
        <TransformBlock
          tag="Left Recursion Elimination"
          note="expr → expr addop term | term — expr appears as the leftmost symbol in its own production"
          before={
            <GrammarGroup label="expr">
              <GrammarProd lhs="expr" rhs={["expr", "addop", "term"]} />
              <GrammarProd lhs="" rhs={["term"]} />
            </GrammarGroup>
          }
          after={
            <>
              <GrammarGroup label="expr">
                <GrammarProd lhs="expr" rhs={["term", "expr′"]} />
              </GrammarGroup>
              <GrammarGroup label="expr′">
                <GrammarProd lhs="expr′" rhs={["addop", "term"]} />
                <GrammarProd lhs="" rhs={["ε"]} isEps />
              </GrammarGroup>
            </>
          }
        />

        <p className="docs-note" style={{ marginTop: 4 }}>
          <strong>Note:</strong> For Retro Basic, expressions allow at most one
          binary operator (e.g. <code>A = B + C</code>), so <code>expr′</code>{" "}
          does not need to recurse on itself. The resulting grammar is LL(1) —
          see the next section for the complete final form.
        </p>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Grammar                                                             */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="Grammar (LL(1)) — Final" filename="grammar-ll1.svg">
        {/* Token domains */}
        <h3 className="docs-sub">Token Domains</h3>
        <table className="docs-table">
          <thead>
            <tr>
              <th>Token</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>LINE_NUM</code>
              </td>
              <td>Integer 1–1000, first token of a source line</td>
            </tr>
            <tr>
              <td>
                <code>ID</code>
              </td>
              <td>Single uppercase letter A–Z (variable)</td>
            </tr>
            <tr>
              <td>
                <code>CONST</code>
              </td>
              <td>Integer 0–100, or an inline jump-target</td>
            </tr>
          </tbody>
        </table>

        {/* Productions */}
        <h3 className="docs-sub">Productions</h3>
        <div className="grammar-block">
          <GrammarGroup label="program">
            <GrammarProd lhs="program" rhs={["line", "more"]} />
          </GrammarGroup>
          <GrammarGroup label="more">
            <GrammarProd lhs="more" rhs={["line", "more"]} />
            <GrammarProd lhs="" rhs={["ε"]} isEps />
          </GrammarGroup>
          <GrammarGroup label="line">
            <GrammarProd lhs="line" rhs={["LINE_NUM", "statement"]} />
          </GrammarGroup>
          <GrammarGroup label="statement">
            <GrammarProd lhs="statement" rhs={["assignment"]} />
            <GrammarProd lhs="" rhs={["if_stmt"]} />
            <GrammarProd lhs="" rhs={["print_stmt"]} />
            <GrammarProd lhs="" rhs={["goto_stmt"]} />
            <GrammarProd lhs="" rhs={["stop_stmt"]} />
          </GrammarGroup>
          <GrammarGroup label="assignment">
            <GrammarProd lhs="assignment" rhs={["ID", "=", "expr"]} />
          </GrammarGroup>
          <GrammarGroup label="expr / expr'">
            <GrammarProd lhs="expr" rhs={["term", "expr′"]} />
            <GrammarProd lhs="expr′" rhs={["addop", "term"]} />
            <GrammarProd lhs="" rhs={["ε"]} isEps />
          </GrammarGroup>
          <GrammarGroup label="addop / term">
            <GrammarProd lhs="addop" rhs={["+"]} isTerminal />
            <GrammarProd lhs="" rhs={["−"]} isTerminal />
            <GrammarProd lhs="term" rhs={["ID"]} isTerminal />
            <GrammarProd lhs="" rhs={["CONST"]} isTerminal />
          </GrammarGroup>
          <GrammarGroup label="if_stmt / cond / cmpop">
            <GrammarProd lhs="if_stmt" rhs={["IF", "cond", "CONST"]} />
            <GrammarProd lhs="cond" rhs={["term", "cmpop", "term"]} />
            <GrammarProd lhs="cmpop" rhs={["<"]} isTerminal />
            <GrammarProd lhs="" rhs={["="]} isTerminal />
          </GrammarGroup>
          <GrammarGroup label="print / goto / stop">
            <GrammarProd lhs="print_stmt" rhs={["PRINT", "ID"]} />
            <GrammarProd lhs="goto_stmt" rhs={["GOTO", "CONST"]} />
            <GrammarProd lhs="stop_stmt" rhs={["STOP"]} isTerminal />
          </GrammarGroup>
        </div>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* FIRST sets                                                          */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="FIRST Sets" filename="first-sets.svg">
        <table className="docs-table docs-table--striped">
          <thead>
            <tr>
              <th>Non-terminal</th>
              <th>FIRST</th>
            </tr>
          </thead>
          <tbody>
            {FIRST_ROWS.map(([nt, set]) => (
              <tr key={nt}>
                <td>
                  <code>{nt}</code>
                </td>
                <td>
                  <TokenSet tokens={set} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* FOLLOW sets                                                         */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="FOLLOW Sets" filename="follow-sets.svg">
        <table className="docs-table docs-table--striped">
          <thead>
            <tr>
              <th>Non-terminal</th>
              <th>FOLLOW</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {FOLLOW_ROWS.map(([nt, set, reason]) => (
              <tr key={nt}>
                <td>
                  <code>{nt}</code>
                </td>
                <td>
                  <TokenSet tokens={set} />
                </td>
                <td className="docs-table__note">{reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Numbered Productions                                                */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Numbered Productions"
        filename="numbered-productions.svg"
      >
        <table className="docs-table docs-table--striped docs-table--numbered">
          <thead>
            <tr>
              <th>#</th>
              <th>Production</th>
            </tr>
          </thead>
          <tbody>
            {NUMBERED.map(([n, prod]) => (
              <tr key={n}>
                <td className="docs-table__num">{n}</td>
                <td>
                  <code>{prod}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* LL(1) Parsing Table                                                 */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="LL(1) Parsing Table" filename="ll1-parsing-table.svg">
        <p className="docs-note">
          <strong>LN</strong> = LINE_NUM &nbsp;|&nbsp; <strong>ID</strong> =
          variable &nbsp;|&nbsp; <strong>CN</strong> = CONST &nbsp;|&nbsp;{" "}
          <strong>$</strong> = end of input
        </p>
        <div className="docs-table-wrap">
          <table className="docs-table docs-table--parsing">
            <thead>
              <tr>
                <th>Non-terminal</th>
                {COLS.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PARSE_TABLE.map(({ nt, cells }) => (
                <tr key={nt}>
                  <td className="docs-table__nt">
                    <code>{nt}</code>
                  </td>
                  {COLS.map((col) => {
                    const v = cells[col];
                    return (
                      <td
                        key={col}
                        className={
                          v ? "docs-table__cell--hit" : "docs-table__cell--miss"
                        }
                      >
                        {v ?? ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* B-code type codes                                                   */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="B-code Type Codes" filename="bcode-type-codes.svg">
        <table className="docs-table">
          <thead>
            <tr>
              <th>Symbol</th>
              <th>Code</th>
              <th>Value meaning</th>
            </tr>
          </thead>
          <tbody>
            {BCODE_ROWS.map(([sym, code, meaning]) => (
              <tr key={sym}>
                <td>
                  <code className="docs-bcode-sym">{sym}</code>
                </td>
                <td className="docs-table__num">{code}</td>
                <td>{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="docs-note" style={{ marginTop: 10 }}>
          Each token occupies two consecutive 32-bit cells:{" "}
          <strong>(type, value)</strong>. The B-code stream ends with a single{" "}
          <code>0</code> sentinel.
        </p>
      </DocSection>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function GrammarGroup({
  label,
  children,
  badge,
}: {
  label: string;
  children: React.ReactNode;
  badge?: string;
}) {
  return (
    <div className={`grammar-group${badge ? " grammar-group--warn" : ""}`}>
      <span className="grammar-group__label">{label}</span>
      <div className="grammar-group__body">
        {children}
        {badge && <span className="grammar-group__badge">{badge}</span>}
      </div>
    </div>
  );
}

function TransformBlock({
  tag,
  note,
  before,
  after,
}: {
  tag: string;
  note: string;
  before: React.ReactNode;
  after: React.ReactNode;
}) {
  return (
    <div className="transform-block">
      <div className="transform-block__header">
        <span className="transform-block__tag">{tag}</span>
        <span className="transform-block__note">{note}</span>
      </div>
      <div className="transform-block__panels">
        <div className="transform-block__side">
          <div className="transform-panel__head transform-panel__head--before">
            Before
          </div>
          <div className="grammar-block">{before}</div>
        </div>
        <div className="transform-block__arrow">⟹</div>
        <div className="transform-block__side">
          <div className="transform-panel__head transform-panel__head--after">
            After
          </div>
          <div className="grammar-block">{after}</div>
        </div>
      </div>
    </div>
  );
}

function GrammarProd({
  lhs,
  rhs,
  isEps = false,
  isTerminal = false,
}: {
  lhs: string;
  rhs: string[];
  isEps?: boolean;
  isTerminal?: boolean;
}) {
  return (
    <div className="grammar-prod">
      <span className="grammar-prod__lhs">{lhs}</span>
      {lhs && <span className="grammar-prod__arrow">→</span>}
      {!lhs && <span className="grammar-prod__bar">|</span>}
      <span className="grammar-prod__rhs">
        {rhs.map((tok, i) => {
          const isT = isTerminal || /^[A-Z_+\-<=ε]/.test(tok);
          return (
            <span
              key={i}
              className={`grammar-token ${isEps ? "grammar-token--eps" : isT ? "grammar-token--terminal" : "grammar-token--nonterminal"}`}
            >
              {tok}
            </span>
          );
        })}
      </span>
    </div>
  );
}

function TokenSet({ tokens }: { tokens: string[] }) {
  return (
    <span className="token-set">
      {"{ "}
      {tokens.map((t, i) => (
        <span key={i}>
          <code
            className={
              t === "ε" || t === "$" ? "token-set__special" : "token-set__tok"
            }
          >
            {t}
          </code>
          {i < tokens.length - 1 && <span className="token-set__sep">, </span>}
        </span>
      ))}
      {" }"}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Static data
// ---------------------------------------------------------------------------

const FIRST_ROWS: [string, string[]][] = [
  ["program", ["LINE_NUM"]],
  ["more", ["LINE_NUM", "ε"]],
  ["line", ["LINE_NUM"]],
  ["statement", ["ID", "IF", "PRINT", "GOTO", "STOP"]],
  ["assignment", ["ID"]],
  ["expr", ["ID", "CONST"]],
  ["expr′", ["+", "−", "ε"]],
  ["addop", ["+", "−"]],
  ["term", ["ID", "CONST"]],
  ["if_stmt", ["IF"]],
  ["cond", ["ID", "CONST"]],
  ["cmpop", ["<", "="]],
  ["print_stmt", ["PRINT"]],
  ["goto_stmt", ["GOTO"]],
  ["stop_stmt", ["STOP"]],
];

const FOLLOW_ROWS: [string, string[], string][] = [
  ["program", ["$"], "Start symbol"],
  ["more", ["$"], "Rightmost in program"],
  ["line", ["LINE_NUM", "$"], "FIRST(more)−{ε} ∪ FOLLOW(more)"],
  ["statement", ["LINE_NUM", "$"], "Rightmost in line"],
  ["assignment", ["LINE_NUM", "$"], "Inherits FOLLOW(statement)"],
  ["expr", ["LINE_NUM", "$"], "Rightmost in assignment"],
  ["expr′", ["LINE_NUM", "$"], "Rightmost in expr"],
  ["addop", ["ID", "CONST"], "Followed by term"],
  [
    "term",
    ["+", "−", "<", "=", "CONST", "LINE_NUM", "$"],
    "Multiple positions",
  ],
  ["if_stmt", ["LINE_NUM", "$"], "Inherits FOLLOW(statement)"],
  ["cond", ["CONST"], "if_stmt → IF cond CONST"],
  ["cmpop", ["ID", "CONST"], "Followed by term in cond"],
  ["print_stmt", ["LINE_NUM", "$"], "Inherits FOLLOW(statement)"],
  ["goto_stmt", ["LINE_NUM", "$"], "Inherits FOLLOW(statement)"],
  ["stop_stmt", ["LINE_NUM", "$"], "Inherits FOLLOW(statement)"],
];

const NUMBERED: [number, string][] = [
  [1, "program → line more"],
  [2, "more → line more"],
  [3, "more → ε"],
  [4, "line → LINE_NUM statement"],
  [5, "statement → assignment"],
  [6, "statement → if_stmt"],
  [7, "statement → print_stmt"],
  [8, "statement → goto_stmt"],
  [9, "statement → stop_stmt"],
  [10, "assignment → ID = expr"],
  [11, "expr → term expr′"],
  [12, "expr′ → addop term"],
  [13, "expr′ → ε"],
  [14, "addop → +"],
  [15, "addop → −"],
  [16, "term → ID"],
  [17, "term → CONST"],
  [18, "if_stmt → IF cond CONST"],
  [19, "cond → term cmpop term"],
  [20, "cmpop → <"],
  [21, "cmpop → ="],
  [22, "print_stmt → PRINT ID"],
  [23, "goto_stmt → GOTO CONST"],
  [24, "stop_stmt → STOP"],
];

const COLS = [
  "LN",
  "ID",
  "CN",
  "IF",
  "PR",
  "GT",
  "ST",
  "+",
  "−",
  "<",
  "=",
  "$",
];

type ParseRow = { nt: string; cells: Record<string, number | undefined> };

const PARSE_TABLE: ParseRow[] = [
  { nt: "program", cells: { LN: 1 } },
  { nt: "more", cells: { LN: 2, $: 3 } },
  { nt: "line", cells: { LN: 4 } },
  { nt: "statement", cells: { ID: 5, IF: 6, PR: 7, GT: 8, ST: 9 } },
  { nt: "assignment", cells: { ID: 10 } },
  { nt: "expr", cells: { ID: 11, CN: 11 } },
  { nt: "expr′", cells: { LN: 13, "+": 12, "−": 12, $: 13 } },
  { nt: "addop", cells: { "+": 14, "−": 15 } },
  { nt: "term", cells: { ID: 16, CN: 17 } },
  { nt: "if_stmt", cells: { IF: 18 } },
  { nt: "cond", cells: { ID: 19, CN: 19 } },
  { nt: "cmpop", cells: { "<": 20, "=": 21 } },
  { nt: "print_stmt", cells: { PR: 22 } },
  { nt: "goto_stmt", cells: { GT: 23 } },
  { nt: "stop_stmt", cells: { ST: 24 } },
];

const BCODE_ROWS: [string, number, string][] = [
  ["#line", 10, "source line number (1–1000)"],
  ["#id", 11, "variable index 1–26  (A=1 … Z=26)"],
  ["#const", 12, "integer constant 0–100"],
  ["#if", 13, "0"],
  ["#goto", 14, "target line number"],
  ["#print", 15, "0"],
  ["#stop", 16, "0"],
  ["#op", 17, "1=+  2=−  3=<  4=="],
];
