// Gravedad-H: Extensión Harvard del Ábaco de Gravedad (alrobles Factory)
// Arquitectura:
//   - Registros: Q (4 bits, 0..15, índice/contador), M (8 bits), A (8 bits), PC (4 bits)
//   - Memoria de Programa: 16 bytes (0x0..0xF) — separada de los datos
//   - Memoria de Datos (Harvard): 16 bytes D[0..F] de 8 bits — lectura/escritura directa [d] e indirecta [Q]
//   - Lógica física sin acarreo: XOR (voltea trinquetes de A sin propagar acarreo), AND, SHR A
//   - Universalidad: direccionamiento indirecto [Q] + contadores + saltos condicionales

import { fmtByte } from "./proto_emu.js";

export const HARVARD_BITS = { qBits: 4, mBits: 8, aBits: 8 };

export function decodeHarvard(byte) {
  const b = byte & 0xff;
  const hi = (b >> 4) & 0xf;
  const lo = b & 0xf;
  const h = lo.toString(16).toUpperCase();
  switch (hi) {
    case 0x0: return { byte: b, op: "LOAD_Q", arg: lo, asm: `LOAD Q, ${lo}`, action: `Ajusta Q = ${lo} (índice/contador)` };
    case 0x1: return { byte: b, op: "LOAD_M", arg: lo, asm: `LOAD M, ${lo}`, action: `Ajusta M = ${lo}` };
    case 0x2:
      if (lo === 1) return { byte: b, op: "XOR", arg: 0, asm: "XOR", action: "A ← A ⊕ M (canicas voltean A sin acarreo)" };
      if (lo === 2) return { byte: b, op: "AND", arg: 0, asm: "AND", action: "A ← A & M (máscara de bits)" };
      if (lo === 3) return { byte: b, op: "SHR_A", arg: 0, asm: "SHR A", action: "Desplaza A a la derecha (bit 0 → CF)" };
      return { byte: b, op: "CLR_A", arg: 0, asm: "CLR A", action: "Vacía A1–A8 (A = 0, CF = 0)" };
    case 0x3: return { byte: b, op: "ADD", arg: 0, asm: "ADD", action: "A ← A + M (con acarreo en cascada)" };
    case 0x4: return { byte: b, op: "SUB", arg: 0, asm: "SUB", action: "A ← A − M (CF=1 si hay préstamo)" };
    case 0x5:
      if (lo === 1) return { byte: b, op: "INC_Q", arg: 0, asm: "INC Q", action: "Q ← Q + 1" };
      if (lo === 2) return { byte: b, op: "INC_M", arg: 0, asm: "INC M", action: "M ← M + 1" };
      if (lo === 3) return { byte: b, op: "DEC_M", arg: 0, asm: "DEC M", action: "M ← M − 1" };
      return { byte: b, op: "DEC_Q", arg: 0, asm: "DEC Q", action: "Q ← Q − 1" };
    case 0x6:
      if (lo === 1) return { byte: b, op: "DEC_A", arg: 0, asm: "DEC A", action: "A ← A − 1" };
      return { byte: b, op: "INC_A", arg: 0, asm: "INC A", action: "A ← A + 1" };
    case 0x7:
      if (lo === 0) return { byte: b, op: "MOV_MA", arg: 0, asm: "MOV M, A", action: "Copia A → M" };
      if (lo === 1) return { byte: b, op: "SWAP_AM", arg: 0, asm: "SWAP A, M", action: "Intercambia A ↔ M" };
      if (lo === 2) return { byte: b, op: "SHL_A", arg: 0, asm: "SHL A", action: "A ← A × 2 (bit 7 → CF)" };
      if (lo === 3) return { byte: b, op: "MOV_MQ", arg: 0, asm: "MOV M, Q", action: "Copia Q → M" };
      if (lo === 4) return { byte: b, op: "MOV_QA", arg: 0, asm: "MOV Q, A", action: "Copia A[3:0] → Q (puntero dinámico)" };
      return { byte: b, op: "NOP", arg: 0, asm: "NOP", action: "Sin operación" };
    case 0x8: return { byte: b, op: "JNZ", arg: lo, asm: `JNZ ${h}`, action: `Si NOR(Q)=0 (Q≠0), salta a [${h}]` };
    case 0x9: return { byte: b, op: "JZ", arg: lo, asm: `JZ ${h}`, action: `Si NOR(Q)=1 (Q=0), salta a [${h}]` };
    case 0xa: return { byte: b, op: "JC", arg: lo, asm: `JC ${h}`, action: `Si CF=1 (A8), salta a [${h}]` };
    case 0xb: return { byte: b, op: "LOAD_AD", arg: lo, asm: `LOAD A, [${h}]`, action: `Lee RAM de datos D[${h}] → A` };
    case 0xc: return { byte: b, op: "STORE_DA", arg: lo, asm: `STORE [${h}], A`, action: `Guarda A → RAM de datos D[${h}]` };
    case 0xd:
      if (lo === 0) return { byte: b, op: "LOAD_AQ", arg: 0, asm: "LOAD A, [Q]", action: "Indirecto: A ← D[Q]" };
      if (lo === 1) return { byte: b, op: "STORE_QA", arg: 0, asm: "STORE [Q], A", action: "Indirecto: D[Q] ← A" };
      if (lo === 2) return { byte: b, op: "LOAD_MQ", arg: 0, asm: "LOAD M, [Q]", action: "Indirecto: M ← D[Q]" };
      if (lo === 3) return { byte: b, op: "SWAP_AQ", arg: 0, asm: "SWAP A, [Q]", action: "Indirecto: A ↔ D[Q]" };
      if (lo === 4) return { byte: b, op: "XOR_AQ", arg: 0, asm: "XOR A, [Q]", action: "Indirecto: A ← A ⊕ D[Q] (sin acarreo)" };
      return { byte: b, op: "NOP", arg: 0, asm: "NOP", action: "Sin operación" };
    case 0xf: return { byte: b, op: "HALT", arg: 0, asm: "HALT", action: "Detiene el programa" };
    default:  return { byte: b, op: "NOP", arg: 0, asm: "NOP", action: "Sin operación" };
  }
}

