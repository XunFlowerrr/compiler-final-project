"""
Tree-walk B-code emitter.

Performs a pre-order traversal of the parse tree produced by TreeParser
and collects B-code cell pairs from annotated Leaf nodes.

Internal nodes are structural only — they contribute nothing to the output.
Epsilon nodes are structural only — they are silently skipped.
Leaf nodes emit one (btype, bval) pair when btype is not None.

Public API:
    emit_bcode(root: Internal) -> list[int]
        Returns the flat B-code integer list for the whole program.
"""

from .tree import Internal, Leaf, Epsilon


def emit_bcode(node) -> list:
    """Walk the parse tree and return the flat B-code integer list."""
    bcode: list = []
    _walk(node, bcode)
    return bcode


def _walk(node, bcode: list) -> None:
    if isinstance(node, Leaf):
        if node.btype is not None:
            bcode.append(node.btype)
            bcode.append(node.bval)
    elif isinstance(node, Internal):
        for child in node.children:
            _walk(child, bcode)
    # Epsilon: nothing to emit — intentional fall-through
