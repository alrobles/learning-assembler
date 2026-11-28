/**
 * Mini-emulador x86_64 didáctico a nivel de bytes (BigInt 64-bit).
 * Decodifica y ejecuta los bytes reales emitidos por GNU `as` / `gcc -O2`
 * para los programas de 01-arithmetic (add, sub, mul, div y lea).
 *
 * Sin dependencias externas: funciona en navegador (ES module) y en Node.js.
 */

const MASK64 = (1n << 64n) - 1n;
const SIGN64 = 1n << 63n;
const I64_MIN = -(1n << 63n);
const I64_MAX = (1n << 63n) - 1n;

export const REG_NAMES = ["rax", "rcx", "rdx", "rbx", "rsp", "rbp", "rsi", "rdi"];

export function toU64(v) {
  return BigInt(v) & MASK64;
}

export function toI64(v) {
  const u = toU64(v);
  return u >= SIGN64 ? u - (1n << 64n) : u;
}

export function fmtHex64(v) {
  return "0x" + toU64(v).toString(16).padStart(16, "0");
}

export function fmtBin8(b) {
  return (b & 0xff).toString(2).padStart(8, "0");
}

export function fmtHex8(b) {
  return (b & 0xff).toString(16).padStart(2, "0");
}

/**
 * Catálogo de programas: los bytes exactos verificados con objcopy/objdump en Nivel 5.
 */