export class HarvardCPU {
  constructor() {
    this.qMask = 0xf;
    this.mMask = 0xff;
    this.aMask = 0xff;
    this.prog = new Uint8Array(16).fill(0xf0);
    this.data = new Uint8Array(16).fill(0x00);
    this.reset();
  }

  reset(initData = null) {
    this.Q = 0;
    this.M = 0;
    this.A = 0;
    this.CF = 0;
    this.pc = 0;
    this.halted = false;
    this.steps = 0;
    this.lastDataAddr = -1;
    this.lastDataOp = null; // "R" | "W" | "RW" | null
    if (initData) {
      this.data.fill(0);
      for (let i = 0; i < Math.min(16, initData.length); i++) {
        this.data[i] = initData[i] & 0xff;
      }
    }
  }

  load(bytes, initData = null) {
    this.prog.fill(0xf0);
    for (let i = 0; i < Math.min(16, bytes.length); i++) {
      this.prog[i] = bytes[i] & 0xff;
    }
    this.reset(initData ?? new Uint8Array(16));
  }

  get ZF() { return this.Q === 0 ? 1 : 0; }

  peek() { return decodeHarvard(this.prog[this.pc & 0xf]); }

  snapshot() {
    return {
      Q: this.Q,
      M: this.M,
      A: this.A,
      ZF: this.ZF,
      CF: this.CF,
      pc: this.pc,
      halted: this.halted,
      steps: this.steps,
      data: Array.from(this.data),
    };
  }

