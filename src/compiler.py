"""
Compiler pipeline – routes between the two available parser strategies.

Strategy A (default)  use_tree=False
    Table-driven LL(1) stack parser (parser_direct) with embedded semantic
    actions.  Emits B-code inline during the parse — no tree is built.

Strategy B            use_tree=True
    Recursive-descent tree parser (parser_tree) that builds a full annotated
    parse tree, then walks it with codegen_tree to produce the same B-code.

Both strategies produce identical B-code output.

Public API:
    compile_source(source, use_tree=False) -> list[int]
        Raw B-code integer list (no trailing sentinel).

    compile_and_format(source, use_tree=False) -> str
        Formatted B-code text ready to print or write to a file.
"""

from .lexer         import lex
from .parser_direct import Parser       as DirectParser
from .parser_tree   import TreeParser
from .codegen_tree  import emit_bcode   as emit_from_tree
from .codegen       import format_bcode


def compile_source(source: str, use_tree: bool = False) -> list:
    """Compile a Retro Basic source string; return the raw B-code integer list."""
    token_lines = lex(source)
    if use_tree:
        tree = TreeParser().parse_program(token_lines)
        return emit_from_tree(tree)
    return DirectParser().parse_program(token_lines)


def compile_and_format(source: str, use_tree: bool = False) -> str:
    """Compile and return the formatted B-code text (includes trailing 0)."""
    return format_bcode(compile_source(source, use_tree))