export const PROGRAMS = {
  add: {
    id: "add",
    title: "01 · Sumar (add_i64)",
    short: "add",
    expr: "a + b",
    bytes: [0x48, 0x89, 0xf8, 0x48, 0x01, 0xf0, 0xc3],
    defaultA: 2,
    defaultB: 3,
    note: "Dos instrucciones (mov + add): mov no toca RFLAGS; solo add actualiza las banderas.",
    levels: {
      intent: "add_i64(a, b) -> a + b\nEnteros con signo de 64 bits (complemento a dos).",
      python: "def add_i64(a: int, b: int) -> int:\n    return a + b\n\n# CPython bytecode:\n# LOAD_FAST 0 (a)\n# LOAD_FAST 1 (b)\n# BINARY_OP 0 (+)\n# RETURN_VALUE",
      r: "add_i64 <- function(a, b) a + b\n\n# R bytecode:\n# GETVAR.OP a\n# GETVAR.OP b\n# ADD.OP\n# RETURN.OP",
      c: "int64_t add_i64(int64_t a, int64_t b) {\n    return a + b;\n}",
      gccO0: "push rbp\nmov  rbp, rsp\nmov  QWORD PTR [rbp-8], rdi\nmov  QWORD PTR [rbp-16], rsi\nmov  rdx, QWORD PTR [rbp-8]\nmov  rax, QWORD PTR [rbp-16]\nadd  rax, rdx\npop  rbp\nret",
      gccO2: "endbr64\nlea  rax, [rdi+rsi]   ; ¡truco del compilador!\nret",
      asm: "add_i64:\n    mov rax, rdi   ; rax = a\n    add rax, rsi   ; rax = a + b\n    ret            ; devuelve rax",
    },
    expected: (a, b) => toI64(toI64(a) + toI64(b)),
  },
  sub: {
    id: "sub",
    title: "02 · Restar (sub_i64)",
    short: "sub",
    expr: "a - b",
    bytes: [0x48, 0x89, 0xf8, 0x48, 0x29, 0xf0, 0xc3],
    defaultA: 10,
    defaultB: 3,
    note: "Idéntico a add salvo un único byte: 0x01 → 0x29.",
    levels: {
      intent: "sub_i64(a, b) -> a - b\nObserva cómo SF y CF reaccionan cuando b > a.",
      python: "def sub_i64(a: int, b: int) -> int:\n    return a - b\n\n# CPython bytecode:\n# LOAD_FAST 0 (a)\n# LOAD_FAST 1 (b)\n# BINARY_OP 10 (-)\n# RETURN_VALUE",
      r: "sub_i64 <- function(a, b) a - b\n\n# R bytecode:\n# GETVAR.OP a\n# GETVAR.OP b\n# SUB.OP\n# RETURN.OP",
      c: "int64_t sub_i64(int64_t a, int64_t b) {\n    return a - b;\n}",
      gccO0: "push rbp\nmov  rbp, rsp\nmov  QWORD PTR [rbp-8], rdi\nmov  QWORD PTR [rbp-16], rsi\nmov  rax, QWORD PTR [rbp-8]\nsub  rax, QWORD PTR [rbp-16]\npop  rbp\nret",
      gccO2: "endbr64\nmov  rax, rdi\nsub  rax, rsi\nret",
      asm: "sub_i64:\n    mov rax, rdi   ; rax = a\n    sub rax, rsi   ; rax = a - b\n    ret            ; devuelve rax",
    },
    expected: (a, b) => toI64(toI64(a) - toI64(b)),
  },
  mul: {
    id: "mul",
    title: "03 · Multiplicar (mul_i64)",
    short: "mul",
    expr: "a * b",
    bytes: [0x48, 0x89, 0xf8, 0x48, 0x0f, 0xaf, 0xc6, 0xc3],
    defaultA: -6,
    defaultB: 7,
    note: "Usa un opcode de dos bytes (0f af) para multiplicación con signo.",
    levels: {
      intent: "mul_i64(a, b) -> a * b\nMultiplicación entera con signo (64 bits bajos).",
      python: "def mul_i64(a: int, b: int) -> int:\n    return a * b\n\n# CPython bytecode:\n# LOAD_FAST 0 (a)\n# LOAD_FAST 1 (b)\n# BINARY_OP 5 (*)\n# RETURN_VALUE",
      r: "mul_i64 <- function(a, b) a * b\n\n# R bytecode:\n# GETVAR.OP a\n# GETVAR.OP b\n# MUL.OP\n# RETURN.OP",
      c: "int64_t mul_i64(int64_t a, int64_t b) {\n    return a * b;\n}",
      gccO0: "push rbp\nmov  rbp, rsp\nmov  QWORD PTR [rbp-8], rdi\nmov  QWORD PTR [rbp-16], rsi\nmov  rax, QWORD PTR [rbp-8]\nimul rax, QWORD PTR [rbp-16]\npop  rbp\nret",
      gccO2: "endbr64\nmov  rax, rdi\nimul rax, rsi\nret",
      asm: "mul_i64:\n    mov  rax, rdi  ; rax = a\n    imul rax, rsi  ; rax = a * b\n    ret            ; devuelve rax",
    },
    expected: (a, b) => toI64(toI64(a) * toI64(b)),
  },
  div: {
    id: "div",
    title: "04 · Dividir (div_i64)",
    short: "div",
    expr: "trunc(a / b)",
    bytes: [0x48, 0x89, 0xf8, 0x48, 0x99, 0x48, 0xf7, 0xfe, 0xc3],
    defaultA: -7,
    defaultB: 2,
    note: "cqo extiende el signo de rax a rdx:rax (128 bits) antes de idiv rsi.",
    levels: {
      intent: "div_i64(a, b) -> trunc(a / b), con b != 0.\nEjemplo clave: -7 / 2 = -3 (residuo -1 en rdx).",
      python: "def div_i64(a: int, b: int) -> int:\n    # Truncación hacia cero (Python // redondea hacia -∞)\n    q = abs(a) // abs(b)\n    return -q if (a < 0) ^ (b < 0) else q",
      r: "div_i64 <- function(a, b) trunc(a / b)",
      c: "int64_t div_i64(int64_t a, int64_t b) {\n    return a / b;\n}",
      gccO0: "push rbp\nmov  rbp, rsp\nmov  QWORD PTR [rbp-8], rdi\nmov  QWORD PTR [rbp-16], rsi\nmov  rax, QWORD PTR [rbp-8]\ncqo\nidiv QWORD PTR [rbp-16]\npop  rbp\nret",
      gccO2: "endbr64\nmov  rax, rdi\ncqo\nidiv rsi\nret",
      asm: "div_i64:\n    mov  rax, rdi  ; dividendo 'a' en rax\n    cqo            ; extiende signo de rax -> rdx:rax (128b)\n    idiv rsi       ; rax = cociente, rdx = residuo\n    ret            ; devuelve cociente en rax",
    },
    expected: (a, b) => {
      const aS = toI64(a);
      const bS = toI64(b);
      if (bS === 0n || (aS === I64_MIN && bS === -1n)) return null;
      return aS / bS;
    },
  },
  add_lea: {
    id: "add_lea",
    title: "Bonus · GCC -O2 (lea)",
    short: "lea",
    expr: "a + b (sin flags)",
    bytes: [0x48, 0x8d, 0x04, 0x37, 0xc3],
    defaultA: 2,
    defaultB: 3,
    note: "5 bytes en total: GCC usa lea rax, [rdi+rsi] para sumar en 1 instrucción sin tocar RFLAGS.",
    levels: {
      intent: "Misma suma a + b, pero compilada por GCC -O2 con el truco LEA.",
      python: "def add_i64(a: int, b: int) -> int:\n    return a + b",
      r: "add_i64 <- function(a, b) a + b",
      c: "int64_t add_i64(int64_t a, int64_t b) {\n    return a + b;\n}",
      gccO0: "mov rdx, [rbp-8]\nmov rax, [rbp-16]\nadd rax, rdx",
      gccO2: "lea rax, [rdi+rsi]  ; 48 8d 04 37\nret                 ; c3",
      asm: "add_i64_opt:\n    lea rax, [rdi+rsi] ; calcula rdi + rsi sin tocar flags\n    ret",
    },
    expected: (a, b) => toI64(toI64(a) + toI64(b)),
  },
};