  step() {
    if (this.halted) return null;
    const pc = this.pc & 0xf;
    const ins = decodeHarvard(this.prog[pc]);
    const before = this.snapshot();
    let nextPc = (pc + 1) & 0xf;
    let memVal;
    this.lastDataAddr = -1;
    this.lastDataOp = null;

    switch (ins.op) {
      case "LOAD_Q": this.Q = ins.arg & 0xf; break;
      case "LOAD_M": this.M = ins.arg & 0xff; break;
      case "CLR_A":  this.A = 0; this.CF = 0; break;
      case "XOR":    this.A = (this.A ^ this.M) & 0xff; this.CF = 0; break;
      case "AND":    this.A = (this.A & this.M) & 0xff; this.CF = 0; break;
      case "SHR_A":  this.CF = this.A & 1; this.A = (this.A >> 1) & 0xff; break;
      case "ADD": {
        const s = this.A + this.M;
        this.CF = s > 0xff ? 1 : 0;
        this.A = s & 0xff;
        break;
      }
      case "SUB": {
        const d = this.A - this.M;
        this.CF = d < 0 ? 1 : 0;
        this.A = d & 0xff;
        break;
      }
      case "DEC_Q":  this.Q = (this.Q - 1) & 0xf; break;
      case "INC_Q":  this.Q = (this.Q + 1) & 0xf; break;
      case "INC_M":  this.M = (this.M + 1) & 0xff; break;
      case "DEC_M":  this.M = (this.M - 1) & 0xff; break;
      case "INC_A": {
        const s = this.A + 1;
        this.CF = s > 0xff ? 1 : 0;
        this.A = s & 0xff;
        break;
      }
      case "DEC_A": {
        const d = this.A - 1;
        this.CF = d < 0 ? 1 : 0;
        this.A = d & 0xff;
        break;
      }
      case "MOV_MA":  this.M = this.A & 0xff; break;
      case "SWAP_AM": { const t = this.A; this.A = this.M; this.M = t; break; }
      case "SHL_A": {
        const s = this.A << 1;
        this.CF = s > 0xff ? 1 : 0;
        this.A = s & 0xff;
        break;
      }
      case "MOV_MQ":  this.M = this.Q & 0xff; break;
      case "MOV_QA":  this.Q = this.A & 0xf; break;
      case "JNZ":     if (this.Q !== 0) nextPc = ins.arg; break;
      case "JZ":      if (this.Q === 0) nextPc = ins.arg; break;
      case "JC":      if (this.CF === 1) nextPc = ins.arg; break;
      case "LOAD_AD":
        this.lastDataAddr = ins.arg;
        this.lastDataOp = "R";
        memVal = this.data[ins.arg];
        this.A = memVal;
        break;
      case "STORE_DA":
        this.lastDataAddr = ins.arg;
        this.lastDataOp = "W";
        this.data[ins.arg] = this.A & 0xff;
        break;
      case "LOAD_AQ":
        this.lastDataAddr = this.Q & 0xf;
        this.lastDataOp = "R";
        memVal = this.data[this.lastDataAddr];
        this.A = memVal;
        break;
      case "STORE_QA":
        this.lastDataAddr = this.Q & 0xf;
        this.lastDataOp = "W";
        this.data[this.lastDataAddr] = this.A & 0xff;
        break;
      case "LOAD_MQ":
        this.lastDataAddr = this.Q & 0xf;
        this.lastDataOp = "R";
        memVal = this.data[this.lastDataAddr];
        this.M = memVal;
        break;
      case "SWAP_AQ": {
        this.lastDataAddr = this.Q & 0xf;
        this.lastDataOp = "RW";
        memVal = this.data[this.lastDataAddr];
        this.data[this.lastDataAddr] = this.A & 0xff;
        this.A = memVal;
        break;
      }
      case "XOR_AQ":
        this.lastDataAddr = this.Q & 0xf;
        this.lastDataOp = "R";
        memVal = this.data[this.lastDataAddr];
        this.A = (this.A ^ memVal) & 0xff;
        this.CF = 0;
        break;
      case "HALT":
        this.halted = true;
        nextPc = pc;
        break;
    }

    this.pc = nextPc;
    this.steps++;
    return {
      pc,
      ins,
      memVal,
      dataAddr: this.lastDataAddr,
      dataOp: this.lastDataOp,
      before,
      after: this.snapshot(),
    };
  }
}

/**
 * Ensamblador de 2 pasadas para Gravedad-H (soporta etiquetas, comentarios ';',
 * direccionamiento directo [0]..[15] e indirecto [Q]).
 */
