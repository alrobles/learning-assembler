/**
 * Motor de la Protocomputadora «Gravedad-8» (ISA de 1 byte · PC 4 bits · RAM 16 bytes).
 * Diseñado en consenso por reumanlab (Devin), reumanlab-gamma (Muse) y reumanlab-delta (Devin).
 *
 * Mapeo exacto 1-a-1 con el Ábaco de Gravedad:
 *   Q: 3 bits (0..7)    | M: 4 bits (0..15)   | A: 7 bits (0..127)
 *   ZF: NOR(Q) (1 si Q==0) | CF: overflow/borrow en A7
 */

export const OPCODE_TABLE = {
  0x0: "LOAD Q",
  0x1: "LOAD M",
  0x2: "CLR A",
  0x3: "ADD",
  0x4: "SUB",
  0x5: "Q_OP",   // 50 = DEC Q, 51 = INC Q
  0x6: "INC A",
  0x8: "JNZ",
  0x9: "JZ",
  0xa: "JC",
  0xf: "HALT",
};

export function fmtByte(b) {
  return (b & 0xff).toString(16).toUpperCase().padStart(2, "0");
}

export function decodeByte(byte) {
  const b = byte & 0xff;
  const hi = (b >> 4) & 0xf;
  const lo = b & 0xf;
  switch (hi) {
    case 0x0: return { byte: b, op: "LOAD_Q", arg: lo & 7, asm: `LOAD Q, ${lo & 7}`, action: `Ajusta Q1–Q3 = ${lo & 7}` };
    case 0x1: return { byte: b, op: "LOAD_M", arg: lo, asm: `LOAD M, ${lo}`, action: `Ajusta M1–M4 = ${lo}` };
    case 0x2: return { byte: b, op: "CLR_A", arg: 0, asm: "CLR A", action: "Vacía A1–A7 (A = 0, CF = 0)" };
    case 0x3: return { byte: b, op: "ADD", arg: 0, asm: "ADD", action: "4 pelotas por repartidor → A += M" };
    case 0x4: return { byte: b, op: "SUB", arg: 0, asm: "SUB", action: "4 pelotas por repartidor → A -= M" };
    case 0x5:
      return lo === 1
        ? { byte: b, op: "INC_Q", arg: 0, asm: "INC Q", action: "1 pelota en Q1–Q3 → Q += 1" }
        : { byte: b, op: "DEC_Q", arg: 0, asm: "DEC Q", action: "1 pelota en Q1–Q3 → Q -= 1" };
    case 0x6: return { byte: b, op: "INC_A", arg: 0, asm: "INC A", action: "1 pelota en A1 → A += 1" };
    case 0x8: return { byte: b, op: "JNZ", arg: lo, asm: `JNZ ${lo.toString(16).toUpperCase()}`, action: `Si NOR(Q)=0 (Q≠0), salta a [${lo.toString(16).toUpperCase()}]` };
    case 0x9: return { byte: b, op: "JZ", arg: lo, asm: `JZ ${lo.toString(16).toUpperCase()}`, action: `Si NOR(Q)=1 (Q=0), salta a [${lo.toString(16).toUpperCase()}]` };
    case 0xa: return { byte: b, op: "JC", arg: lo, asm: `JC ${lo.toString(16).toUpperCase()}`, action: `Si CF=1 (A7), salta a [${lo.toString(16).toUpperCase()}]` };
    case 0xf: return { byte: b, op: "HALT", arg: 0, asm: "HALT", action: "Detiene el secuenciador" };
    default:  return { byte: b, op: "NOP", arg: 0, asm: "NOP", action: "Sin operación" };
  }
}

export function buildAgeProgram(age) {
  const n = Math.max(1, Math.min(7, Math.floor(Number(age) || 7)));
  return [0x00 | n, 0x11, 0x20, 0x30, 0x50, 0x83, 0xf0];
}

/**
 * Compila una operación arbitraria (a op b) a código máquina real Gravedad-8 (1 byte/inst).
 */
