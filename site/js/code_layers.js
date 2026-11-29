// Helper compartido para «Dentro del silicio»:
// 1. Renderiza filas LED de registros (Q, M, A) y banderas (ZF, CF) con anchos configurables
// 2. Genera automáticamente las 4 capas (Ensamblador, Bytes, Mini-C, Python) con cursor ▶ en PC

import { fmtByte } from "./proto_emu.js";
import { highlightCode } from "./highlight.js";

/**
 * Renderiza el bloque de filas LED (Q, M, A, FLAGS) dentro de `container`.
 */
export function renderLedRows(container, { Q, M, A, ZF, CF, qBits = 4, mBits = 8, aBits = 8 }) {
  const row = (name, val, bits) => {
    let dots = "";
    for (let i = bits - 1; i >= 0; i--) {
      const bit = (val >> i) & 1;
      dots += `<span class="led-dot ${bit ? "on" : ""}">${bit}</span>`;
    }
    return `<div class="led-row"><span class="rname">${name} = ${val}</span><div class="led-dots">${dots}</div></div>`;
  };
  const flags =
    `<div class="led-row"><span class="rname">FLAGS</span><div class="led-dots">` +
    `<span class="led-dot ${ZF ? "flag-on" : ""}" style="width:auto;padding:0 7px">ZF=${ZF}</span>` +
    `<span class="led-dot ${CF ? "flag-on" : ""}" style="width:auto;padding:0 7px">CF=${CF}</span>` +
    `</div></div>`;
  container.innerHTML =
    row("Q", Q, qBits) +
    row("M", M, mBits) +
    row("A", A, aBits) +
    flags;
}

function opToC(ins) {
  const h = (ins.arg & 0xf).toString(16).toUpperCase();
  switch (ins.op) {
    case "LOAD_Q":   return `Q = ${ins.arg};`;
    case "LOAD_M":   return `M = ${ins.arg};`;
    case "CLR_A":    return `A = 0; CF = 0;`;
    case "XOR":      return `A ^= M;`;
    case "AND":      return `A &= M;`;
    case "SHR_A":    return `CF = A & 1; A >>= 1;`;
    case "ADD":      return `A = (A + M) & 0xFF;`;
    case "SUB":      return `A = (A - M) & 0xFF;`;
    case "DEC_Q":    return `Q = (Q - 1) & 0xF;`;
    case "INC_Q":    return `Q = (Q + 1) & 0xF;`;
    case "INC_M":    return `M = (M + 1) & 0xFF;`;
    case "DEC_M":    return `M = (M - 1) & 0xFF;`;
    case "INC_A":    return `A = (A + 1) & 0xFF;`;
    case "DEC_A":    return `A = (A - 1) & 0xFF;`;
    case "MOV_MA":   return `M = A;`;
    case "SWAP_AM":  return `{ uint8_t t = A; A = M; M = t; }`;
    case "SHL_A":    return `A = (A << 1) & 0xFF;`;
    case "MOV_MQ":   return `M = Q;`;
    case "MOV_QA":   return `Q = A & 0xF;`;
    case "JNZ":      return `if (Q != 0) goto L${h};`;
    case "JZ":       return `if (Q == 0) goto L${h};`;
    case "JC":       return `if (CF == 1) goto L${h};`;
    case "LOAD_AD":  return `A = D[${ins.arg}];`;
    case "STORE_DA": return `D[${ins.arg}] = A;`;
    case "LOAD_AQ":  return `A = D[Q];`;
    case "STORE_QA": return `D[Q] = A;`;
    case "LOAD_MQ":  return `M = D[Q];`;
    case "SWAP_AQ":  return `{ uint8_t t = A; A = D[Q]; D[Q] = t; }`;
    case "XOR_AQ":   return `A ^= D[Q];`;
    case "HALT":     return `return A;`;
    default:         return `/* nop */`;
  }
}

