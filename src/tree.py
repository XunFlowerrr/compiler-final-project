"""
Parse tree node types for the Retro Basic LL(1) grammar.

Three kinds of node:

    Internal  — a non-terminal that was expanded into children
    Leaf      — a matched terminal token, optionally annotated with the
                B-code cell pair (btype, bval) it should emit
    Epsilon   — an ε production (no tokens consumed, no B-code emitted)

The annotation on Leaf is set by the parser at construction time because the
correct B-code type depends on syntactic context (e.g. a CONST consumed as
a jump target in IF/GOTO emits {#goto, n}, not {#const, n}).

ASCII example for:  10 A = 1

    Internal('program')
    └── Internal('line')
        ├── Leaf(LINE_NUM=10)  → (10, 10)
        └── Internal('statement')
            └── Internal('assignment')
                ├── Leaf(ID='A')  → (11, 1)
                ├── Leaf(EQ='=')  → (17, 4)
                └── Internal('expr')
                    ├── Internal('term')
                    │   └── Leaf(CONST=1)  → (12, 1)
                    └── Epsilon("expr'")
"""

from __future__ import annotations
from dataclasses import dataclass, field


@dataclass
class Leaf:
    """A matched terminal token.

    btype / bval hold the B-code pair to emit.
    If btype is None the token is purely syntactic (e.g. the GOTO keyword
    itself) and produces no output.
    """
    token: object               # Token instance from token.py
    btype: int | None = None    # B-code type  (None → no emission)
    bval:  int | None = None    # B-code value (None → no emission)


@dataclass
class Epsilon:
    """An ε (empty) production.  Carries the non-terminal name for display."""
    symbol: str


@dataclass
class Internal:
    """A non-terminal node with an ordered list of child nodes."""
    symbol:   str
    children: list = field(default_factory=list)   # list[Internal | Leaf | Epsilon]


# ---------------------------------------------------------------------------
# Pretty-printer (useful for debugging and visualisation)
# ---------------------------------------------------------------------------

def format_tree(node: Internal | Leaf | Epsilon, indent: int = 0) -> str:
    """Return an indented text representation of the parse tree."""
    pad = '  ' * indent
    if isinstance(node, Epsilon):
        return f'{pad}ε  [{node.symbol}]\n'
    if isinstance(node, Leaf):
        ann = f'  → ({node.btype}, {node.bval})' if node.btype is not None else '  [syntactic]'
        return f'{pad}[{node.token.kind}  {node.token.value!r}]{ann}\n'
    # Internal node
    lines = [f'{pad}{node.symbol}\n']
    for child in node.children:
        lines.append(format_tree(child, indent + 1))
    return ''.join(lines)


def tree_to_dict(node: Internal | Leaf | Epsilon) -> dict:
    """Serialise a parse tree to a plain dict (JSON-safe)."""
    if isinstance(node, Epsilon):
        return {"type": "epsilon", "symbol": node.symbol}
    if isinstance(node, Leaf):
        return {
            "type": "leaf",
            "kind": node.token.kind,
            "value": str(node.token.value),
            "btype": node.btype,
            "bval": node.bval,
        }
    return {
        "type": "internal",
        "symbol": node.symbol,
        "children": [tree_to_dict(c) for c in node.children],
    }