export function compileCustomOp(aRaw, op, bRaw) {
  if (op === "+") {
    const a = Math.max(0, Math.min(15, Math.floor(Number(aRaw) || 0)));
    const b = Math.max(0, Math.min(15, Math.floor(Number(bRaw) || 0)));
    return {
      title: `Tu suma: ${a} + ${b} = ${a + b} (6 bytes)`,
      bytes: [0x10 | a, 0x20, 0x30, 0x10 | b, 0x30, 0xf0],
      cCode: `int M = ${a}, A = 0;\nA += M;  // A = ${a}\nM = ${b};\nA += M;  // A = ${a + b}`,
      pyCode: `A = 0\nA += ${a}\nA += ${b}\nprint(A)  # ${a + b}`,
    };
  }
  if (op === "-") {
    const a = Math.max(0, Math.min(15, Math.floor(Number(aRaw) || 0)));
    const b = Math.max(0, Math.min(15, Math.floor(Number(bRaw) || 0)));
    const res = a >= b ? a - b : (a - b + 128) & 127;
    return {
      title: `Tu resta: ${a} − ${b} = ${a >= b ? res : `${res} (CF=1)`} (6 bytes)`,
      bytes: [0x10 | a, 0x20, 0x30, 0x10 | b, 0x40, 0xf0],
      cCode: `int M = ${a}, A = 0;\nA += M;  // A = ${a}\nM = ${b};\nA -= M;  // A = ${res}${a < b ? " (préstamo CF=1)" : ""}`,
      pyCode: `A = ${a} - ${b}\nprint(A)  # ${a - b}`,
    };
  }
  if (op === "*") {
    const q = Math.max(0, Math.min(7, Math.floor(Number(aRaw) || 0)));
    const m = Math.max(0, Math.min(15, Math.floor(Number(bRaw) || 0)));
    // 0: LOAD Q,q | 1: LOAD M,m | 2: CLR A | 3: JZ 7 | 4: ADD | 5: DEC Q | 6: JNZ 4 | 7: HALT
    return {
      title: `Tu multiplicación: ${q} × ${m} = ${q * m} (8 bytes)`,
      bytes: [0x00 | q, 0x10 | m, 0x20, 0x97, 0x30, 0x50, 0x84, 0xf0],
      cCode: `int Q = ${q}, M = ${m}, A = 0;\nwhile (Q != 0) {\n    A += M;\n    Q--;\n} // A = ${q * m}`,
      pyCode: `Q, M, A = ${q}, ${m}, 0\nwhile Q != 0:\n    A += M\n    Q -= 1\nprint(A)  # ${q * m}`,
    };
  }
  // División: a ∈ 0..15, b ∈ 1..15 (si b=0 se fuerza a 1 para evitar bucle infinito)
  const a = Math.max(0, Math.min(15, Math.floor(Number(aRaw) || 0)));
  let b = Math.max(1, Math.min(15, Math.floor(Number(bRaw) || 1)));
  // Evitar desbordamiento de Q (3 bits -> máx cociente 7)
  if (Math.floor(a / b) > 7) b = Math.ceil(a / 7) || 1;
  const q = Math.floor(a / b);
  const r = a % b;
  return {
    title: `Tu división: ${a} ÷ ${b} → Q=${q}, res A=${r} (11 bytes)`,
    bytes: [0x00, 0x10 | a, 0x20, 0x30, 0x10 | b, 0x40, 0xa9, 0x51, 0x85, 0x30, 0xf0],
    cCode: `int Q = 0, A = ${a}, M = ${b};\nwhile (1) {\n    A -= M;\n    if (CF) break;\n    Q++;\n}\nA += M; // Q=${q}, residuo A=${r}`,
    pyCode: `Q, A, M = 0, ${a}, ${b}\nwhile A >= M:\n    A -= M\n    Q += 1\nprint(Q, A)  # ${q}, ${r}`,
  };
}