function opToPy(ins) {
  const h = (ins.arg & 0xf).toString(16).toUpperCase();
  switch (ins.op) {
    case "LOAD_Q":   return `Q = ${ins.arg}`;
    case "LOAD_M":   return `M = ${ins.arg}`;
    case "CLR_A":    return `A = 0; CF = 0`;
    case "XOR":      return `A ^= M`;
    case "AND":      return `A &= M`;
    case "SHR_A":    return `CF = A & 1; A >>= 1`;
    case "ADD":      return `A = (A + M) & 0xFF`;
    case "SUB":      return `A = (A - M) & 0xFF`;
    case "DEC_Q":    return `Q = (Q - 1) & 0xF`;
    case "INC_Q":    return `Q = (Q + 1) & 0xF`;
    case "INC_M":    return `M = (M + 1) & 0xFF`;
    case "DEC_M":    return `M = (M - 1) & 0xFF`;
    case "INC_A":    return `A = (A + 1) & 0xFF`;
    case "DEC_A":    return `A = (A - 1) & 0xFF`;
    case "MOV_MA":   return `M = A`;
    case "SWAP_AM":  return `A, M = M, A`;
    case "SHL_A":    return `A = (A << 1) & 0xFF`;
    case "MOV_MQ":   return `M = Q`;
    case "MOV_QA":   return `Q = A & 0xF`;
    case "JNZ":      return `if Q != 0: pc = 0x${h}`;
    case "JZ":       return `if Q == 0: pc = 0x${h}`;
    case "JC":       return `if CF == 1: pc = 0x${h}`;
    case "LOAD_AD":  return `A = D[${ins.arg}]`;
    case "STORE_DA": return `D[${ins.arg}] = A`;
    case "LOAD_AQ":  return `A = D[Q]`;
    case "STORE_QA": return `D[Q] = A`;
    case "LOAD_MQ":  return `M = D[Q]`;
    case "SWAP_AQ":  return `A, D[Q] = D[Q], A`;
    case "XOR_AQ":   return `A ^= D[Q]`;
    case "HALT":     return `break  # HALT`;
    default:         return `pass`;
  }
}

/**
 * Encuentra el índice útil del programa (hasta el último HALT o instrucción no-HALT).
 */
function activeProgramLength(mem) {
  let lastNonHalt = -1;
  for (let i = 0; i < mem.length; i++) {
    if ((mem[i] & 0xff) !== 0xf0) lastNonHalt = i;
  }
  return Math.min(mem.length, Math.max(1, lastNonHalt + 2));
}

/**
 * Renderiza el código en la capa elegida ("asm" | "bytes" | "c" | "py") con flecha ▶ en `pc`.
 */
export function renderCodeLayer(preEl, { mem, pc, layer, decodeFn }) {
  const len = activeProgramLength(mem);
  const decoded = [];
  for (let i = 0; i < len; i++) decoded.push(decodeFn(mem[i]));

  if (layer === "asm") {
    const src = decoded.map((d, i) => {
      const mark = i === pc ? "▶ " : "  ";
      const addr = i.toString(16).toUpperCase();
      return `${mark}${addr}: ${d.asm.padEnd(13)} ; ${fmtByte(d.byte)}`;
    }).join("\n");
    preEl.innerHTML = highlightCode(src, "asm");
    return;
  }

  if (layer === "bytes") {
    const src = decoded.map((d, i) => {
      const mark = i === pc ? "▶ " : "  ";
      const addr = i.toString(16).toUpperCase();
      const bin = d.byte.toString(2).padStart(8, "0");
      return `${mark}[${addr}] 0x${fmtByte(d.byte)}  ${bin.slice(0, 4)}_${bin.slice(4)}  ; ${d.asm}`;
    }).join("\n");
    preEl.innerHTML = highlightCode(src, "asm");
    return;
  }

  if (layer === "c") {
    const src = decoded.map((d, i) => {
      const mark = i === pc ? "▶ " : "  ";
      const addr = i.toString(16).toUpperCase();
      return `${mark}L${addr}: ${opToC(d)}`;
    }).join("\n");
    preEl.innerHTML = highlightCode(src, "c");
    return;
  }

  const src = decoded.map((d, i) => {
    const mark = i === pc ? "▶ " : "  ";
    const addr = i.toString(16).toUpperCase();
    return `${mark}${opToPy(d).padEnd(24)} # [${addr}]`;
  }).join("\n");
  preEl.innerHTML = highlightCode(src, "python");
}
