"""
B-code interpreter for Retro Basic.

The professor's spec states that B-code exists "to help speed up the run-time
interpreter".  This module is that interpreter: a fetch-decode-execute loop
over the flat integer B-code array.

Execution model
---------------
  pc         – program counter (index into the flat bcode list, steps by 2
               because every token is a 2-cell tuple)
  mem[1..26] – integer variables A(1) … Z(26), all initialised to 0
  line_map   – dict {line_number: pc_index} built in one pre-scan; used to
               resolve GOTO / IF targets in O(1)

Statement patterns (how the B-code for each statement looks at runtime)
-----------------------------------------------------------------------
  assignment : (#line,N) (#id,v)  (#op,=) <expr>
  if         : (#line,N) (#if,0)  <cond>  (#goto,T)
  print      : (#line,N) (#print,0) (#id,v)
  goto       : (#line,N) (#goto,T)
  stop       : (#line,N) (#stop,0)

  <expr> = (#id|#const,a) [ (#op,op) (#id|#const,b) ]   op ∈ {+,-}
  <cond> = (#id|#const,a)   (#op,op) (#id|#const,b)     op ∈ {<,=}
"""

from .constants import (
    BTYPE_LINE, BTYPE_ID, BTYPE_CONST,
    BTYPE_IF, BTYPE_GOTO, BTYPE_PRINT, BTYPE_STOP, BTYPE_OP,
    OP_ADD, OP_SUB, OP_LT, OP_EQ,
)


class Interpreter:
    def __init__(self, bcode: list[int]) -> None:
        self._bc = bcode
        self._mem: list[int] = [0] * 27   # indices 1-26 → A-Z
        self._line_map: dict[int, int] = {}
        self._build_line_map()

    # ------------------------------------------------------------------
    # Pre-pass: build line-number → pc index table
    # ------------------------------------------------------------------

    def _build_line_map(self) -> None:
        bc = self._bc
        i = 0
        while i < len(bc):
            if bc[i] == BTYPE_LINE:
                self._line_map[bc[i + 1]] = i
            i += 2

    # ------------------------------------------------------------------
    # Low-level helpers
    # ------------------------------------------------------------------

    def _type(self, pc: int) -> int:
        return self._bc[pc]

    def _val(self, pc: int) -> int:
        return self._bc[pc + 1]

    def _read_operand(self, pc: int) -> tuple[int, int]:
        """Consume a #id or #const token; return (integer_value, next_pc)."""
        t, v = self._bc[pc], self._bc[pc + 1]
        if t == BTYPE_ID:
            return self._mem[v], pc + 2
        if t == BTYPE_CONST:
            return v, pc + 2
        raise RuntimeError(f'Expected operand (#id/#const) at pc={pc}, got type={t}')

    # ------------------------------------------------------------------
    # Expression and condition evaluators
    # ------------------------------------------------------------------

    def _eval_expr(self, pc: int) -> tuple[int, int]:
        """Evaluate an arithmetic expression; return (value, next_pc).

        Grammar:  expr → operand [ (+|-) operand ]
        """
        lhs, pc = self._read_operand(pc)
        if pc < len(self._bc) and self._type(pc) == BTYPE_OP:
            op = self._val(pc)
            if op in (OP_ADD, OP_SUB):
                pc += 2
                rhs, pc = self._read_operand(pc)
                return (lhs + rhs if op == OP_ADD else lhs - rhs), pc
        return lhs, pc

    def _eval_cond(self, pc: int) -> tuple[bool, int]:
        """Evaluate a condition; return (truth_value, next_pc).

        Grammar:  cond → operand (<|=) operand
        """
        lhs, pc = self._read_operand(pc)
        op = self._val(pc); pc += 2
        rhs, pc = self._read_operand(pc)
        if op == OP_LT:
            return lhs < rhs, pc
        if op == OP_EQ:
            return lhs == rhs, pc
        raise RuntimeError(f'Unknown condition operator {op}')

    # ------------------------------------------------------------------
    # Main execution loop
    # ------------------------------------------------------------------

    def run(self) -> list[str]:
        """Execute the B-code.  Returns a list of printed output strings."""
        output: list[str] = []
        pc = 0
        bc = self._bc

        while pc < len(bc):
            # Every statement starts with a (#line, N) cell pair
            if self._type(pc) != BTYPE_LINE:
                raise RuntimeError(f'Expected #line at pc={pc}, got type={self._type(pc)}')
            pc += 2  # consume (#line, N)

            stmt = self._type(pc)

            # ---- assignment:  (#id, v) (#op,=) <expr> ----------------
            if stmt == BTYPE_ID:
                var = self._val(pc); pc += 2
                pc += 2                              # skip (#op, =)
                val, pc = self._eval_expr(pc)
                self._mem[var] = val

            # ---- if:  (#if,0) <cond> (#goto, T) ----------------------
            elif stmt == BTYPE_IF:
                pc += 2                              # skip (#if, 0)
                cond, pc = self._eval_cond(pc)
                target = self._val(pc); pc += 2      # consume (#goto, T)
                if cond:
                    pc = self._line_map[target]

            # ---- print:  (#print,0) (#id, v) --------------------------
            elif stmt == BTYPE_PRINT:
                pc += 2                              # skip (#print, 0)
                val, pc = self._read_operand(pc)
                output.append(str(val))

            # ---- goto:  (#goto, T) ------------------------------------
            elif stmt == BTYPE_GOTO:
                target = self._val(pc)
                pc = self._line_map[target]

            # ---- stop -------------------------------------------------
            elif stmt == BTYPE_STOP:
                break

            else:
                raise RuntimeError(
                    f'Unknown statement type {stmt} at pc={pc - 2}'
                )

        return output


def interpret(bcode: list[int]) -> list[str]:
    """Convenience wrapper: compile B-code list, execute, return output lines."""
    return Interpreter(bcode).run()