export const PRESETS = {
  count3: {
    id: "count3",
    label: "Contar +3",
    title: "Programa más simple: 3 pelotas seguidas (+1, +1, +1)",
    bytes: [0x20, 0x60, 0x60, 0x60, 0xf0],
    cCode: "int A = 0;\nA++;\nA++;\nA++; // A == 3",
    pyCode: "A = 0\nA += 1\nA += 1\nA += 1\nprint(A)  # 3",
  },
  add3_7: {
    id: "add3_7",
    label: "3 + 7",
    title: "Sumar 3 + 7 = 10 sin bucles (6 bytes)",
    bytes: [0x13, 0x20, 0x30, 0x17, 0x30, 0xf0],
    cCode: "int M = 3, A = 0;\nA += M;  // A = 3\nM = 7;\nA += M;  // A = 10",
    pyCode: "A = 0\nA += 3\nA += 7\nprint(A)  # 10",
  },
  sub10_4: {
    id: "sub10_4",
    label: "10 − 4",
    title: "Restar 10 − 4 = 6 (6 bytes)",
    bytes: [0x1a, 0x20, 0x30, 0x14, 0x40, 0xf0],
    cCode: "int M = 10, A = 0;\nA += M;  // A = 10\nM = 4;\nA -= M;  // A = 6",
    pyCode: "A = 10 - 4\nprint(A)  # 6",
  },
  mul3x2: {
    id: "mul3x2",
    label: "3 × 2",
    title: "Multiplicar 3 × 2 = 6 (bucle real de 7 bytes)",
    bytes: [0x03, 0x12, 0x20, 0x30, 0x50, 0x83, 0xf0],
    cCode: "int Q = 3, M = 2, A = 0;\nwhile (Q != 0) {\n    A = A + M;\n    Q = Q - 1;\n}\n// Resultado: A == 6",
    pyCode: "Q, M, A = 3, 2, 0\nwhile Q != 0:\n    A += M\n    Q -= 1\nprint(A)  # 6",
  },
  div14_3: {
    id: "div14_3",
    label: "14 ÷ 3",
    title: "Dividir 14 ÷ 3 → Q = 4, residuo A = 2 (usa CF en A7)",
    bytes: [0x00, 0x1e, 0x20, 0x30, 0x13, 0x40, 0xa9, 0x51, 0x85, 0x30, 0xf0],
    cCode: "int Q = 0, A = 14, M = 3;\nwhile (1) {\n    A = A - M;\n    if (CF) break; // A < 0\n    Q = Q + 1;\n}\nA = A + M; // restaura residuo: Q=4, A=2",
    pyCode: "Q, A, M = 0, 14, 3\nwhile A >= M:\n    A -= M\n    Q += 1\nprint(Q, A)  # cociente=4, residuo=2",
  },
  cf127: {
    id: "cf127",
    label: "127 + 1 (CF)",
    title: "Desbordamiento de 7 bits: 127 + 1 → A = 0, CF = 1",
    initA: 127,
    bytes: [0x60, 0xf0],
    cCode: "uint7_t A = 127; // 1111111 en binario\nA = A + 1;       // da la vuelta a 0 y enciende CF=1",
    pyCode: "A = 127\nA_next = (A + 1) & 0x7F  # 0\nCF = 1 if A + 1 > 127 else 0  # 1",
  },
};

export class ProtoCPU {
  constructor(bytes = [], init = {}) {
    this.load(bytes, init);
  }

  load(bytes = [], init = {}) {
    this.mem = new Uint8Array(16);
    this.mem.fill(0xf0); // rellena resto con HALT
    for (let i = 0; i < Math.min(16, bytes.length); i++) {
      this.mem[i] = bytes[i] & 0xff;
    }
    this.pc = 0;
    this.Q = (init.Q ?? 0) & 0x7;
    this.M = (init.M ?? 0) & 0xf;
    this.A = (init.A ?? 0) & 0x7f;
    this.CF = 0;
    this.halted = false;
    this.steps = 0;
    this.lastEvent = null;
  }

  get ZF() {
    return this.Q === 0 ? 1 : 0;
  }

  peek() {
    if (this.halted) return null;
    return decodeByte(this.mem[this.pc & 0xf]);
  }

