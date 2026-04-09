// ---------------------------------------------------------------------------
// Docs.tsx — Styled reference card for the Retro Basic grammar, FIRST/FOLLOW
// sets and LL(1) parsing table.  All content is static (mirrors README.md).
// ---------------------------------------------------------------------------

import { useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  getViewportForBounds,
} from "@xyflow/react";
import { toPng, toSvg } from "html-to-image";
import { nodeTypes, treeToFlow, type TreeJSON } from "./treeFlow";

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
  const [exporting, setExporting] = useState<"png" | "svg" | null>(null);

  const filter = (node: Node) =>
    !(
      node instanceof Element &&
      node.classList.contains("docs-section__export-group")
    );

  async function handleExport(fmt: "png" | "svg") {
    if (!ref.current) return;
    setExporting(fmt);
    try {
      const url =
        fmt === "svg"
          ? await toSvg(ref.current, { cacheBust: true, filter })
          : await toPng(ref.current, {
              cacheBust: true,
              filter,
              pixelRatio: 2,
            });
      const a = document.createElement("a");
      a.href = url;
      a.download =
        fmt === "svg" ? filename : filename.replace(/\.svg$/, ".png");
      a.click();
    } finally {
      setExporting(null);
    }
  }

  return (
    <section className="docs-section">
      <div ref={ref} className="docs-section__capture">
        <div className="docs-section__header">
          <h2 className="docs-section__title">{title}</h2>
          <div className="docs-section__export-group">
            <button
              className="docs-section__export-btn"
              onClick={() => handleExport("svg")}
              disabled={exporting !== null}
              title={`Export "${title}" as SVG`}
            >
              {exporting === "svg" ? "…" : "↓ SVG"}
            </button>
            <button
              className="docs-section__export-btn docs-section__export-btn--png"
              onClick={() => handleExport("png")}
              disabled={exporting !== null}
              title={`Export "${title}" as PNG`}
            >
              {exporting === "png" ? "…" : "↓ PNG"}
            </button>
          </div>
        </div>
        <div className="docs-section__body">{children}</div>
      </div>
    </section>
  );
}

