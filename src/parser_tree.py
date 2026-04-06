"""
Recursive-descent parser that builds an annotated parse tree.

Returns a tree of Internal / Leaf / Epsilon nodes (defined in tree.py).
Each Leaf is annotated at construction time with the B-code cell pair
(btype, bval) it should emit, so the codegen is a pure leaf traversal.

Public API:
    TreeParser.parse_program(token_lines) -> Internal
        Accepts the list-of-lists from the lexer and returns the root
        Internal('program') node.

Grammar rules applied:
    (1)  program    →  line+
    (4)  line       →  LINE_NUM statement
    (5-9) statement →  assignment | if_stmt | print_stmt | goto_stmt | stop_stmt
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
    TOK_PLUS, TOK_MINUS, TOK_LT, TOK_EQ,
)
from .token import Token, EOF_TOKEN
from .tree  import Internal, Leaf, Epsilon


class TreeParser:
    """
    Recursive-descent parser that mirrors the LL(1) grammar exactly.
    Each parse method returns a subtree node.
    """

    def __init__(self):
        self._toks: list = []
        self._pos:  int  = 0

    # -----------------------------------------------------------------------
    # Helpers
    # -----------------------------------------------------------------------

    @staticmethod
    def _id_ref(letter: str) -> int:
        """Map uppercase letter → 1-based index (A=1 … Z=26)."""
        return ord(letter) - ord('A') + 1

    def _peek(self) -> Token:
        if self._pos < len(self._toks):
            return self._toks[self._pos]
        return EOF_TOKEN

    def _consume(self, expected_kind: str = None) -> Token:
        tok = self._peek()
        if expected_kind and tok.kind != expected_kind:
            raise SyntaxError(
                f'Line {tok.lineno}: expected {expected_kind}, '
                f'got {tok.kind} ({tok.value!r})'
            )
        self._pos += 1
        return tok

    # -----------------------------------------------------------------------
    # Public entry point
    # -----------------------------------------------------------------------

    def parse_program(self, token_lines: list) -> Internal:
        """Parse all token lines; return the root Internal('program') node."""
        line_nodes = []
        for line_tokens in token_lines:
            self._toks = line_tokens
            self._pos  = 0
            line_nodes.append(self._parse_line())
        return Internal('program', line_nodes)

    # -----------------------------------------------------------------------
    # Grammar rules  (each returns an Internal or Epsilon node)
    # -----------------------------------------------------------------------

    def _parse_line(self) -> Internal:
        # line → LINE_NUM statement
        ln_tok = self._consume(TOK_LINE_NUM)
        stmt   = self._parse_statement()
        return Internal('line', [
            Leaf(ln_tok, BTYPE_LINE, ln_tok.value),
            stmt,
        ])

    def _parse_statement(self) -> Internal:
        # statement → assignment | if_stmt | print_stmt | goto_stmt | stop_stmt
        tok = self._peek()
        if tok.kind == TOK_ID:
            child = self._parse_assignment()
        elif tok.kind == TOK_IF:
            child = self._parse_if_stmt()
        elif tok.kind == TOK_PRINT:
            child = self._parse_print_stmt()
        elif tok.kind == TOK_GOTO:
            child = self._parse_goto_stmt()
        elif tok.kind == TOK_STOP:
            child = self._parse_stop_stmt()
        else:
            raise SyntaxError(
                f'Line {tok.lineno}: unexpected token {tok.kind} ({tok.value!r})'
            )
        return Internal('statement', [child])

    def _parse_assignment(self) -> Internal:
        # assignment → ID = expr
        id_tok = self._consume(TOK_ID)
        eq_tok = self._consume(TOK_EQ)
        expr   = self._parse_expr()
        return Internal('assignment', [
            Leaf(id_tok, BTYPE_ID, self._id_ref(id_tok.value)),
            Leaf(eq_tok, BTYPE_OP, OP_EQ),
            expr,
        ])

    def _parse_expr(self) -> Internal:
        # expr → term expr'
        term      = self._parse_term()
        expr_tail = self._parse_expr_tail()
        return Internal('expr', [term, expr_tail])

    def _parse_expr_tail(self) -> Internal | Epsilon:
        # expr' → addop term  |  ε
        tok = self._peek()
        if tok.kind in (TOK_PLUS, TOK_MINUS):
            addop = self._parse_addop()
            term  = self._parse_term()
            return Internal("expr'", [addop, term])
        return Epsilon("expr'")

    def _parse_addop(self) -> Internal:
        # addop → +  |  −
        tok = self._consume()   # PLUS or MINUS
        op_val = OP_ADD if tok.kind == TOK_PLUS else OP_SUB
        return Internal('addop', [Leaf(tok, BTYPE_OP, op_val)])

    def _parse_term(self) -> Internal:
        # term → ID  |  CONST
        tok = self._peek()
        if tok.kind == TOK_ID:
            self._consume()
            return Internal('term', [Leaf(tok, BTYPE_ID, self._id_ref(tok.value))])
        if tok.kind == TOK_CONST:
            self._consume()
            return Internal('term', [Leaf(tok, BTYPE_CONST, tok.value)])
        raise SyntaxError(
            f'Line {tok.lineno}: expected id or constant, '
            f'got {tok.kind} ({tok.value!r})'
        )

    def _parse_if_stmt(self) -> Internal:
        # if_stmt → IF cond CONST
        # The trailing CONST is the jump target → emits {#goto, n}
        if_tok  = self._consume(TOK_IF)
        cond    = self._parse_cond()
        tgt_tok = self._consume(TOK_CONST)
        return Internal('if_stmt', [
            Leaf(if_tok,  BTYPE_IF,   0),
            cond,
            Leaf(tgt_tok, BTYPE_GOTO, tgt_tok.value),
        ])

    def _parse_cond(self) -> Internal:
        # cond → term cmpop term
        lhs   = self._parse_term()
        cmpop = self._parse_cmpop()
        rhs   = self._parse_term()
        return Internal('cond', [lhs, cmpop, rhs])

    def _parse_cmpop(self) -> Internal:
        # cmpop → <  |  =
        tok = self._peek()
        if tok.kind not in (TOK_LT, TOK_EQ):
            raise SyntaxError(
                f'Line {tok.lineno}: expected < or = in condition, '
                f'got {tok.kind}'
            )
        self._consume()
        op_val = OP_LT if tok.kind == TOK_LT else OP_EQ
        return Internal('cmpop', [Leaf(tok, BTYPE_OP, op_val)])

    def _parse_print_stmt(self) -> Internal:
        # print_stmt → PRINT ID
        print_tok = self._consume(TOK_PRINT)
        id_tok    = self._consume(TOK_ID)
        return Internal('print_stmt', [
            Leaf(print_tok, BTYPE_PRINT, 0),
            Leaf(id_tok,    BTYPE_ID,    self._id_ref(id_tok.value)),
        ])

    def _parse_goto_stmt(self) -> Internal:
        # goto_stmt → GOTO CONST
        # The GOTO keyword itself produces no B-code; the CONST emits {#goto, n}
        goto_tok = self._consume(TOK_GOTO)
        tgt_tok  = self._consume(TOK_CONST)
        return Internal('goto_stmt', [
            Leaf(goto_tok, None,       None),              # syntactic only
            Leaf(tgt_tok,  BTYPE_GOTO, tgt_tok.value),
        ])

    def _parse_stop_stmt(self) -> Internal:
        # stop_stmt → STOP
        stop_tok = self._consume(TOK_STOP)
        return Internal('stop_stmt', [Leaf(stop_tok, BTYPE_STOP, 0)])
