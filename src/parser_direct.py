"""
Table-driven LL(1) stack-based parser for the Retro Basic language.

The parser uses an explicit stack and the LL(1) parsing table (rule numbers
from the README) to derive a parse.  Semantic action symbols are interleaved
with grammar symbols on the stack; when an action symbol reaches the top of
the stack it fires immediately, emitting the appropriate B-code cell pair.

Public API:
    Parser.parse_program(token_lines) -> list[int]
        Accepts the list-of-lists produced by the lexer, flattens it into
        a single token stream, and returns the flat B-code integer list.

LL(1) grammar used:
    (1)  program    →  line more
    (2)  more       →  line more
    (3)  more       →  ε
    (4)  line       →  LINE_NUM statement
    (5)  statement  →  assignment
    (6)  statement  →  if_stmt
    (7)  statement  →  print_stmt
    (8)  statement  →  goto_stmt
    (9)  statement  →  stop_stmt
    (10) assignment →  ID = expr
    (11) expr       →  term expr'
    (12) expr'      →  addop term
    (13) expr'      →  ε
    (14) addop      →  +
    (15) addop      →  −
    (16) term       →  ID
    (17) term       →  CONST
    (18) if_stmt    →  IF cond CONST
    (19) cond       →  term cmpop term
    (20) cmpop      →  <
    (21) cmpop      →  =
    (22) print_stmt →  PRINT ID
    (23) goto_stmt  →  GOTO CONST
    (24) stop_stmt  →  STOP
"""

from .constants import (
    BTYPE_LINE, BTYPE_ID, BTYPE_CONST,
    BTYPE_IF, BTYPE_GOTO, BTYPE_PRINT, BTYPE_STOP, BTYPE_OP,
    OP_ADD, OP_SUB, OP_LT, OP_EQ,
    TOK_LINE_NUM, TOK_ID, TOK_CONST,
    TOK_IF, TOK_GOTO, TOK_PRINT, TOK_STOP,
    TOK_PLUS, TOK_MINUS, TOK_LT, TOK_EQ, TOK_EOF,
)
from .token import Token, EOF_TOKEN

# ---------------------------------------------------------------------------
# Non-terminal symbols
# ---------------------------------------------------------------------------
NT_PROGRAM    = 'program'
NT_MORE       = 'more'
NT_LINE       = 'line'
NT_STATEMENT  = 'statement'
NT_ASSIGNMENT = 'assignment'
NT_EXPR       = 'expr'
NT_EXPR_TAIL  = "expr'"
NT_ADDOP      = 'addop'
NT_TERM       = 'term'
NT_IF_STMT    = 'if_stmt'
NT_COND       = 'cond'
NT_CMPOP      = 'cmpop'
NT_PRINT_STMT = 'print_stmt'
NT_GOTO_STMT  = 'goto_stmt'
NT_STOP_STMT  = 'stop_stmt'

# ---------------------------------------------------------------------------
# Semantic action symbols  (prefix '@' keeps them disjoint from terminals
# and non-terminals)
# ---------------------------------------------------------------------------
ACT_EMIT_LINE   = '@line'    # emit {#line,  last_tok.value}
ACT_EMIT_ID     = '@id'      # emit {#id,    id_ref(last_tok.value)}
ACT_EMIT_CONST  = '@const'   # emit {#const, last_tok.value}
ACT_EMIT_IF     = '@if'      # emit {#if,    0}
ACT_EMIT_GOTO   = '@goto'    # emit {#goto,  last_tok.value}
ACT_EMIT_PRINT  = '@print'   # emit {#print, 0}
ACT_EMIT_STOP   = '@stop'    # emit {#stop,  0}
ACT_EMIT_OP_EQ  = '@op_eq'   # emit {#op,    4}  (=)
ACT_EMIT_OP_ADD = '@op_add'  # emit {#op,    1}  (+)
ACT_EMIT_OP_SUB = '@op_sub'  # emit {#op,    2}  (-)
ACT_EMIT_OP_LT  = '@op_lt'   # emit {#op,    3}  (<)

_ACTION_SYMBOLS = frozenset({
    ACT_EMIT_LINE, ACT_EMIT_ID, ACT_EMIT_CONST,
    ACT_EMIT_IF, ACT_EMIT_GOTO, ACT_EMIT_PRINT, ACT_EMIT_STOP,
    ACT_EMIT_OP_EQ, ACT_EMIT_OP_ADD, ACT_EMIT_OP_SUB, ACT_EMIT_OP_LT,
})