  step() {
    if (this.halted) return null;
    const pcBefore = this.pc & 0xf;
    const ins = decodeByte(this.mem[pcBefore]);
    const before = { Q: this.Q, M: this.M, A: this.A, ZF: this.ZF, CF: this.CF };
    let nextPc = (pcBefore + 1) & 0xf;
    let deltaText = ins.asm;

    switch (ins.op) {
      case "LOAD_Q":
        this.Q = ins.arg & 0x7;
        deltaText = `Q: ${before.Q} → ${this.Q}`;
        break;
      case "LOAD_M":
        this.M = ins.arg & 0xf;
        deltaText = `M: ${before.M} → ${this.M}`;
        break;
      case "CLR_A":
        this.A = 0;
        this.CF = 0;
        deltaText = `A: ${before.A} → 0`;
        break;
      case "ADD": {
        const sum = this.A + this.M;
        this.CF = sum > 127 ? 1 : 0;
        this.A = sum & 0x7f;
        deltaText = `A: ${before.A} → ${this.A}${this.CF ? " (CF=1)" : ""}`;
        break;
      }
      case "SUB": {
        const diff = this.A - this.M;
        this.CF = diff < 0 ? 1 : 0;
        this.A = (diff + 128) & 0x7f;
        deltaText = `A: ${before.A} → ${this.A}${this.CF ? " (CF=1)" : ""}`;
        break;
      }
      case "DEC_Q":
        this.Q = (this.Q - 1 + 8) & 0x7;
        deltaText = `Q: ${before.Q} → ${this.Q}${this.Q === 0 ? " (ZF=1)" : ""}`;
        break;
      case "INC_Q":
        this.Q = (this.Q + 1) & 0x7;
        deltaText = `Q: ${before.Q} → ${this.Q}`;
        break;
      case "INC_A": {
        const sum = this.A + 1;
        this.CF = sum > 127 ? 1 : 0;
        this.A = sum & 0x7f;
        deltaText = `A: ${before.A} → ${this.A}${this.CF ? " (CF=1)" : ""}`;
        break;
      }
      case "JNZ":
        if (this.ZF === 0) {
          nextPc = ins.arg & 0xf;
          deltaText = `PC → [${nextPc.toString(16).toUpperCase()}] (Q≠0)`;
        } else {
          deltaText = `No salta (ZF=1)`;
        }
        break;
      case "JZ":
        if (this.ZF === 1) {
          nextPc = ins.arg & 0xf;
          deltaText = `PC → [${nextPc.toString(16).toUpperCase()}] (Q=0)`;
        } else {
          deltaText = `No salta (Q≠0)`;
        }
        break;
      case "JC":
        if (this.CF === 1) {
          nextPc = ins.arg & 0xf;
          deltaText = `PC → [${nextPc.toString(16).toUpperCase()}] (CF=1)`;
        } else {
          deltaText = `No salta (CF=0)`;
        }
        break;
      case "HALT":
        this.halted = true;
        nextPc = pcBefore;
        deltaText = `HALT (A=${this.A}, Q=${this.Q})`;
        break;
    }

    this.pc = nextPc;
    this.steps += 1;
    this.lastEvent = { pc: pcBefore, ins, before, after: this.snapshot(), deltaText };
    return this.lastEvent;
  }

  snapshot() {
    return { pc: this.pc, Q: this.Q, M: this.M, A: this.A, ZF: this.ZF, CF: this.CF, halted: this.halted };
  }

  run(maxSteps = 128) {
    let n = 0;
    while (!this.halted && n < maxSteps) {
      this.step();
      n++;
    }
    return this.snapshot();
  }
}

/**
 * Verificador de paridad bit a bit (propuesto por reumanlab-delta).
 * Compara el Ábaco físico con la Protocomputadora tras cada instrucción.
 */
export function checkParity(abacus, cpu) {
  for (let i = 0; i < 3; i++) {
    if (((abacus.Q >> i) & 1) !== ((cpu.Q >> i) & 1)) return { ok: false, diff: `Q[${i}]` };
  }
  for (let i = 0; i < 4; i++) {
    if (((abacus.M >> i) & 1) !== ((cpu.M >> i) & 1)) return { ok: false, diff: `M[${i}]` };
  }
  for (let i = 0; i < 7; i++) {
    if (((abacus.A >> i) & 1) !== ((cpu.A >> i) & 1)) return { ok: false, diff: `A[${i}]` };
  }
  if (abacus.ZF !== cpu.ZF) return { ok: false, diff: "ZF" };
  if (abacus.CF !== cpu.CF) return { ok: false, diff: "CF" };
  return { ok: true, diff: null };
}
