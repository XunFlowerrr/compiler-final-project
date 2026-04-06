# Retro Basic Compiler

Translates a Retro Basic source file (`.bas`) into B-code — a tokenised
integer stream suitable for a runtime interpreter.

---

## Usage

```
uv run main.py <source.bas> [output.txt]
```

If no output file is given, B-code is written to stdout.

---

## Step 1 — Define the Grammar

Production rules in BNF.  Terminals are written in `UPPER_CASE` or quoted.

**Token domains**

| Token | Meaning |
|---|---|
| `LINE_NUM` | Integer 1–1000 that appears as the **first token** of a source line |
| `ID` | Single uppercase letter A–Z (variable name) |
| `CONST` | Integer 0–100, or an inline jump-target line number inside a statement |

**Original grammar**

```
program    →  line+

line       →  LINE_NUM  statement

statement  →  assignment
           |  if_stmt
           |  print_stmt
           |  goto_stmt
           |  stop_stmt

assignment →  ID  =  expr

expr       →  term  addop  term
           |  term

addop      →  +  |  -

term       →  ID  |  CONST

if_stmt    →  IF  cond  CONST

cond       →  term  cmpop  term

cmpop      →  <  |  =

print_stmt →  PRINT  ID

goto_stmt  →  GOTO  CONST

stop_stmt  →  STOP
```

---

## Step 2 — Make the Grammar Suitable for LL(1)

An LL(1) parser requires that at most one production can be chosen using
only the current lookahead token.  Two productions in the original grammar
need to be rewritten.

### 2.1 — Eliminate `line+` (unbounded repetition)

`program → line+` is not directly expressible as a single context-free
production.  Replace it with an explicit right-recursive rule and a nullable
helper:

```
program  →  line more

more     →  line more      -- one or more additional lines
         |  ε              -- no more lines (end of input)
```

### 2.2 — Left-factor `expr`

`expr → term addop term | term` has the same FIRST set for both alternatives
(`{ID, CONST}`), so the parser cannot choose between them from the lookahead
alone.  Factor out the common prefix `term`:

```
expr   →  term expr'

expr'  →  addop term      -- arithmetic operator present
        |  ε              -- no operator (single-term expression)
```

### Final LL(1) grammar

```
program    →  line more

more       →  line more
           |  ε

line       →  LINE_NUM  statement

statement  →  assignment
           |  if_stmt
           |  print_stmt
           |  goto_stmt
           |  stop_stmt

assignment →  ID  =  expr

expr       →  term  expr'

expr'      →  addop  term
           |  ε

addop      →  +  |  -

term       →  ID  |  CONST

if_stmt    →  IF  cond  CONST

cond       →  term  cmpop  term

cmpop      →  <  |  =

print_stmt →  PRINT  ID

goto_stmt  →  GOTO  CONST

stop_stmt  →  STOP
```

---

## Step 3 — FIRST and FOLLOW Sets

### FIRST Sets

FIRST(A) is the set of terminals that can begin a string derived from A.
`ε` is included when A can derive the empty string.

| Non-terminal | FIRST |
|---|---|
| program | { LINE_NUM } |
| more | { LINE_NUM, ε } |
| line | { LINE_NUM } |
| statement | { ID, IF, PRINT, GOTO, STOP } |
| assignment | { ID } |
| expr | { ID, CONST } |
| expr' | { +, −, ε } |
| addop | { +, − } |
| term | { ID, CONST } |
| if_stmt | { IF } |
| cond | { ID, CONST } |
| cmpop | { <, = } |
| print_stmt | { PRINT } |
| goto_stmt | { GOTO } |
| stop_stmt | { STOP } |

### FOLLOW Sets

FOLLOW(A) is the set of terminals that can appear immediately after A in
some sentential form.  `$` denotes end-of-input.