/**
 * Decodifica una instrucción x86_64 desde `bytes` empezando en `offset`.
 * Devuelve metadatos completos para el emulador y el visualizador de bits.
 */
export function decodeAt(bytes, offset) {
  if (offset < 0 || offset >= bytes.length) return null;
  const b0 = bytes[offset];

  if (b0 === 0xc3) {
    return {
      offset,
      length: 1,
      mnemonic: "ret",
      kind: "ret",
      raw: [b0],
      parts: [{ byte: b0, role: "op", label: "OP (RET)" }],
      modrm: null,
      detail: "Saca la dirección de retorno de la pila hacia RIP y termina la función devolviendo RAX.",
    };
  }

  if (b0 === 0x48) {
    const b1 = bytes[offset + 1];

    // 48 99 -> cqo
    if (b1 === 0x99) {
      return {
        offset,
        length: 2,
        mnemonic: "cqo",
        kind: "cqo",
        raw: [b0, b1],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (CQO)" },
        ],
        modrm: null,
        detail: "Extiende el bit de signo (bit 63) de RAX a todos los bits de RDX: si RAX >= 0 → RDX = 0; si RAX < 0 → RDX = -1 (0xffffffffffffffff).",
      };
    }

    // 48 0f af <modrm> -> imul r64, r/m64
    if (b1 === 0x0f && bytes[offset + 2] === 0xaf) {
      const modrmByte = bytes[offset + 3];
      const modrm = parseModRM(modrmByte);
      const dst = REG_NAMES[modrm.reg];
      const src = REG_NAMES[modrm.rm];
      return {
        offset,
        length: 4,
        mnemonic: `imul ${dst}, ${src}`,
        kind: "imul",
        dst,
        src,
        raw: [b0, b1, 0xaf, modrmByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "ESC 0F" },
          { byte: 0xaf, role: "op", label: "OP (IMUL)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M" },
        ],
        modrm,
        detail: `Multiplica ${dst} × ${src} con signo y guarda los 64 bits bajos en ${dst}.`,
      };
    }

    // 48 8d <modrm> <sib> -> lea r64, [base+index*scale]
    if (b1 === 0x8d) {
      const modrmByte = bytes[offset + 2];
      const sibByte = bytes[offset + 3];
      const modrm = parseModRM(modrmByte);
      const scale = 1 << ((sibByte >> 6) & 0x3);
      const index = REG_NAMES[(sibByte >> 3) & 0x7];
      const base = REG_NAMES[sibByte & 0x7];
      const dst = REG_NAMES[modrm.reg];
      const expr = scale === 1 ? `[${base}+${index}]` : `[${base}+${index}*${scale}]`;
      return {
        offset,
        length: 4,
        mnemonic: `lea ${dst}, ${expr}`,
        kind: "lea",
        dst,
        base,
        index,
        scale,
        raw: [b0, b1, modrmByte, sibByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (LEA)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M" },
          { byte: sibByte, role: "sib", label: "SIB" },
        ],
        modrm,
        sib: { byte: sibByte, scale, index, base },
        detail: `Calcula la dirección efectiva ${base} + ${index} y la guarda en ${dst} sin tocar ninguna bandera de RFLAGS.`,
      };
    }

    // 48 89/01/29/f7 <modrm>
    const modrmByte = bytes[offset + 2];
    const modrm = parseModRM(modrmByte);
    const regName = REG_NAMES[modrm.reg];
    const rmName = REG_NAMES[modrm.rm];

    if (b1 === 0x89) {
      return {
        offset,
        length: 3,
        mnemonic: `mov ${rmName}, ${regName}`,
        kind: "mov",
        dst: rmName,
        src: regName,
        raw: [b0, b1, modrmByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (MOV)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M" },
        ],
        modrm,
        detail: `Copia el valor de 64 bits de ${regName} hacia ${rmName}. No modifica RFLAGS.`,
      };
    }

    if (b1 === 0x01) {
      return {
        offset,
        length: 3,
        mnemonic: `add ${rmName}, ${regName}`,
        kind: "add",
        dst: rmName,
        src: regName,
        raw: [b0, b1, modrmByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (ADD)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M" },
        ],
        modrm,
        detail: `Suma ${rmName} + ${regName}, guarda el resultado en ${rmName} y actualiza ZF, SF, OF y CF.`,
      };
    }

    if (b1 === 0x29) {
      return {
        offset,
        length: 3,
        mnemonic: `sub ${rmName}, ${regName}`,
        kind: "sub",
        dst: rmName,
        src: regName,
        raw: [b0, b1, modrmByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (SUB)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M" },
        ],
        modrm,
        detail: `Resta ${rmName} - ${regName}, guarda el resultado en ${rmName} y actualiza ZF, SF, OF y CF.`,
      };
    }

    if (b1 === 0xf7 && modrm.reg === 7) {
      return {
        offset,
        length: 3,
        mnemonic: `idiv ${rmName}`,
        kind: "idiv",
        src: rmName,
        raw: [b0, b1, modrmByte],
        parts: [
          { byte: b0, role: "rex", label: "REX.W" },
          { byte: b1, role: "op", label: "OP (GRP3)" },
          { byte: modrmByte, role: "modrm", label: "ModR/M (/7)" },
        ],
        modrm,
        detail: `Divide el entero de 128 bits RDX:RAX entre ${rmName} (con signo). Cociente → RAX, residuo → RDX.`,
      };
    }
  }

  throw new Error(`Opcode no soportado en offset ${offset}: 0x${fmtHex8(b0)}`);
}