# ---------------------------------------------------------------------------
# Productions
# Rule number -> RHS as a list of symbols (left to right).
# Terminals are the TOK_* strings, non-terminals are NT_* strings, actions
# are ACT_* strings.  An empty list means the production derives ε.
# ---------------------------------------------------------------------------
PRODUCTIONS = {
    1:  [NT_LINE, NT_MORE],
    2:  [NT_LINE, NT_MORE],
    3:  [],                                                            # more → ε
    4:  [TOK_LINE_NUM, ACT_EMIT_LINE, NT_STATEMENT],
    5:  [NT_ASSIGNMENT],
    6:  [NT_IF_STMT],
    7:  [NT_PRINT_STMT],
    8:  [NT_GOTO_STMT],
    9:  [NT_STOP_STMT],
    10: [TOK_ID, ACT_EMIT_ID, TOK_EQ, ACT_EMIT_OP_EQ, NT_EXPR],
    11: [NT_TERM, NT_EXPR_TAIL],
    12: [NT_ADDOP, NT_TERM],
    13: [],                                                            # expr' → ε
    14: [TOK_PLUS,  ACT_EMIT_OP_ADD],
    15: [TOK_MINUS, ACT_EMIT_OP_SUB],
    16: [TOK_ID,    ACT_EMIT_ID],
    17: [TOK_CONST, ACT_EMIT_CONST],
    18: [TOK_IF, ACT_EMIT_IF, NT_COND, TOK_CONST, ACT_EMIT_GOTO],
    19: [NT_TERM, NT_CMPOP, NT_TERM],
    20: [TOK_LT, ACT_EMIT_OP_LT],
    21: [TOK_EQ, ACT_EMIT_OP_EQ],
    22: [TOK_PRINT, ACT_EMIT_PRINT, TOK_ID, ACT_EMIT_ID],
    23: [TOK_GOTO, TOK_CONST, ACT_EMIT_GOTO],
    24: [TOK_STOP, ACT_EMIT_STOP],
}

# ---------------------------------------------------------------------------
# LL(1) Parsing Table
# M[non_terminal][token_kind] -> rule number
# A missing key means a parse error.
# ---------------------------------------------------------------------------
TABLE = {
    NT_PROGRAM: {
        TOK_LINE_NUM: 1,
    },
    NT_MORE: {
        TOK_LINE_NUM: 2,
        TOK_EOF:      3,
    },
    NT_LINE: {
        TOK_LINE_NUM: 4,
    },
    NT_STATEMENT: {
        TOK_ID:    5,
        TOK_IF:    6,
        TOK_PRINT: 7,
        TOK_GOTO:  8,
        TOK_STOP:  9,
    },
    NT_ASSIGNMENT: {
        TOK_ID: 10,
    },
    NT_EXPR: {
        TOK_ID:    11,
        TOK_CONST: 11,
    },
    NT_EXPR_TAIL: {
        TOK_LINE_NUM: 13,   # FOLLOW(expr') → ε
        TOK_PLUS:     12,
        TOK_MINUS:    12,
        TOK_EOF:      13,   # FOLLOW(expr') → ε
    },
    NT_ADDOP: {
        TOK_PLUS:  14,
        TOK_MINUS: 15,
    },
    NT_TERM: {
        TOK_ID:    16,
        TOK_CONST: 17,
    },
    NT_IF_STMT: {
        TOK_IF: 18,
    },
    NT_COND: {
        TOK_ID:    19,
        TOK_CONST: 19,
    },
    NT_CMPOP: {
        TOK_LT: 20,
        TOK_EQ: 21,
    },
    NT_PRINT_STMT: {
        TOK_PRINT: 22,
    },
    NT_GOTO_STMT: {
        TOK_GOTO: 23,
    },
    NT_STOP_STMT: {
        TOK_STOP: 24,
    },
}

_NON_TERMINALS = frozenset(TABLE.keys())

# Sentinel placed at the bottom of the stack to detect acceptance
_STACK_BOTTOM = '$'