| Non-terminal | FOLLOW | Derivation |
|---|---|---|
| program | { $ } | Start symbol |
| more | { $ } | `program → line more`; more is rightmost → inherits FOLLOW(program) |
| line | { LINE_NUM, $ } | `more → line more`: FIRST(more)−{ε} = {LINE_NUM}, plus FOLLOW(more) = {$} because ε ∈ FIRST(more) |
| statement | { LINE_NUM, $ } | `line → LINE_NUM statement`; rightmost → inherits FOLLOW(line) |
| assignment | { LINE_NUM, $ } | Inherits FOLLOW(statement) |
| expr | { LINE_NUM, $ } | `assignment → ID = expr`; rightmost → inherits FOLLOW(assignment) |
| expr' | { LINE_NUM, $ } | `expr → term expr'`; rightmost → inherits FOLLOW(expr) |
| addop | { ID, CONST } | `expr' → addop term`; followed by term, so FIRST(term) = {ID, CONST} |
| term | { +, −, <, =, CONST, LINE_NUM, $ } | In `expr → term expr'`: FIRST(expr')−{ε} = {+,−}, plus FOLLOW(expr') = {LN,$} because ε ∈ FIRST(expr'). In `cond → term cmpop term`: first term → FIRST(cmpop) = {<,=}; second term → FOLLOW(cond) = {CONST} |
| if_stmt | { LINE_NUM, $ } | Inherits FOLLOW(statement) |
| cond | { CONST } | `if_stmt → IF cond CONST`; cond is immediately followed by terminal CONST |
| cmpop | { ID, CONST } | `cond → term cmpop term`; followed by term, so FIRST(term) = {ID, CONST} |
| print_stmt | { LINE_NUM, $ } | Inherits FOLLOW(statement) |
| goto_stmt | { LINE_NUM, $ } | Inherits FOLLOW(statement) |
| stop_stmt | { LINE_NUM, $ } | Inherits FOLLOW(statement) |

---

## Step 4 — Numbered Productions and Parsing Table

### 4.1 — Numbered Productions

| # | Production |
|---|---|
| 1 | program → line more |
| 2 | more → line more |
| 3 | more → ε |
| 4 | line → LINE_NUM statement |
| 5 | statement → assignment |
| 6 | statement → if_stmt |
| 7 | statement → print_stmt |
| 8 | statement → goto_stmt |
| 9 | statement → stop_stmt |
| 10 | assignment → ID = expr |
| 11 | expr → term expr' |
| 12 | expr' → addop term |
| 13 | expr' → ε |
| 14 | addop → + |
| 15 | addop → − |
| 16 | term → ID |
| 17 | term → CONST |
| 18 | if_stmt → IF cond CONST |
| 19 | cond → term cmpop term |
| 20 | cmpop → < |
| 21 | cmpop → = |
| 22 | print_stmt → PRINT ID |
| 23 | goto_stmt → GOTO CONST |
| 24 | stop_stmt → STOP |

### 4.2 — How table entries are derived

For each production **A → α** (rule *n*):
- For every terminal **a** in FIRST(α): set M[A, a] = *n*
- If **ε ∈ FIRST(α)**: for every terminal **b** in FOLLOW(A): set M[A, b] = *n*

### 4.3 — LL(1) Parsing Table

Column headers: **LN** = LINE_NUM, **ID** = variable, **CN** = CONST,
**IF** = keyword IF, **PR** = PRINT, **GT** = GOTO, **ST** = STOP,
**+** / **−** / **<** / **=** = operators, **$** = end of input.

Cells contain the rule number to apply.  Empty cells are parse errors.

| Non-terminal | LN | ID | CN | IF | PR | GT | ST | + | − | < | = | $ |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **program** | 1 | | | | | | | | | | | |
| **more** | 2 | | | | | | | | | | | 3 |
| **line** | 4 | | | | | | | | | | | |
| **statement** | | 5 | | 6 | 7 | 8 | 9 | | | | | |
| **assignment** | | 10 | | | | | | | | | | |
| **expr** | | 11 | 11 | | | | | | | | | |
| **expr'** | 13 | | | | | | | 12 | 12 | | | 13 |
| **addop** | | | | | | | | 14 | 15 | | | |
| **term** | | 16 | 17 | | | | | | | | | |
| **if_stmt** | | | | 18 | | | | | | | | |
| **cond** | | 19 | 19 | | | | | | | | | |
| **cmpop** | | | | | | | | | | 20 | 21 | |
| **print_stmt** | | | | | 22 | | | | | | | |
| **goto_stmt** | | | | | | 23 | | | | | | |
| **stop_stmt** | | | | | | | 24 | | | | | |

Every cell has at most one entry — **no conflicts** — confirming the grammar is **LL(1)**.

---

## B-code Type Codes

| Symbol | Code | Value |
|---|---|---|
| `#line` | 10 | source line number (1–1000) |
| `#id` | 11 | variable index 1–26 (A=1 … Z=26) |
| `#const` | 12 | integer constant 0–100 |
| `#if` | 13 | 0 |
| `#goto` | 14 | target line number |
| `#print` | 15 | 0 |
| `#stop` | 16 | 0 |
| `#op` | 17 | 1=`+`  2=`−`  3=`<`  4=`=` |

Each token is stored as two consecutive 32-bit cells **(type, value)**.
The B-code stream is terminated by a single `0` sentinel.
