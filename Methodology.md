Methodology
ในส่วนนี้จะอธิบายถึงขั้นตอนและเทคนิคที่ใช้ในการสร้าง Compiler สำหรับภาษา Retro Basic โดยแบ่งลำดับการทำงานออกเป็น 4 ขั้นตอนหลัก ดังนี้:
(รายละเอียดของแต่ละขั้นตอน และตัวอย่างภาพประกอบจะอยู่ในหน้าถัดๆไป)

## 1. Lexical Analysis (Scanner)

ขั้นตอนแรกคือการอ่านไฟล์นามสกุล `.bas` และนำมาตัดแบ่งเป็น Tokens โดยตัวสแกนเนอร์จะทำการแยกแยะส่วนประกอบต่างๆ ของภาษา

**เทคนิค:** ใช้ **master regex** เพียงตัวเดียว (`re.compile(...)`) ที่ประกอบด้วย named groups เรียงตามลำดับความสำคัญ โดยกฎที่ specific กว่า (เช่น keyword `IF`, `GOTO`) จะอยู่ก่อน pattern ทั่วไป (เช่น `ID = [A-Z]`) เพื่อให้การ match ถูกต้อง

**Context-sensitive NUMBER:** ตัวเลข (`\b\d+\b`) ที่เป็น token แรกของบรรทัดจะถูก classify เป็น `LINE_NUM` (หมายเลขบรรทัด) ส่วนตัวเลขที่เหลือในบรรทัดเดียวกันจะเป็น `CONST` โดย Lexer ติดตาม flag `first_token` ต่อบรรทัด

**Output:** `list[list[Token]]` — list ชั้นนอกคือบรรทัด, list ชั้นในคือ tokens ในบรรทัดนั้น โดย whitespace และ newline จะถูกข้ามไปโดยอัตโนมัติ

---

## 2. Syntax Analysis (Parsing)

เนื่องจาก Grammar ของ Retro Basic ถูกออกแบบและปรับปรุงให้เป็น LL(1) จึงเลือกใช้วิธี **Recursive Descent Parsing** ในการตรวจสอบโครงสร้างประโยค โดยสร้างฟังก์ชันแยกตาม Non-terminals ใน Grammar

- **Lookahead:** ใช้การอ่าน Token ล่วงหน้า 1 ตำแหน่ง (lookahead = 1) เพื่อตัดสินใจเลือกกฎ (Production Rule) ที่ถูกต้อง
- **Error Handling:** หากพบ Token ที่ไม่ตรงตาม Grammar โปรแกรมจะหยุดทำงานและแจ้งข้อผิดพลาดทันที (`SyntaxError` พร้อมหมายเลขบรรทัด)

**Grammar Transformations ที่ทำก่อน Implement:**
- **Left Factoring** — `program → line program | line` แปลงเป็น `program → line more` / `more → line more | ε`
- **Left Recursion Elimination** — `expr → expr addop term | term` แปลงเป็น `expr → term expr'` / `expr' → addop term | ε`

---

## 3. Semantic Analysis & Internal Data Structure

### โครงสร้างข้อมูล: Annotated Parse Tree

Parser ไม่เพียงแค่ตรวจสอบ syntax แต่ยังสร้าง **annotated parse tree** พร้อมกันเลย โดยใช้ 3 dataclass ที่นิยามใน `tree.py`:

| Class | บทบาท | Fields หลัก |
|---|---|---|
| `Internal` | โหนด non-terminal | `symbol: str`, `children: list` |
| `Leaf` | โหนด terminal (token ที่ match) | `token`, `btype: int\|None`, `bval: int\|None` |
| `Epsilon` | โหนดว่าง (ε production) | `symbol: str` |

### B-code Annotation บน Leaf

Semantic action เกิดขึ้น **ระหว่าง parse** โดย parser annotate แต่ละ `Leaf` ด้วย B-code pair `(btype, bval)` ทันที เพราะ B-code type ที่ถูกต้องขึ้นอยู่กับ **syntactic context**:

- `CONST` ที่อยู่หลัง `IF` หรือ `GOTO` → emit เป็น `(BTYPE_GOTO, N)` (jump target)
- `CONST` ที่อยู่ใน expression → emit เป็น `(BTYPE_CONST, N)`
- `EQ` (`=`) ใน assignment → emit เป็น `(BTYPE_OP, 4)` (operator)
- Keywords เช่น `IF`, `GOTO`, `PRINT` → `btype = None` (syntactic only, ไม่ emit)

---

## 4. Code Generation (B-code Emission)

### รูปแบบ B-code

B-code คือ flat array ของ integer คู่ `(type, value)` ต่อเนื่องกัน สิ้นสุดด้วย sentinel `0` หนึ่งตัว

```
10 A = 1        →   10 10  11 1  17 4  12 1
20 PRINT A      →   10 20  15 0  11 1
30 STOP         →   10 30  16 0
                →   0
```

ตัวเลข type codes: `10`=#line, `11`=#id, `12`=#const, `13`=#if, `14`=#goto, `15`=#print, `16`=#stop, `17`=#op

### กระบวนการ Emit

Codegen (`codegen_tree.py`) ทำ **pre-order traversal** ของ parse tree:
- `Internal` node → เดิน children ตามลำดับ (ไม่ emit อะไรเอง)
- `Leaf` node → ถ้า `btype is not None` → append `btype`, `bval` ลงใน output list
- `Epsilon` node → ข้ามไป (silent)

เนื่องจาก parser สร้าง annotation ไว้ครบแล้ว codegen จึงเป็นเพียง **pure traversal** ไม่มี logic เพิ่มเติม

---

## Extra: Interpreter

Interpreter (`interpreter.py`) รับ flat B-code array และ execute โดยใช้ **fetch-decode-execute loop**:

**State ขณะ runtime:**
- `pc` — program counter (index ใน array, เดิน step ละ 2 เพราะแต่ละ token คือ pair)
- `mem[1..26]` — ตัวแปร A(1)–Z(26) เก็บเป็น integer, initialize เป็น 0 ทั้งหมด
- `line_map` — `dict {line_number: pc_index}` สร้างจาก pre-scan ครั้งเดียวก่อน run เพื่อให้ `GOTO`/`IF` jump ได้ใน O(1)

**การทำงานแต่ละ statement:**
- ทุก statement เริ่มด้วย `(#line, N)` → pc ข้ามไป 2
- ดู type ของ cell ถัดไปเพื่อ dispatch:
  - `#id` → assignment: อ่าน variable, ข้าม `(#op,=)`, evaluate expression, เก็บค่า
  - `#if` → evaluate condition, ถ้า true ให้ `pc = line_map[target]`
  - `#print` → evaluate operand, append ผลลัพธ์เป็น string ลงใน output list
  - `#goto` → `pc = line_map[target]`
  - `#stop` → break loop