// Wraps any content chunk (table, grammar-block, card…) with its own
// SVG + PNG export buttons below it. The export captures only the
// content div (ref), not the buttons.
function ExportableItem({
  filename,
  children,
}: {
  filename: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"png" | "svg" | null>(null);

  async function handleExport(fmt: "png" | "svg") {
    if (!ref.current) return;
    setExporting(fmt);
    try {
      // If there is a ReactFlow inside, use the App-style viewport export so
      // overflow:hidden on the container never clips nodes.
      const viewportEl = ref.current.querySelector<HTMLElement>(
        ".react-flow__viewport",
      );

      let url: string;

      if (viewportEl) {
        const nodeEls = Array.from(
          ref.current.querySelectorAll<HTMLElement>(".react-flow__node"),
        );
        let minX = Infinity,
          minY = Infinity,
          maxX = -Infinity,
          maxY = -Infinity;
        nodeEls.forEach((el) => {
          const m = el.style.transform.match(
            /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/,
          );
          if (!m) return;
          const nx = parseFloat(m[1]);
          const ny = parseFloat(m[2]);
          minX = Math.min(minX, nx);
          minY = Math.min(minY, ny);
          maxX = Math.max(maxX, nx + (el.offsetWidth || 0));
          maxY = Math.max(maxY, ny + (el.offsetHeight || 0));
        });

        const EXPORT_W = Math.max(600, Math.ceil(maxX - minX + 120));
        const EXPORT_H = Math.max(300, Math.ceil(maxY - minY + 120));
        const bounds = {
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
        const {
          x: tx,
          y: ty,
          zoom,
        } = getViewportForBounds(bounds, EXPORT_W, EXPORT_H, 0.1, 2, 0.08);
        const opts = {
          cacheBust: true,
          width: EXPORT_W,
          height: EXPORT_H,
          style: {
            width: `${EXPORT_W}px`,
            height: `${EXPORT_H}px`,
            transform: `translate(${tx}px, ${ty}px) scale(${zoom})`,
          },
        };
        url =
          fmt === "svg"
            ? await toSvg(viewportEl, opts)
            : await toPng(viewportEl, { ...opts, pixelRatio: 2 });
      } else {
        url =
          fmt === "svg"
            ? await toSvg(ref.current, { cacheBust: true })
            : await toPng(ref.current, { cacheBust: true, pixelRatio: 2 });
      }

      const a = document.createElement("a");
      a.href = url;
      a.download =
        fmt === "svg" ? filename : filename.replace(/\.svg$/, ".png");
      a.click();
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="exportable-item">
      <div ref={ref} className="exportable-item__content">
        {children}
      </div>
      <div className="export-bar">
        <span className="export-bar__label">Export</span>
        <button
          className="export-bar__btn"
          onClick={() => handleExport("svg")}
          disabled={exporting !== null}
          title="Export as SVG"
        >
          {exporting === "svg" ? "…" : "↓ SVG"}
        </button>
        <button
          className="export-bar__btn export-bar__btn--png"
          onClick={() => handleExport("png")}
          disabled={exporting !== null}
          title="Export as PNG"
        >
          {exporting === "png" ? "…" : "↓ PNG"}
        </button>
      </div>
    </div>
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
          โปรแกรม <strong>Retro Basic</strong> ประกอบด้วยบรรทัดที่มีหมายเลขกำกับ
          แต่ละบรรทัดเริ่มต้นด้วย <code>LINE_NUM</code> (1–1000) ตามด้วย
          statement หนึ่งรายการ
        </p>
        <ExportableItem filename="statement-table.svg">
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
                  กำหนดค่า expression ให้กับตัวแปร
                  <code>id</code> คืออักษรตัวพิมพ์ใหญ่ A–Z หนึ่งตัว
                  <code>expr</code> คือ <code>id</code>, <code>const</code> หรือ{" "}
                  <code>id&nbsp;±&nbsp;const</code>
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
                  การกระโดดแบบมีเงื่อนไข <code>cond</code> คือ{" "}
                  <code>term&nbsp;op&nbsp;term</code>
                  โดยที่ <code>op</code> คือ <code>&lt;</code> หรือ{" "}
                  <code>=</code>
                  กระโดดไปที่ <code>line_num</code> เมื่อเงื่อนไขเป็น{" "}
                  <strong>false</strong>
                </td>
              </tr>
              <tr>
                <td>
                  <strong>PRINT</strong>
                </td>
                <td>
                  <code>PRINT id</code>
                </td>
                <td>แสดงค่าปัจจุบันของตัวแปร</td>
              </tr>
              <tr>
                <td>
                  <strong>GOTO</strong>
                </td>
                <td>
                  <code>GOTO line_num</code>
                </td>
                <td>กระโดดไปยังหมายเลขบรรทัดที่กำหนดโดยไม่มีเงื่อนไข</td>
              </tr>
              <tr>
                <td>
                  <strong>STOP</strong>
                </td>
                <td>
                  <code>STOP</code>
                </td>
                <td>สิ้นสุดการทำงานของโปรแกรม</td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>
        <p className="docs-note" style={{ marginTop: 6 }}>
          <strong>Constants</strong> คือจำนวนเต็ม 0–100 &nbsp;
          <strong>Line numbers</strong> คือจำนวนเต็ม 1–1000
        </p>

        {/* Examples — 2-column */}
        <h3 className="docs-sub" style={{ marginTop: 8 }}>
          Example Programs
        </h3>
        <div className="example-grid">
          <ExportableItem filename="example-print1to10.svg">
            <div className="example-card">
              <div className="example-card__title">Print 1 to 10</div>
              <pre className="example-card__code">{`10 A = 1
20 IF 10 < A 60
30 PRINT A
40 A = A + 1
50 GOTO 20
60 STOP`}</pre>
              <p className="example-card__desc">
                กำหนด <code>A = 1</code> วนซ้ำ: ถ้า <code>A &gt; 10</code>{" "}
                (กล่าวคือ <code>10 &lt; A</code> เป็นจริง) ให้กระโดดข้าม STOP —
                มิฉะนั้นพิมพ์ <code>A</code> เพิ่มค่า และวนซ้ำ
              </p>
            </div>
          </ExportableItem>

          <ExportableItem filename="example-sum1to10.svg">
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
                สะสมค่า <code>S</code> ในขณะที่ <code>A ≤ 10</code> เมื่อออกจาก
                loop พิมพ์ผลรวม (55) และหยุด
              </p>
            </div>
          </ExportableItem>
        </div>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Lexer — Token Patterns (Regex)                                     */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Lexer — Token Patterns (Regex)"
        filename="lexer-regex.svg"
      >
        <p className="docs-note">
          Lexer แยกซอร์สโค้ดออกเป็น token โดยใช้ <strong>master regex</strong>{" "}
          เพียงตัวเดียวรันครั้งเดียวต่อบรรทัด — ลำดับของ alternative{" "}
          <strong>มีความสำคัญ</strong>: keyword ตรวจก่อน <code>ID</code>,{" "}
          <code>NUMBER</code> ตรวจก่อน operator
        </p>

        {/* Master regex string */}
        <h3 className="docs-sub">Master Regex</h3>
        <ExportableItem filename="master-regex.svg">
          <div className="regex-block">
            <div className="regex-block__row">
              <span className="regex-group regex-group--number">
                {"(?P<NUMBER>\\b\\d+\\b)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--keyword">
                {"(?P<IF>\\bIF\\b)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--keyword">
                {"(?P<GOTO>\\bGOTO\\b)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--keyword">
                {"(?P<PRINT>\\bPRINT\\b)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--keyword">
                {"(?P<STOP>\\bSTOP\\b)"}
              </span>
            </div>
            <div className="regex-block__row">
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--id">
                {"(?P<ID>[A-Z])"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--op">
                {"(?P<PLUS>\\+)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--op">
                {"(?P<MINUS>-)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--op">{"(?P<LT><)"}</span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--op">{"(?P<EQ>=)"}</span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--skip">
                {"(?P<SKIP>[ \\t]+)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--skip">
                {"(?P<NEWLINE>\\n)"}
              </span>
              <span className="regex-sep">|</span>
              <span className="regex-group regex-group--err">
                {"(?P<MISMATCH>.)"}
              </span>
            </div>
          </div>
        </ExportableItem>

        {/* Pattern table */}
        <h3 className="docs-sub">Pattern Reference</h3>
        <ExportableItem filename="regex-table.svg">
          <table className="docs-table docs-table--striped">
            <thead>
              <tr>
                <th>Group</th>
                <th>Pattern</th>
                <th>Token Kind</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {[
                [
                  "NUMBER",
                  String.raw`\b\d+\b`,
                  "LINE_NUM / CONST",
                  "token แรกของบรรทัด → LINE_NUM; token ถัดไป → CONST",
                ],
                [
                  "IF",
                  String.raw`\bIF\b`,
                  "TOK_IF",
                  "keyword — ต้องอยู่ก่อน ID",
                ],
                ["GOTO", String.raw`\bGOTO\b`, "TOK_GOTO", "keyword"],
                ["PRINT", String.raw`\bPRINT\b`, "TOK_PRINT", "keyword"],
                ["STOP", String.raw`\bSTOP\b`, "TOK_STOP", "keyword"],
                ["ID", "[A-Z]", "TOK_ID", "อักษรตัวพิมพ์ใหญ่หนึ่งตัว (A–Z)"],
                ["PLUS", String.raw`\+`, "TOK_PLUS", ""],
                ["MINUS", "-", "TOK_MINUS", ""],
                ["LT", "<", "TOK_LT", ""],
                ["EQ", "=", "TOK_EQ", ""],
                ["SKIP", String.raw`[ \t]+`, "—", "ข้ามไป (whitespace)"],
                ["NEWLINE", String.raw`\n`, "—", "ข้ามไป"],
                ["MISMATCH", ".", "—", "raise SyntaxError"],
              ].map(([grp, pat, kind, note]) => (
                <tr key={grp}>
                  <td>
                    <code
                      className={`regex-badge regex-badge--${
                        grp === "NUMBER"
                          ? "number"
                          : ["IF", "GOTO", "PRINT", "STOP"].includes(grp)
                            ? "keyword"
                            : grp === "ID"
                              ? "id"
                              : ["PLUS", "MINUS", "LT", "EQ"].includes(grp)
                                ? "op"
                                : grp === "MISMATCH"
                                  ? "err"
                                  : "skip"
                      }`}
                    >
                      {grp}
                    </code>
                  </td>
                  <td>
                    <code className="regex-pat">{pat}</code>
                  </td>
                  <td>
                    <code>{kind}</code>
                  </td>
                  <td className="docs-table__note">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ExportableItem>

        <p className="docs-note" style={{ marginTop: 6 }}>
          <strong>Context-sensitive NUMBER:</strong> Lexer ติดตาม flag{" "}
          <code>first_token</code> ต่อบรรทัด — NUMBER แรกคือ{" "}
          <code>LINE_NUM</code>; NUMBER ที่เหลือเป็น <code>CONST</code>
        </p>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Original Grammar (Before Transformations)                          */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Original Grammar (Before Transformations)"
        filename="original-grammar.svg"
      >
        <p className="docs-note">
          Grammar ดั้งเดิมมีสองกฎที่ขัดขวางการทำ LL(1) parsing
          กฎที่เน้นไว้ต้องเขียนใหม่ก่อนที่จะสามารถ parse แบบ top-down
          โดยไม่ต้องทำ backtracking
        </p>
        <ExportableItem filename="original-grammar-block.svg">
          <div className="grammar-block">
            <GrammarGroup label="program" badge="⚠ ต้องทำ left factoring">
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
            <GrammarGroup label="expr" badge="⚠ มี left recursion">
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Grammar Transformations                                             */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Grammar Transformations"
        filename="grammar-transformations.svg"
      >
        <p className="docs-note">
          การเขียนใหม่อย่างเป็นระบบสองขั้นตอนให้ grammar ที่เทียบเท่าแบบ LL(1)
          โดยไม่มี left recursion และไม่มี prefix ร่วมระหว่าง alternative
        </p>

        {/* --- Transformation 1: Left Factoring ----------------------------- */}
        <ExportableItem filename="left-factoring.svg">
          <TransformBlock
            tag="Left Factoring"
            note="program → line program | line — ทั้งสอง alternative มี prefix ร่วมคือ 'line'"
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
        </ExportableItem>

        {/* --- Transformation 2: Left Recursion Elimination ----------------- */}
        <ExportableItem filename="left-recursion.svg">
          <TransformBlock
            tag="Left Recursion Elimination"
            note="expr → expr addop term | term — expr ปรากฏเป็น symbol ซ้ายสุดใน production ของตัวเอง"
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
        </ExportableItem>

        <p className="docs-note" style={{ marginTop: 4 }}>
          <strong>หมายเหตุ:</strong> สำหรับ Retro Basic, expression อนุญาตให้มี
          binary operator ได้สูงสุดหนึ่งตัว (เช่น <code>A = B + C</code>)
          ดังนั้น <code>expr′</code> ไม่จำเป็นต้อง recurse กลับมาหาตัวเอง
          grammar ที่ได้คือ LL(1) — ดูส่วนถัดไปสำหรับรูปแบบสุดท้ายที่สมบูรณ์
        </p>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Grammar                                                             */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="Grammar (LL(1)) — Final" filename="grammar-ll1.svg">
        {/* Token domains */}
        <h3 className="docs-sub">Token Domains</h3>
        <ExportableItem filename="token-domains-table.svg">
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
                <td>จำนวนเต็ม 1–1000, token แรกของแต่ละบรรทัดในโปรแกรม</td>
              </tr>
              <tr>
                <td>
                  <code>ID</code>
                </td>
                <td>อักษรตัวพิมพ์ใหญ่ A–Z หนึ่งตัว (ตัวแปร)</td>
              </tr>
              <tr>
                <td>
                  <code>CONST</code>
                </td>
                <td>จำนวนเต็ม 0–100 หรือ jump target แบบ inline</td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>

        {/* Productions */}
        <h3 className="docs-sub">Productions</h3>
        <ExportableItem filename="productions-block.svg">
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* FIRST sets                                                          */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="FIRST Sets" filename="first-sets.svg">
        <ExportableItem filename="first-sets-table.svg">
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* FOLLOW sets                                                         */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="FOLLOW Sets" filename="follow-sets.svg">
        <ExportableItem filename="follow-sets-table.svg">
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Numbered Productions                                                */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Numbered Productions"
        filename="numbered-productions.svg"
      >
        <ExportableItem filename="numbered-productions-table.svg">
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* LL(1) Parsing Table                                                 */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="LL(1) Parsing Table" filename="ll1-parsing-table.svg">
        <ExportableItem filename="ll1-table.svg">
          <p className="docs-note">
            <strong>LN</strong> = LINE_NUM &nbsp;|&nbsp; <strong>ID</strong> =
            ตัวแปร &nbsp;|&nbsp; <strong>CN</strong> = CONST &nbsp;|&nbsp;{" "}
            <strong>$</strong> = สิ้นสุด input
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
                            v
                              ? "docs-table__cell--hit"
                              : "docs-table__cell--miss"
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
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Parse Tree — Internal Structure                                    */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Parse Tree — Internal Structure"
        filename="parse-tree-structure.svg"
      >
        <p className="docs-note">
          Parser สร้าง annotated parse tree
          ที่สะท้อนโครงสร้างทางวากยสัมพันธ์ของโปรแกรม แต่ละ{" "}
          <strong>Leaf</strong> ถูก annotate ด้วย B-code pair{" "}
          <code>(btype, bval)</code> ตั้งแต่ตอน parse ทำให้ codegen เป็น
          เพียงการเดิน leaf ตามลำดับ (pure traversal)
        </p>

        <h3 className="docs-sub">Node Types</h3>
        <ExportableItem filename="tree-node-types.svg">
          <table className="docs-table docs-table--striped">
            <thead>
              <tr>
                <th>Class</th>
                <th>Kind</th>
                <th>Fields</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code className="tree-badge tree-badge--internal">
                    Internal
                  </code>
                </td>
                <td>Non-terminal</td>
                <td>
                  <code>symbol: str</code>, <code>children: list</code>
                </td>
                <td>
                  โหนด non-terminal ที่ถูก expand — เก็บ child nodes ตามลำดับ
                </td>
              </tr>
              <tr>
                <td>
                  <code className="tree-badge tree-badge--leaf">Leaf</code>
                </td>
                <td>Terminal</td>
                <td>
                  <code>token</code>, <code>btype: int|None</code>,{" "}
                  <code>bval: int|None</code>
                </td>
                <td>
                  Token ที่ match แล้ว — annotated ด้วย B-code pair;
                  <code>None</code> หมายถึง syntactic-only (ไม่ emit)
                </td>
              </tr>
              <tr>
                <td>
                  <code className="tree-badge tree-badge--epsilon">
                    Epsilon
                  </code>
                </td>
                <td>Empty prod.</td>
                <td>
                  <code>symbol: str</code>
                </td>
                <td>Production ε — ไม่มี token ถูกใช้ ไม่มี B-code ถูก emit</td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>

        <h3 className="docs-sub">Example 1 — Assignment</h3>
        <ExportableItem filename="tree-example-assign.svg">
          <div className="ptree-example">
            <pre className="ptree-example__code">{`10 A = 5\n20 STOP`}</pre>
            <div className="ptree-example__diagram">
              <FlowPreview tree={TREE_ASSIGN} />
            </div>
          </div>
        </ExportableItem>

        <h3 className="docs-sub">Example 2 — IF Statement</h3>
        <ExportableItem filename="tree-example-if.svg">
          <div className="ptree-example">
            <pre className="ptree-example__code">{`10 IF A < B 30`}</pre>
            <div className="ptree-example__diagram">
              <FlowPreview tree={TREE_IF} height={320} />
            </div>
          </div>
        </ExportableItem>

        <h3 className="docs-sub">B-code Annotation บน Leaf</h3>
        <p className="docs-note">
          Semantic action เกิดขึ้น <strong>ระหว่าง parse</strong> โดย parser
          annotate แต่ละ <code>Leaf</code> ด้วย B-code pair{" "}
          <code>(btype, bval)</code> ทันที เพราะ B-code type
          ที่ถูกต้องขึ้นอยู่กับ <strong>syntactic context</strong>
        </p>
        <ExportableItem filename="bcode-annotation-table.svg">
          <table className="docs-table docs-table--striped">
            <thead>
              <tr>
                <th>Token</th>
                <th>Context ใน Grammar</th>
                <th>Emit เป็น</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>LINE_NUM</code>
                </td>
                <td>ต้นบรรทัดทุกบรรทัด</td>
                <td>
                  <code>(BTYPE_LINE, N)</code>
                </td>
                <td>หมายเลขบรรทัด 1–1000</td>
              </tr>
              <tr>
                <td>
                  <code>ID</code>
                </td>
                <td>ทุกตำแหน่ง (assignment lhs, expr, print, cond)</td>
                <td>
                  <code>(BTYPE_ID, ref)</code>
                </td>
                <td>index A=1 … Z=26</td>
              </tr>
              <tr>
                <td>
                  <code>CONST</code>
                </td>
                <td>ใน expression / cond</td>
                <td>
                  <code>(BTYPE_CONST, N)</code>
                </td>
                <td>ค่าคงที่ 0–100</td>
              </tr>
              <tr>
                <td>
                  <code>CONST</code>
                </td>
                <td>
                  หลัง <code>IF</code> (jump target)
                </td>
                <td>
                  <code>(BTYPE_GOTO, N)</code>
                </td>
                <td>หมายเลขบรรทัดปลายทาง</td>
              </tr>
              <tr>
                <td>
                  <code>EQ</code> (<code>=</code>)
                </td>
                <td>ใน assignment</td>
                <td>
                  <code>(BTYPE_OP, 4)</code>
                </td>
                <td>
                  op code 4 = <code>=</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>PLUS</code> (<code>+</code>)
                </td>
                <td>addop</td>
                <td>
                  <code>(BTYPE_OP, 1)</code>
                </td>
                <td>
                  op code 1 = <code>+</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>MINUS</code> (<code>-</code>)
                </td>
                <td>addop</td>
                <td>
                  <code>(BTYPE_OP, 2)</code>
                </td>
                <td>
                  op code 2 = <code>-</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>LT</code> (<code>&lt;</code>)
                </td>
                <td>cmpop</td>
                <td>
                  <code>(BTYPE_OP, 3)</code>
                </td>
                <td>
                  op code 3 = <code>&lt;</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>EQ</code> (<code>=</code>)
                </td>
                <td>cmpop</td>
                <td>
                  <code>(BTYPE_OP, 4)</code>
                </td>
                <td>
                  op code 4 = <code>=</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>IF</code>
                </td>
                <td>if_stmt</td>
                <td>
                  <code>(BTYPE_IF, 0)</code>
                </td>
                <td>value 0 (marker)</td>
              </tr>
              <tr>
                <td>
                  <code>PRINT</code>
                </td>
                <td>print_stmt</td>
                <td>
                  <code>(BTYPE_PRINT, 0)</code>
                </td>
                <td>value 0 (marker)</td>
              </tr>
              <tr>
                <td>
                  <code>STOP</code>
                </td>
                <td>stop_stmt</td>
                <td>
                  <code>(BTYPE_STOP, 0)</code>
                </td>
                <td>value 0 (marker)</td>
              </tr>
              <tr>
                <td>
                  <code>GOTO</code>
                </td>
                <td>goto_stmt keyword</td>
                <td>
                  <code>btype = None</code>
                </td>
                <td>
                  syntactic only — ไม่ emit; CONST ถัดไป emit เป็น{" "}
                  <code>(BTYPE_GOTO, N)</code>
                </td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* B-code type codes                                                   */}
      {/* ------------------------------------------------------------------ */}
      <DocSection title="B-code Type Codes" filename="bcode-type-codes.svg">
        <ExportableItem filename="bcode-table.svg">
          <table className="docs-table">
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Code</th>
                <th>Value Meaning</th>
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
        </ExportableItem>
        <p className="docs-note" style={{ marginTop: 10 }}>
          แต่ละ token ครอบครองสองเซลล์ 32-bit ติดกัน:{" "}
          <strong>(type, value)</strong> สตรีม B-code สิ้นสุดด้วยค่าบอกจบ{" "}
          <code>0</code> หนึ่งตัว
        </p>
      </DocSection>

      {/* ------------------------------------------------------------------ */}
      {/* Interpreter — Fetch-Decode-Execute                                 */}
      {/* ------------------------------------------------------------------ */}
      <DocSection
        title="Interpreter — Fetch-Decode-Execute"
        filename="interpreter-overview.svg"
      >
        <p className="docs-note">
          Interpreter รับ flat B-code array และ execute ด้วย{" "}
          <strong>fetch-decode-execute loop</strong> โดย <code>pc</code> เดิน
          step ละ 2 cells เพราะแต่ละ token เป็น pair <code>(type, val)</code>
        </p>

        {/* Runtime state */}
        <h3 className="docs-sub">Runtime State</h3>
        <ExportableItem filename="interpreter-state-table.svg">
          <table className="docs-table docs-table--striped">
            <thead>
              <tr>
                <th>Field</th>
                <th>Type</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>pc</code>
                </td>
                <td>
                  <code>int</code>
                </td>
                <td>
                  Program counter — index ใน B-code array; เดิน +2 ต่อ token
                </td>
              </tr>
              <tr>
                <td>
                  <code>mem[1..26]</code>
                </td>
                <td>
                  <code>list[int]</code>
                </td>
                <td>ตัวแปร A(1)–Z(26) initialize ที่ 0 ทั้งหมด</td>
              </tr>
              <tr>
                <td>
                  <code>line_map</code>
                </td>
                <td>
                  <code>{"dict[int, int]"}</code>
                </td>
                <td>
                  <code>{"{ line_number → pc_index }"}</code> สร้างจาก pre-scan
                  ครั้งเดียวก่อน run — GOTO/IF jump ได้ใน O(1)
                </td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>

        {/* Statement dispatch */}
        <h3 className="docs-sub">Statement Dispatch</h3>
        <ExportableItem filename="interpreter-dispatch-table.svg">
          <table className="docs-table docs-table--striped">
            <thead>
              <tr>
                <th>Type token</th>
                <th>Statement</th>
                <th>การทำงาน</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <code>#id</code>
                </td>
                <td>Assignment</td>
                <td>
                  อ่าน variable index, ข้าม <code>(#op,=)</code>, evaluate expr,
                  เก็บใน <code>mem[v]</code>
                </td>
              </tr>
              <tr>
                <td>
                  <code>#if</code>
                </td>
                <td>IF</td>
                <td>
                  evaluate condition; ถ้า <strong>true</strong> →{" "}
                  <code>pc = line_map[T]</code> (jump)
                </td>
              </tr>
              <tr>
                <td>
                  <code>#print</code>
                </td>
                <td>PRINT</td>
                <td>
                  อ่าน operand (<code>#id</code> หรือ <code>#const</code>),
                  append ค่าเป็น string ใน output list
                </td>
              </tr>
              <tr>
                <td>
                  <code>#goto</code>
                </td>
                <td>GOTO</td>
                <td>
                  <code>pc = line_map[T]</code> – jump ไม่มีเงื่อนไข
                </td>
              </tr>
              <tr>
                <td>
                  <code>#stop</code>
                </td>
                <td>STOP</td>
                <td>break loop, return output list</td>
              </tr>
            </tbody>
          </table>
        </ExportableItem>

        {/* Flow diagram */}
        <h3 className="docs-sub">Flow Diagram</h3>
        <ExportableItem filename="interpreter-flow-diagram.svg">
          <InterpreterFlow />
        </ExportableItem>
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

function FlowPreview({
  tree,
  height = 420,
}: {
  tree: TreeJSON;
  height?: number;
}) {
  const { nodes: initNodes, edges: initEdges } = useMemo(
    () => treeToFlow(tree),
    [tree],
  );
  const [nodes, , onNodesChange] = useNodesState(initNodes);
  const [edges, , onEdgesChange] = useEdgesState(initEdges);

  return (
    <div style={{ height, width: "100%", borderRadius: 8, overflow: "hidden" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{
          style: { stroke: "var(--accent)", strokeWidth: 1.5 },
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Interpreter flow diagram
// ---------------------------------------------------------------------------

const IFLOW_STYLE_MAIN = {
  background: "var(--surface, #1e293b)",
  color: "var(--fg, #e2e8f0)",
  border: "1.5px solid var(--accent, #818cf8)",
  borderRadius: 8,
  fontSize: 11,
  padding: "6px 10px",
  width: 165,
  textAlign: "center" as const,
};

const iflowNodes = [
  {
    id: "fetch",
    position: { x: 50, y: 100 },
    data: {
      label: (
        <div>
          <strong>Fetch pair at pc</strong>
          <br />
          <code style={{ fontSize: 10 }}>(type, val)</code>
          <br />
          <code style={{ fontSize: 10 }}>pc += 2</code>
        </div>
      ),
    },
    style: IFLOW_STYLE_MAIN,
  },
  {
    id: "dispatch",
    position: { x: 50, y: 240 },
    data: {
      label: (
        <div>
          <strong>Dispatch</strong>
          <br />
          <span style={{ fontSize: 10, opacity: 0.7 }}>on next type at pc</span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, borderColor: "#64748b" },
  },
  {
    id: "n_id",
    position: { x: 290, y: 20 },
    data: {
      label: (
        <div>
          <code style={{ color: "#4ade80" }}>#id</code> — Assignment
          <br />
          <span style={{ fontSize: 10, opacity: 0.8 }}>
            mem[v] = eval_expr()
          </span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, width: 185, borderColor: "#4ade80" },
  },
  {
    id: "n_if",
    position: { x: 290, y: 120 },
    data: {
      label: (
        <div>
          <code style={{ color: "#60a5fa" }}>#if</code> — Condition
          <br />
          <span style={{ fontSize: 10, opacity: 0.8 }}>
            true → pc = line_map[T]
          </span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, width: 185, borderColor: "#60a5fa" },
  },
  {
    id: "n_print",
    position: { x: 290, y: 220 },
    data: {
      label: (
        <div>
          <code style={{ color: "#f59e0b" }}>#print</code> — Print
          <br />
          <span style={{ fontSize: 10, opacity: 0.8 }}>
            append val to output[]
          </span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, width: 185, borderColor: "#f59e0b" },
  },
  {
    id: "n_goto",
    position: { x: 290, y: 320 },
    data: {
      label: (
        <div>
          <code style={{ color: "#c084fc" }}>#goto</code> — Jump
          <br />
          <span style={{ fontSize: 10, opacity: 0.8 }}>pc = line_map[T]</span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, width: 185, borderColor: "#c084fc" },
  },
  {
    id: "n_stop",
    position: { x: 290, y: 420 },
    data: {
      label: (
        <div>
          <code style={{ color: "#f87171" }}>#stop</code> — Break
          <br />
          <span style={{ fontSize: 10, opacity: 0.8 }}>return output list</span>
        </div>
      ),
    },
    style: { ...IFLOW_STYLE_MAIN, width: 185, borderColor: "#f87171" },
  },
  {
    id: "loop",
    position: { x: -150, y: 240 },
    data: {
      label: (
        <div style={{ fontSize: 10, opacity: 0.65 }}>
          ↺ next statement
          <br />
          back to Fetch
        </div>
      ),
    },
    style: {
      ...IFLOW_STYLE_MAIN,
      width: 120,
      borderStyle: "dashed" as const,
      borderColor: "#475569",
      background: "transparent",
    },
  },
];

const iflowEdges = [
  {
    id: "e1",
    source: "fetch",
    target: "dispatch",
    style: { stroke: "var(--accent, #818cf8)", strokeWidth: 1.5 },
  },
  {
    id: "e-id",
    source: "dispatch",
    target: "n_id",
    label: "#id",
    style: { stroke: "#4ade80", strokeWidth: 1.5 },
    labelStyle: { fill: "#4ade80", fontSize: 10 },
    labelBgStyle: { fill: "transparent" },
  },
  {
    id: "e-if",
    source: "dispatch",
    target: "n_if",
    label: "#if",
    style: { stroke: "#60a5fa", strokeWidth: 1.5 },
    labelStyle: { fill: "#60a5fa", fontSize: 10 },
    labelBgStyle: { fill: "transparent" },
  },
  {
    id: "e-print",
    source: "dispatch",
    target: "n_print",
    label: "#print",
    style: { stroke: "#f59e0b", strokeWidth: 1.5 },
    labelStyle: { fill: "#f59e0b", fontSize: 10 },
    labelBgStyle: { fill: "transparent" },
  },
  {
    id: "e-goto",
    source: "dispatch",
    target: "n_goto",
    label: "#goto",
    style: { stroke: "#c084fc", strokeWidth: 1.5 },
    labelStyle: { fill: "#c084fc", fontSize: 10 },
    labelBgStyle: { fill: "transparent" },
  },
  {
    id: "e-stop",
    source: "dispatch",
    target: "n_stop",
    label: "#stop",
    style: { stroke: "#f87171", strokeWidth: 1.5 },
    labelStyle: { fill: "#f87171", fontSize: 10 },
    labelBgStyle: { fill: "transparent" },
  },
  {
    id: "lb-id",
    source: "n_id",
    target: "loop",
    type: "smoothstep",
    style: { stroke: "#475569", strokeDasharray: "4 2", strokeWidth: 1 },
  },
  {
    id: "lb-if",
    source: "n_if",
    target: "loop",
    type: "smoothstep",
    style: { stroke: "#475569", strokeDasharray: "4 2", strokeWidth: 1 },
  },
  {
    id: "lb-print",
    source: "n_print",
    target: "loop",
    type: "smoothstep",
    style: { stroke: "#475569", strokeDasharray: "4 2", strokeWidth: 1 },
  },
  {
    id: "lb-goto",
    source: "n_goto",
    target: "loop",
    type: "smoothstep",
    style: { stroke: "#475569", strokeDasharray: "4 2", strokeWidth: 1 },
  },
  {
    id: "lb-fetch",
    source: "loop",
    target: "fetch",
    type: "smoothstep",
    style: { stroke: "#475569", strokeDasharray: "4 2", strokeWidth: 1 },
  },
];

function InterpreterFlow() {
  const [nodes, , onNodesChange] = useNodesState(iflowNodes);
  const [edges, , onEdgesChange] = useEdgesState(iflowEdges);

  return (
    <div
      style={{
        height: 530,
        width: "100%",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag={false}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        preventScrolling={false}
        proOptions={{ hideAttribution: true }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Static tree data for Parse Tree section
// ---------------------------------------------------------------------------

const TREE_ASSIGN: TreeJSON = {
  type: "internal",
  symbol: "program",
  children: [
    {
      type: "internal",
      symbol: "line",
      children: [
        { type: "leaf", kind: "LINE_NUM", value: "10", btype: 10, bval: 10 },
        {
          type: "internal",
          symbol: "statement",
          children: [
            {
              type: "internal",
              symbol: "assignment",
              children: [
                { type: "leaf", kind: "ID", value: "A", btype: 11, bval: 1 },
                { type: "leaf", kind: "EQ", value: "=", btype: 17, bval: 4 },
                {
                  type: "internal",
                  symbol: "expr",
                  children: [
                    {
                      type: "internal",
                      symbol: "term",
                      children: [
                        {
                          type: "leaf",
                          kind: "CONST",
                          value: "5",
                          btype: 12,
                          bval: 5,
                        },
                      ],
                    },
                    { type: "epsilon", symbol: "expr'" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: "internal",
      symbol: "line",
      children: [
        { type: "leaf", kind: "LINE_NUM", value: "20", btype: 10, bval: 20 },
        {
          type: "internal",
          symbol: "statement",
          children: [
            {
              type: "internal",
              symbol: "stop_stmt",
              children: [
                {
                  type: "leaf",
                  kind: "STOP",
                  value: "STOP",
                  btype: 16,
                  bval: 0,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const TREE_IF: TreeJSON = {
  type: "internal",
  symbol: "program",
  children: [
    {
      type: "internal",
      symbol: "line",
      children: [
        { type: "leaf", kind: "LINE_NUM", value: "10", btype: 10, bval: 10 },
        {
          type: "internal",
          symbol: "statement",
          children: [
            {
              type: "internal",
              symbol: "if_stmt",
              children: [
                { type: "leaf", kind: "IF", value: "IF", btype: 13, bval: 0 },
                {
                  type: "internal",
                  symbol: "cond",
                  children: [
                    {
                      type: "internal",
                      symbol: "term",
                      children: [
                        {
                          type: "leaf",
                          kind: "ID",
                          value: "A",
                          btype: 11,
                          bval: 1,
                        },
                      ],
                    },
                    {
                      type: "internal",
                      symbol: "cmpop",
                      children: [
                        {
                          type: "leaf",
                          kind: "LT",
                          value: "<",
                          btype: 17,
                          bval: 3,
                        },
                      ],
                    },
                    {
                      type: "internal",
                      symbol: "term",
                      children: [
                        {
                          type: "leaf",
                          kind: "ID",
                          value: "B",
                          btype: 11,
                          bval: 2,
                        },
                      ],
                    },
                  ],
                },
                {
                  type: "leaf",
                  kind: "CONST",
                  value: "30",
                  btype: 14,
                  bval: 30,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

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
  ["more", ["$"], "อยู่ขวาสุดใน program"],
  ["line", ["LINE_NUM", "$"], "FIRST(more)−{ε} ∪ FOLLOW(more)"],
  ["statement", ["LINE_NUM", "$"], "อยู่ขวาสุดใน line"],
  ["assignment", ["LINE_NUM", "$"], "รับค่าจาก FOLLOW(statement)"],
  ["expr", ["LINE_NUM", "$"], "อยู่ขวาสุดใน assignment"],
  ["expr′", ["LINE_NUM", "$"], "อยู่ขวาสุดใน expr"],
  ["addop", ["ID", "CONST"], "ตามด้วย term"],
  [
    "term",
    ["+", "−", "<", "=", "CONST", "LINE_NUM", "$"],
    "ปรากฏในหลายตำแหน่ง",
  ],
  ["if_stmt", ["LINE_NUM", "$"], "รับค่าจาก FOLLOW(statement)"],
  ["cond", ["CONST"], "if_stmt → IF cond CONST"],
  ["cmpop", ["ID", "CONST"], "ตามด้วย term ใน cond"],
  ["print_stmt", ["LINE_NUM", "$"], "รับค่าจาก FOLLOW(statement)"],
  ["goto_stmt", ["LINE_NUM", "$"], "รับค่าจาก FOLLOW(statement)"],
  ["stop_stmt", ["LINE_NUM", "$"], "รับค่าจาก FOLLOW(statement)"],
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
  ["#line", 10, "หมายเลขบรรทัดของโปรแกรม (1–1000)"],
  ["#id", 11, "ดัชนีตัวแปร 1–26 (A=1 … Z=26)"],
  ["#const", 12, "ค่าคงที่จำนวนเต็ม 0–100"],
  ["#if", 13, "0"],
  ["#goto", 14, "หมายเลขบรรทัดปลายทาง"],
  ["#print", 15, "0"],
  ["#stop", 16, "0"],
  ["#op", 17, "1=+  2=−  3=<  4=="],
];
