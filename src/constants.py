# ---------------------------------------------------------------------------
# B-code type codes
# ---------------------------------------------------------------------------
BTYPE_LINE  = 10  # #line
BTYPE_ID    = 11  # #id
BTYPE_CONST = 12  # #const
BTYPE_IF    = 13  # #if
BTYPE_GOTO  = 14  # #goto
BTYPE_PRINT = 15  # #print
BTYPE_STOP  = 16  # #stop
BTYPE_OP    = 17  # #op

# ---------------------------------------------------------------------------
# Operator value codes (used as the value half of an #op cell)
# ---------------------------------------------------------------------------
OP_ADD = 1  # +
OP_SUB = 2  # -
OP_LT  = 3  # <
OP_EQ  = 4  # =

# ---------------------------------------------------------------------------
# Token kind strings (used by the lexer)
# ---------------------------------------------------------------------------
TOK_LINE_NUM = 'LINE_NUM'  # integer 1..1000 at the start of a line
TOK_ID       = 'ID'        # single uppercase letter A..Z
TOK_CONST    = 'CONST'     # integer 0..100
TOK_IF       = 'IF'
TOK_GOTO     = 'GOTO'
TOK_PRINT    = 'PRINT'
TOK_STOP     = 'STOP'
TOK_PLUS     = 'PLUS'
TOK_MINUS    = 'MINUS'
TOK_LT       = 'LT'
TOK_EQ       = 'EQ'
TOK_EOF      = 'EOF'
