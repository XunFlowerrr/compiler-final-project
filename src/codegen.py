"""
B-code output formatter.

Public API:
    format_bcode(bcode: list[int]) -> str
        Converts a flat B-code integer list into printable text.
        Each source line's cells appear on their own output line, followed
        by a lone '0' sentinel line.
"""

from .constants import BTYPE_LINE


def format_bcode(bcode: list) -> str:
    """
    Group B-code cell pairs back into per-source-line chunks and format them
    as space-separated integers.  A '0' sentinel is appended on its own line.
    """
    chunks = []
    current: list = []

    for i in range(0, len(bcode), 2):
        btype = bcode[i]
        bval  = bcode[i + 1]
        if btype == BTYPE_LINE and current:
            chunks.append(current)
            current = [btype, bval]
        else:
            current.extend([btype, bval])

    if current:
        chunks.append(current)

    lines = [' '.join(map(str, chunk)) for chunk in chunks]
    lines.append('0')
    return '\n'.join(lines)