export function parseModRM(byte) {
  return {
    byte,
    mod: (byte >> 6) & 0x3,
    reg: (byte >> 3) & 0x7,
    rm: byte & 0x7,
    modBits: ((byte >> 6) & 0x3).toString(2).padStart(2, "0"),
    regBits: ((byte >> 3) & 0x7).toString(2).padStart(3, "0"),
    rmBits: (byte & 0x7).toString(2).padStart(3, "0"),
  };
}

export function disassembleAll(bytes) {
  const list = [];
  let off = 0;
  while (off < bytes.length) {
    const ins = decodeAt(bytes, off);
    list.push(ins);
    off += ins.length;
  }
  return list;
}

/**
 * Máquina CPU x86_64 mínima con ejecución paso a paso.
 */
export class MiniCPU {
  constructor(programKey, a, b) {
    this.load(programKey, a, b);
  }

  load(programKey, a, b) {
    this.program = PROGRAMS[programKey];
    this.bytes = this.program.bytes;
    this.regs = {
      rax: 0n,
      rdi: toU64(a),
      rsi: toU64(b),
      rdx: 0n,
      rsp: 0x00007fffffffe000n,
      rip: 0n,
    };
    this.flags = { ZF: 0, SF: 0, OF: 0, CF: 0 };
    this.flagReasons = {
      ZF: "Estado inicial (0)",
      SF: "Estado inicial (0)",
      OF: "Estado inicial (0)",
      CF: "Estado inicial (0)",
    };
    this.halted = false;
    this.fault = null;
    this.stepCount = 0;
    this.lastChanged = new Set(["rdi", "rsi"]);
    this.lastInstruction = null;
    this.trace = [];
    this.history = [];
  }

