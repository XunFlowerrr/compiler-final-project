from .constants import TOK_EOF


class Token:
    """A single lexical token produced by the lexer."""

    def __init__(self, kind: str, value, lineno: int = 0):
        self.kind   = kind    # one of the TOK_* constants
        self.value  = value   # raw value (int for numbers, str for identifiers/keywords)
        self.lineno = lineno  # 1-based source line number, for error messages

    def __repr__(self) -> str:
        return f'Token({self.kind}, {self.value!r})'


EOF_TOKEN = Token(TOK_EOF, None)
