"""
Lexer for the Retro Basic language.

Public API:
    lex(source: str) -> list[list[Token]]
        Tokenises the entire source text and returns a list-of-lists,
        one inner list per non-empty source line.
"""

import re

from .constants import (
    TOK_LINE_NUM, TOK_ID, TOK_CONST,
    TOK_IF, TOK_GOTO, TOK_PRINT, TOK_STOP,
    TOK_PLUS, TOK_MINUS, TOK_LT, TOK_EQ,
)
from .token import Token

# ---------------------------------------------------------------------------
# Master regex – order matters; longer / more-specific patterns come first
# ---------------------------------------------------------------------------
_TOKEN_RE = re.compile(
    r'(?P<NUMBER>\b\d+\b)'
    r'|(?P<IF>\bIF\b)'
    r'|(?P<GOTO>\bGOTO\b)'
    r'|(?P<PRINT>\bPRINT\b)'
    r'|(?P<STOP>\bSTOP\b)'
    r'|(?P<ID>[A-Z])'
    r'|(?P<PLUS>\+)'
    r'|(?P<MINUS>-)'
    r'|(?P<LT><)'
    r'|(?P<EQ>=)'
    r'|(?P<SKIP>[ \t]+)'
    r'|(?P<NEWLINE>\n)'
    r'|(?P<MISMATCH>.)'
)

# Map regex group names to token kinds for non-NUMBER groups
_KIND_MAP = {
    'IF':    TOK_IF,
    'GOTO':  TOK_GOTO,
    'PRINT': TOK_PRINT,
    'STOP':  TOK_STOP,
    'ID':    TOK_ID,
    'PLUS':  TOK_PLUS,
    'MINUS': TOK_MINUS,
    'LT':    TOK_LT,
    'EQ':    TOK_EQ,
}


def _lex_line(raw_line: str, source_lineno: int) -> list:
    """Tokenise one source line; returns a list of Token objects."""
    tokens = []
    first_token = True

    for m in _TOKEN_RE.finditer(raw_line):
        group = m.lastgroup
        text  = m.group()

        if group in ('SKIP', 'NEWLINE'):
            continue

        if group == 'MISMATCH':
            raise SyntaxError(
                f'Unexpected character {text!r} on source line {source_lineno}'
            )

        if group == 'NUMBER':
            num = int(text)
            kind = TOK_LINE_NUM if first_token else TOK_CONST
            tokens.append(Token(kind, num, source_lineno))
        else:
            tokens.append(Token(_KIND_MAP[group], text, source_lineno))

        first_token = False

    return tokens


def lex(source: str) -> list:
    """
    Tokenise the entire source text.

    Returns a list-of-lists: each inner list contains the tokens for one
    non-empty source line.
    """
    result = []
    for lineno, raw in enumerate(source.splitlines(), start=1):
        stripped = raw.strip()
        if not stripped:
            continue
        toks = _lex_line(stripped, lineno)
        if toks:
            result.append(toks)
    return result