class Parser:
    """
    LL(1) table-driven parser with an explicit push-down stack.

    Algorithm:
        1. Initialise stack = [_STACK_BOTTOM, NT_PROGRAM].
        2. Repeat:
           a. If top == _STACK_BOTTOM and lookahead == EOF → accept.
           b. If top is an action symbol → fire it (emit B-code), pop.
           c. If top is a non-terminal → look up TABLE[top][lookahead],
              pop top, push RHS symbols in reverse order.
           d. If top is a terminal → must match lookahead; consume input.
    """

    def __init__(self):
        self._bcode: list = []

    # -----------------------------------------------------------------------
    # Helpers
    # -----------------------------------------------------------------------

    @staticmethod
    def _id_ref(letter: str) -> int:
        """Map uppercase letter → 1-based index (A=1 … Z=26)."""
        return ord(letter) - ord('A') + 1

    def _emit(self, btype: int, bval: int) -> None:
        self._bcode.append(btype)
        self._bcode.append(bval)

    def _execute_action(self, action: str, last_tok: Token) -> None:
        """Fire a semantic action using the most-recently consumed token."""
        if action == ACT_EMIT_LINE:
            self._emit(BTYPE_LINE,  last_tok.value)
        elif action == ACT_EMIT_ID:
            self._emit(BTYPE_ID,    self._id_ref(last_tok.value))
        elif action == ACT_EMIT_CONST:
            self._emit(BTYPE_CONST, last_tok.value)
        elif action == ACT_EMIT_IF:
            self._emit(BTYPE_IF,    0)
        elif action == ACT_EMIT_GOTO:
            self._emit(BTYPE_GOTO,  last_tok.value)
        elif action == ACT_EMIT_PRINT:
            self._emit(BTYPE_PRINT, 0)
        elif action == ACT_EMIT_STOP:
            self._emit(BTYPE_STOP,  0)
        elif action == ACT_EMIT_OP_EQ:
            self._emit(BTYPE_OP,    OP_EQ)
        elif action == ACT_EMIT_OP_ADD:
            self._emit(BTYPE_OP,    OP_ADD)
        elif action == ACT_EMIT_OP_SUB:
            self._emit(BTYPE_OP,    OP_SUB)
        elif action == ACT_EMIT_OP_LT:
            self._emit(BTYPE_OP,    OP_LT)

    # -----------------------------------------------------------------------
    # Public entry point
    # -----------------------------------------------------------------------

    def parse_program(self, token_lines: list) -> list:
        """
        Parse all token lines and return the flat B-code list.

        token_lines is a list-of-lists as produced by the lexer.
        The lines are flattened into a single token stream terminated by
        EOF_TOKEN before the stack-based driver runs.
        """
        self._bcode = []

        # Flatten all source lines into one token stream + EOF sentinel
        tokens: list = [tok for line in token_lines for tok in line]
        tokens.append(EOF_TOKEN)

        pos      = 0
        last_tok = EOF_TOKEN          # most recently consumed terminal

        # Stack: bottom sentinel first, start symbol on top
        stack: list = [_STACK_BOTTOM, NT_PROGRAM]

        while stack:
            top       = stack[-1]
            lookahead = tokens[pos]

            # ── acceptance ────────────────────────────────────────────────
            if top == _STACK_BOTTOM:
                if lookahead.kind == TOK_EOF:
                    break
                raise SyntaxError(
                    f'Line {lookahead.lineno}: unexpected token '
                    f'{lookahead.kind!r} after end of program'
                )

            # ── semantic action ───────────────────────────────────────────
            if top in _ACTION_SYMBOLS:
                stack.pop()
                self._execute_action(top, last_tok)

            # ── non-terminal: consult parsing table ───────────────────────
            elif top in _NON_TERMINALS:
                rule = TABLE[top].get(lookahead.kind)
                if rule is None:
                    raise SyntaxError(
                        f'Line {lookahead.lineno}: no production for '
                        f'{top!r} with lookahead {lookahead.kind!r} '
                        f'({lookahead.value!r})'
                    )
                stack.pop()
                # Push RHS symbols in reverse so the leftmost symbol ends up
                # on top of the stack
                for sym in reversed(PRODUCTIONS[rule]):
                    stack.append(sym)

            # ── terminal: must match lookahead ────────────────────────────
            else:
                if top != lookahead.kind:
                    raise SyntaxError(
                        f'Line {lookahead.lineno}: expected {top!r}, '
                        f'got {lookahead.kind!r} ({lookahead.value!r})'
                    )
                last_tok = lookahead
                stack.pop()
                pos += 1

        return self._bcode