export function assembleHarvard(source) {
  const rawLines = source.split(/\r?\n/);
  const labels = {};
  const parsed = [];

  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i].replace(/;.*$/, "").trim();
    if (!line) continue;
    const colon = line.indexOf(":");
    if (colon !== -1) {
      const lbl = line.slice(0, colon).trim().toUpperCase();
      if (!/^[A-Z_][A-Z0-9_]*$/.test(lbl)) {
        throw new Error(`Línea ${i + 1}: etiqueta inválida '${lbl}'`);
      }
      labels[lbl] = parsed.length;
      line = line.slice(colon + 1).trim();
      if (!line) continue;
    }
    parsed.push({ line, lineNo: i + 1 });
  }

  if (parsed.length > 16) {
    throw new Error(`El programa tiene ${parsed.length} instrucciones (máximo 16 bytes).`);
  }

  const parseNum = (tok, max) => {
    const up = tok.toUpperCase();
    if (up in labels) return labels[up];
    const n = /^0x/i.test(tok) ? parseInt(tok, 16) : parseInt(tok, 10);
    if (Number.isNaN(n) || n < 0 || n > max) {
      throw new Error(`Valor fuera de rango '${tok}' (0..${max})`);
    }
    return n;
  };

  const parseBracket = (tok) => {
    const m = /^\[(.+)\]$/.exec(tok);
    if (!m) return null;
    const inner = m[1].trim().toUpperCase();
    if (inner === "Q") return { indirect: true };
    return { indirect: false, addr: parseNum(inner, 15) };
  };

  const bytes = [];
  for (const { line, lineNo } of parsed) {
    const clean = line.replace(/,/g, " ").replace(/\s+/g, " ").trim().toUpperCase();
    const parts = clean.split(" ");
    const op = parts[0];
    try {
      if (op === "LOAD" && parts[1] === "Q") bytes.push(0x00 | parseNum(parts[2], 15));
      else if (op === "LOAD" && parts[1] === "M") {
        const br = parseBracket(parts[2] ?? "");
        if (br && br.indirect) bytes.push(0xd2);
        else bytes.push(0x10 | parseNum(parts[2], 15));
      } else if (op === "LOAD" && parts[1] === "A") {
        const br = parseBracket(parts[2] ?? "");
        if (!br) throw new Error(`Esperaba [d] o [Q], recibí '${parts[2] ?? ""}'`);
        bytes.push(br.indirect ? 0xd0 : (0xb0 | br.addr));
      } else if (op === "STORE") {
        const br = parseBracket(parts[1] ?? "");
        if (!br || parts[2] !== "A") throw new Error(`Sintaxis: STORE [d], A o STORE [Q], A`);
        bytes.push(br.indirect ? 0xd1 : (0xc0 | br.addr));
      } else if (op === "CLR" && parts[1] === "A") bytes.push(0x20);
      else if (op === "XOR") {
        if (parts.length === 1) bytes.push(0x21);
        else if (parts[1] === "A" && parseBracket(parts[2] ?? "")?.indirect) bytes.push(0xd4);
        else throw new Error(`Sintaxis: XOR o XOR A, [Q]`);
      } else if (op === "AND") bytes.push(0x22);
      else if (op === "SHR") bytes.push(0x23);
      else if (op === "ADD") bytes.push(0x30);
      else if (op === "SUB") bytes.push(0x40);
      else if (op === "DEC" && parts[1] === "Q") bytes.push(0x50);
      else if (op === "INC" && parts[1] === "Q") bytes.push(0x51);
      else if (op === "INC" && parts[1] === "M") bytes.push(0x52);
      else if (op === "DEC" && parts[1] === "M") bytes.push(0x53);
      else if (op === "INC" && parts[1] === "A") bytes.push(0x60);
      else if (op === "DEC" && parts[1] === "A") bytes.push(0x61);
      else if (op === "MOV" && parts[1] === "M" && parts[2] === "A") bytes.push(0x70);
      else if (op === "MOV" && parts[1] === "M" && parts[2] === "Q") bytes.push(0x73);
      else if (op === "MOV" && parts[1] === "Q" && parts[2] === "A") bytes.push(0x74);
      else if (op === "SWAP") {
        const br = parseBracket(parts[2] ?? "");
        if (parts[1] === "A" && br?.indirect) bytes.push(0xd3);
        else bytes.push(0x71);
      } else if (op === "SHL") bytes.push(0x72);
      else if (op === "JNZ") bytes.push(0x80 | parseNum(parts[1], 15));
      else if (op === "JZ") bytes.push(0x90 | parseNum(parts[1], 15));
      else if (op === "JC") bytes.push(0xa0 | parseNum(parts[1], 15));
      else if (op === "HALT") bytes.push(0xf0);
      else throw new Error(`Instrucción desconocida '${line}'`);
    } catch (err) {
      throw new Error(`Línea ${lineNo}: ${err.message}`);
    }
  }
  return bytes;
}