  snapshot() {
    return {
      regs: { ...this.regs },
      flags: { ...this.flags },
      flagReasons: { ...this.flagReasons },
      halted: this.halted,
      fault: this.fault,
      stepCount: this.stepCount,
      lastChanged: new Set(this.lastChanged),
      lastInstruction: this.lastInstruction,
      traceLen: this.trace.length,
    };
  }

  canStepBack() {
    return this.history.length > 0;
  }

  stepBack() {
    if (!this.history.length) return false;
    const prev = this.history.pop();
    this.regs = prev.regs;
    this.flags = prev.flags;
    this.flagReasons = prev.flagReasons;
    this.halted = prev.halted;
    this.fault = prev.fault;
    this.stepCount = prev.stepCount;
    this.lastChanged = prev.lastChanged;
    this.lastInstruction = prev.lastInstruction;
    this.trace.length = prev.traceLen;
    return true;
  }

  peekInstruction() {
    if (this.halted || this.fault) return null;
    return decodeAt(this.bytes, Number(this.regs.rip));
  }

  step() {
    if (this.halted || this.fault) return null;
    const ins = this.peekInstruction();
    if (!ins) {
      this.halted = true;
      return null;
    }

    this.history.push(this.snapshot());
    const changed = new Set();
    const nextRip = this.regs.rip + BigInt(ins.length);

    if (ins.kind === "mov") {
      this.regs[ins.dst] = this.regs[ins.src];
      changed.add(ins.dst);
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "add") {
      const aU = this.regs[ins.dst];
      const bU = this.regs[ins.src];
      const aS = toI64(aU);
      const bS = toI64(bU);
      const sumU = aU + bU;
      const resU = sumU & MASK64;
      const resS = toI64(resU);
      this.regs[ins.dst] = resU;
      this.flags.ZF = resU === 0n ? 1 : 0;
      this.flags.SF = resS < 0n ? 1 : 0;
      this.flags.CF = sumU > MASK64 ? 1 : 0;
      this.flags.OF = (aS > 0n && bS > 0n && resS < 0n) || (aS < 0n && bS < 0n && resS >= 0n) ? 1 : 0;
      this.flagReasons = {
        ZF: this.flags.ZF ? "Resultado igual a 0" : "Resultado distinto de 0",
        SF: this.flags.SF ? "Bit de signo (bit 63) = 1 (negativo)" : "Bit de signo (bit 63) = 0",
        CF: this.flags.CF ? "Acarreo al salir del bit 63 (suma sin signo >= 2^64)" : "Sin acarreo fuera del bit 63",
        OF: this.flags.OF ? "Desbordamiento con signo (cambió el signo esperado)" : "Sin desbordamiento con signo",
      };
      changed.add(ins.dst);
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "sub") {
      const aU = this.regs[ins.dst];
      const bU = this.regs[ins.src];
      const aS = toI64(aU);
      const bS = toI64(bU);
      const resU = (aU - bU) & MASK64;
      const resS = toI64(resU);
      this.regs[ins.dst] = resU;
      this.flags.ZF = resU === 0n ? 1 : 0;
      this.flags.SF = resS < 0n ? 1 : 0;
      this.flags.CF = aU < bU ? 1 : 0;
      this.flags.OF = (aS >= 0n && bS < 0n && resS < 0n) || (aS < 0n && bS >= 0n && resS >= 0n) ? 1 : 0;
      this.flagReasons = {
        ZF: this.flags.ZF ? "a == b → resultado 0" : "Resultado distinto de 0",
        SF: this.flags.SF ? "Bit de signo (bit 63) = 1 (negativo)" : "Bit de signo (bit 63) = 0",
        CF: this.flags.CF ? "Préstamo (borrow): a < b sin signo" : "Sin préstamo (a >= b sin signo)",
        OF: this.flags.OF ? "Desbordamiento con signo en resta" : "Sin desbordamiento con signo",
      };
      changed.add(ins.dst);
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "imul") {
      const aS = toI64(this.regs[ins.dst]);
      const bS = toI64(this.regs[ins.src]);
      const full = aS * bS;
      const resU = toU64(full);
      const resS = toI64(resU);
      this.regs[ins.dst] = resU;
      const overflow = full !== resS ? 1 : 0;
      this.flags.OF = overflow;
      this.flags.CF = overflow;
      this.flags.SF = null;
      this.flags.ZF = null;
      this.flagReasons = {
        ZF: "Indefinida por arquitectura x86_64 tras imul",
        SF: "Indefinida por arquitectura x86_64 tras imul",
        CF: overflow ? "El producto excede 64 bits con signo" : "El producto cabe en 64 bits con signo",
        OF: overflow ? "El producto excede 64 bits con signo" : "El producto cabe en 64 bits con signo",
      };
      changed.add(ins.dst);
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "cqo") {
      const aS = toI64(this.regs.rax);
      this.regs.rdx = aS < 0n ? MASK64 : 0n;
      changed.add("rdx");
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "idiv") {
      const divisor = toI64(this.regs[ins.src]);
      if (divisor === 0n) {
        this.fault = "#DE (Divide Error / SIGFPE): división entre cero en hardware x86_64.";
        this.halted = true;
        this.lastInstruction = ins;
        this.lastChanged = changed;
        return ins;
      }
      // Reconstruye el dividendo de 128 bits con signo rdx:rax
      const hi = toI64(this.regs.rdx);
      const lo = this.regs.rax;
      const dividend128 = (hi << 64n) | lo;
      const q = dividend128 / divisor; // BigInt trunca hacia cero, igual que idiv
      if (q < I64_MIN || q > I64_MAX) {
        this.fault = "#DE (Divide Error / SIGFPE): cociente fuera de rango de int64_t (ej. INT64_MIN / -1).";
        this.halted = true;
        this.lastInstruction = ins;
        this.lastChanged = changed;
        return ins;
      }
      const r = dividend128 % divisor;
      this.regs.rax = toU64(q);
      this.regs.rdx = toU64(r);
      this.flags = { ZF: null, SF: null, OF: null, CF: null };
      this.flagReasons = {
        ZF: "Indefinida por arquitectura x86_64 tras idiv",
        SF: "Indefinida por arquitectura x86_64 tras idiv",
        OF: "Indefinida por arquitectura x86_64 tras idiv",
        CF: "Indefinida por arquitectura x86_64 tras idiv",
      };
      changed.add("rax");
      changed.add("rdx");
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "lea") {
      const sum = (this.regs[ins.base] + this.regs[ins.index] * BigInt(ins.scale)) & MASK64;
      this.regs[ins.dst] = sum;
      changed.add(ins.dst);
      this.regs.rip = nextRip;
      changed.add("rip");
    } else if (ins.kind === "ret") {
      this.regs.rsp = (this.regs.rsp + 8n) & MASK64;
      changed.add("rsp");
      this.halted = true;
    }

    this.stepCount += 1;
    this.lastChanged = changed;
    this.lastInstruction = ins;
    this.trace.push({ step: this.stepCount, mnemonic: ins.mnemonic, rax: toI64(this.regs.rax), rdx: toI64(this.regs.rdx) });
    return ins;
  }

  run(maxSteps = 32) {
    let n = 0;
    while (!this.halted && !this.fault && n < maxSteps) {
      this.step();
      n += 1;
    }
    return toI64(this.regs.rax);
  }
}
