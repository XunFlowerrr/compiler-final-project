# Quick Start

## Use the pre-built binary (macOS ARM64, no Python needed)

```bash
./retrobasic examples/print1-10.bas          # สำหรับ compile เป็น B-code
./retrobasic --run examples/fibonacci.bas    # สำหรับ compile และ run interpreter

cat examples/print1-10.bas | ./retrobasic            # อ่านจาก stdin
cat examples/fibonacci.bas | ./retrobasic --run      # stdin + run
```

6633104921 Tanit Yodsirawong

---


# Retro Basic Compiler

A compiler for **Retro Basic** — a minimal line-numbered language inspired by 4K Microsoft BASIC.
It reads a `.bas` source file and outputs **B-code**: a flat stream of integer pairs `(type, value)`
that a runtime interpreter can execute directly.

Built as a final project for a Compiler course.
The full technical write-up lives in [`Methodology.md`](Methodology.md).

---

## Project Structure

```
compiler-final-project/
├── main.py                 # CLI entry point
├── src/
│   ├── lexer.py            # Tokeniser (master-regex scanner)
│   ├── parser_tree.py      # LL(1) recursive-descent parser → parse tree
│   ├── parser_direct.py    # Alternative: direct LL(1) stack-based parser
│   ├── codegen_tree.py     # B-code emitter (pre-order tree traversal)
│   ├── codegen.py          # B-code formatter (groups by source line)
│   ├── interpreter.py      # B-code interpreter (fetch-decode-execute)
│   ├── compiler.py         # compile_source / compile_and_format helpers
│   ├── tree.py             # Parse tree node types (Internal, Leaf, Epsilon)
│   ├── token.py            # Token type constants
│   └── constants.py        # B-code type code constants
├── examples/               # Sample .bas programs
│   ├── small/              # Minimal one-construct examples (for tree viz)
│   └── *.bas               # Full example programs
├── dist/
│   └── retrobasic          # Pre-built macOS ARM64 executable
├── tools/
│   └── graph-visualizer/   # React/Vite parse-tree visualizer + grammar docs
└── Methodology.md          # Compiler design write-up (Thai)
```

---

## Quick Start

### Prerequisites

- [uv](https://github.com/astral-sh/uv) (Python package manager)

```bash
# install dependencies
uv sync
```

### Run the compiler

```bash
# compile to stdout
uv run main.py examples/print1-10.bas

# compile to a file
uv run main.py examples/fibonacci.bas output.txt

# compile and run the output immediately
uv run main.py --run examples/sum1-10.bas

# pipe source from stdin
cat examples/print1-10.bas | uv run main.py
cat examples/fibonacci.bas | uv run main.py --run
```

### Use the pre-built binary (macOS ARM64, no Python needed)

```bash
./dist/retrobasic examples/print1-10.bas
./dist/retrobasic --run examples/fibonacci.bas

# stdin also works with the binary
cat examples/fibonacci.bas | ./dist/retrobasic --run
```

---

## CLI Options

```
uv run main.py [options] <source.bas> [output.txt]
cat <source.bas> | uv run main.py [options]
```

| Option | Description |
|---|---|
| *(none)* | Compile `source.bas`, write B-code to stdout (or `output.txt` if given) |
| `--run` | Compile and immediately interpret — prints the program's output |
| `--dump-tree` | Print the annotated parse tree as JSON (for the graph visualizer) |
| `--tree` | Force tree-based parser (default when `--dump-tree` is used) |

**Stdin support:** when no file argument is given and input is piped, the compiler reads from stdin.
All options (`--run`, `--dump-tree`, `--tree`) work the same way.
If called interactively with no arguments, usage help is printed and the program exits.

---

## Output Format

B-code is a sequence of space-separated integers, one source line per output line,
terminated by a single `0` sentinel.

```
10 A = 1        →  10 10  11 1  17 4  12 1
20 PRINT A      →  10 20  15 0  11 1
30 STOP         →  10 30  16 0
                →  0
```

Each token is a pair `(type, value)`.  Type codes:

| Code | Symbol | Value |
|---|---|---|
| 10 | `#line` | source line number |
| 11 | `#id` | variable index (A=1 … Z=26) |
| 12 | `#const` | integer constant |
| 13 | `#if` | 0 |
| 14 | `#goto` | target line number |
| 15 | `#print` | 0 |
| 16 | `#stop` | 0 |
| 17 | `#op` | 1=`+` 2=`−` 3=`<` 4=`=` |

---

## Graph Visualizer

A browser-based tool to visualise parse trees and browse the grammar reference.

```bash
cd tools/graph-visualizer
pnpm install
pnpm dev
```

Then paste the JSON output of `--dump-tree` into the visualizer:

```bash
uv run main.py --dump-tree examples/small/if-branch.bas
```

---

## Examples

| File | What it demonstrates |
|---|---|
| `examples/print1-10.bas` | Loop with IF + GOTO, PRINT |
| `examples/sum1-10.bas` | Accumulator loop |
| `examples/fibonacci.bas` | Multi-variable iteration |
| `examples/small/assign.bas` | Single assignment (minimal tree) |
| `examples/small/if-branch.bas` | IF branch (minimal tree) |
| `examples/small/expr.bas` | Binary expression `A = B + 3` |