export const HARVARD_PRESETS = {
  gf2_gauss: {
    id: "gf2_gauss",
    label: "Gauss-Jordan GF(2)",
    title: "Gauss-Jordan GF(2) real con pivoteo automático (14 bytes)",
    desc: "D[0]=0b011 (y=1) y D[1]=0b110 (x⊕y=0). La CPU lee los coeficientes desde RAM, detecta pivote 0 con AND, intercambia filas con SWAP A,[Q] y elimina con XOR sin acarreo → D[0]=0b101 (x=1), D[1]=0b011 (y=1).",
    initData: [0b011, 0b110],
    asm: [
      "LOAD A, [0]   ; lee fila F1 desde RAM",
      "LOAD M, 4     ; máscara del bit x (100)",
      "AND           ; comprueba si hay pivote 1",
      "MOV Q, A      ; Q = pivote (0 o 4)",
      "JNZ ELIM      ; si ya es 1, salta el SWAP",
      "LOAD Q, 1     ; apunta a fila F2",
      "LOAD A, [0]   ; A = F1",
      "SWAP A, [Q]   ; intercambia F1 ↔ F2 en RAM",
      "STORE [0], A  ; guarda nueva F1 con pivote 1",
      "ELIM:",
      "LOAD Q, 1     ; apunta a F2",
      "LOAD A, [0]   ; A = F1",
      "XOR A, [Q]    ; F1 ← F1 ⊕ F2 (¡sin acarreo!)",
      "STORE [0], A  ; guarda F1 reducida",
      "HALT",
    ].join("\n"),
  },
  roundtrip: {
    id: "roundtrip",
    label: "Ida y vuelta RAM",
    title: "Prueba Harvard P2: Programa[0]=60 vs. Datos[0]=01",
    desc: "El experimento de aceptación de Astra: guarda A=1 en Datos[0], borra A y lo recupera sin tocar Programa[0] (que sigue valiendo 60 = INC A).",
    initData: [],
    asm: [
      "INC A",
      "STORE [0], A  ; Datos[0] ← 1 (Prog[0] sigue 60)",
      "CLR A         ; A = 0",
      "LOAD A, [0]   ; recupera 1 desde Datos[0]",
      "HALT",
    ].join("\n"),
  },
  arrsum: {
    id: "arrsum",
    label: "Suma de arreglo",
    title: "Suma de un vector en RAM D[0..4] = [3,5,8,2,7] → 25",
    desc: "Usa direccionamiento indirecto LOAD M, [Q] para recorrer un arreglo de longitud variable en apenas 7 bytes.",
    initData: [3, 5, 8, 2, 7],
    asm: [
      "LOAD Q, 5     ; longitud N = 5",
      "CLR A         ; acumulador = 0",
      "LOOP:",
      "DEC Q         ; Q = 4, 3, 2, 1, 0",
      "LOAD M, [Q]   ; M = D[Q]",
      "ADD           ; A += D[Q]",
      "JNZ LOOP      ; repite hasta Q = 0",
      "HALT",
    ].join("\n"),
  },
  arrmax: {
    id: "arrmax",
    label: "Máximo en RAM",
    title: "Máximo de D[0..4] = [4, 19, 7, 42, 11] → A = 42",
    desc: "Recorre la RAM comparando con SUB + JC (préstamo indica D[Q] > A) y guarda el valor mayor en A.",
    initData: [4, 19, 7, 42, 11],
    asm: [
      "LOAD Q, 5",
      "CLR A         ; mejor = 0",
      "LOOP:",
      "DEC Q",
      "LOAD M, [Q]",
      "SUB           ; si CF=1 → M > A",
      "JC NUEVO",
      "ADD           ; restaura A",
      "JNZ LOOP",
      "HALT",
      "NUEVO:",
      "LOAD A, [Q]   ; actualiza máximo",
      "JNZ LOOP",
      "HALT",
    ].join("\n"),
  },
  xorcipher: {
    id: "xorcipher",
    label: "Cifrado XOR",
    title: "Cifrado reversible en RAM (D[0..5] ⊕ 0x0A)",
    desc: "Cifra 6 bytes en RAM con XOR sin acarreo. Si pulsas «Ejecutar de nuevo (sin borrar RAM)», el mismo programa descifra el mensaje original.",
    initData: [72, 79, 76, 65, 33, 42], // "HOLA!*"
    asm: [
      "LOAD Q, 6     ; 6 bytes de mensaje",
      "LOAD M, 10    ; clave = 0x0A (1010)",
      "LOOP:",
      "DEC Q",
      "LOAD A, [Q]   ; lee byte del mensaje",
      "XOR           ; cifra/descifra sin acarreo",
      "STORE [Q], A  ; escribe de vuelta en RAM",
      "JNZ LOOP",
      "HALT",
    ].join("\n"),
  },
  reverse: {
    id: "reverse",
    label: "Invertir vector",
    title: "Invertir D[0..3] = [1, 2, 3, 4] → [4, 3, 2, 1] in-place",
    desc: "Demuestra SWAP A, [Q] moviendo datos entre extremos de la RAM sin memoria auxiliar.",
    initData: [1, 2, 3, 4],
    asm: [
      "LOAD Q, 3",
      "LOAD A, [0]",
      "SWAP A, [Q]   ; D[0] ↔ D[3]",
      "STORE [0], A",
      "LOAD Q, 2",
      "LOAD A, [1]",
      "SWAP A, [Q]   ; D[1] ↔ D[2]",
      "STORE [1], A",
      "HALT",
    ].join("\n"),
  },
};

export { fmtByte };
