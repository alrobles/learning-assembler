/**
 * Los 4 tests obligatorios de paridad clean-room definidos por reumanlab-delta.
 */
import assert from "node:assert/strict";
import { ProtoCPU, PRESETS, PRO_PRESETS, compileCustomOp, assembleGravedad8, checkParity } from "./proto_emu.js";

// Modelo bit-a-bit independiente del Ábaco físico (trinquetes + acarreos)
class AbacusModel {
  constructor(init = {}) {
    this.Q = (init.Q ?? 0) & 7;
    this.M = (init.M ?? 0) & 15;
    this.A = (init.A ?? 0) & 127;
    this.CF = 0;
  }
  get ZF() { return this.Q === 0 ? 1 : 0; }
  apply(op, arg) {
    if (op === "LOAD_Q") this.Q = arg & 7;
    else if (op === "LOAD_M") this.M = arg & 15;
    else if (op === "CLR_A") { this.A = 0; this.CF = 0; }
    else if (op === "INC_A") {
      let c = 1;
      for (let i = 0; i < 7 && c; i++) {
        const bit = (this.A >> i) & 1;
        if (bit === 0) { this.A |= (1 << i); c = 0; }
        else { this.A &= ~(1 << i); }
      }
      this.CF = c;
    } else if (op === "ADD") {
      this.CF = 0;
      for (let b = 0; b < 4; b++) {
        if ((this.M >> b) & 1) {
          let i = b;
          while (i < 7) {
            if (((this.A >> i) & 1) === 0) { this.A |= (1 << i); break; }
            this.A &= ~(1 << i);
            i++;
          }
          if (i === 7) this.CF = 1;
        }
      }
    } else if (op === "SUB") {
      this.CF = 0;
      for (let b = 0; b < 4; b++) {
        if ((this.M >> b) & 1) {
          let i = b;
          while (i < 7) {
            if (((this.A >> i) & 1) === 1) { this.A &= ~(1 << i); break; }
            this.A |= (1 << i);
            i++;
          }
          if (i === 7) this.CF = 1;
        }
      }
    } else if (op === "DEC_Q") {
      this.Q = (this.Q - 1 + 8) & 7;
    } else if (op === "INC_Q") {
      this.Q = (this.Q + 1) & 7;
    }
  }
}

function runWithParity(bytes, init = {}) {
  const cpu = new ProtoCPU(bytes, init);
  const abacus = new AbacusModel(init);
  let guard = 0;
  while (!cpu.halted && guard < 128) {
    const ev = cpu.step();
    abacus.apply(ev.ins.op, ev.ins.arg);
    const p = checkParity(abacus, cpu);
    assert.equal(p.ok, true, `Paridad rota en paso ${cpu.steps} (${ev.ins.asm}): ${p.diff}`);
    guard++;
  }
  assert.equal(cpu.halted, true, "Debe terminar en HALT");
  return cpu;
}

// Test 1 (delta): ADD 127 + 1 -> A=0, CF=1
const t1 = runWithParity(PRESETS.cf127.bytes, { A: 127 });
assert.equal(t1.A, 0);
assert.equal(t1.CF, 1);

// Test 2 (delta): SUB 2 - 3 -> A=127, CF=1; luego ADD restaura A=2
const t2 = runWithParity([0x13, 0x40, 0x30, 0xf0], { A: 2 });
assert.equal(t2.A, 2);
// Verificar estado intermedio justo tras SUB
const t2mid = new ProtoCPU([0x13, 0x40, 0xf0], { A: 2 });
t2mid.run();
assert.equal(t2mid.A, 127);
assert.equal(t2mid.CF, 1);

// Test 3 (delta): MUL 3x2 (03 12 20 30 50 83 F0) -> A=6, Q=0, ZF=1
const t3 = runWithParity(PRESETS.mul3x2.bytes);
assert.equal(t3.A, 6);
assert.equal(t3.Q, 0);
assert.equal(t3.ZF, 1);

// Test 4 (delta): DIV 14/3 (00 1E 20 30 13 40 A9 51 85 30 F0) -> Q=4, A=2
const t4 = runWithParity(PRESETS.div14_3.bytes);
assert.equal(t4.Q, 4);
assert.equal(t4.A, 2);

// Tests adicionales: presets sencillos + compilador de inputs arbitrarios
assert.equal(runWithParity(PRESETS.count3.bytes).A, 3);
assert.equal(runWithParity(PRESETS.add3_7.bytes).A, 10);
assert.equal(runWithParity(PRESETS.sub10_4.bytes).A, 6);
assert.equal(runWithParity(compileCustomOp(9, "+", 6).bytes).A, 15);
assert.equal(runWithParity(compileCustomOp(12, "-", 5).bytes).A, 7);
assert.equal(runWithParity(compileCustomOp(6, "*", 7).bytes).A, 42);
assert.equal(runWithParity(compileCustomOp(0, "*", 9).bytes).A, 0);
const td = runWithParity(compileCustomOp(15, "/", 4).bytes);
assert.equal(td.Q, 3);
assert.equal(td.A, 3);

// Tests Gravedad-8 Pro (4b Q, 8b M, 8b A: Fibonacci 144, √49=7, 2^7=128, Gauss 120, 15^2=225, Euclides 3)
const runPro = (preset) => {
  const cpu = new ProtoCPU(assembleGravedad8(preset.asm), {
    qBits: 4,
    mBits: 8,
    aBits: 8,
    A: preset.initA ?? 0,
  });
  cpu.run(256);
  assert.equal(cpu.halted, true);
  return cpu;
};
assert.equal(runPro(PRO_PRESETS.fibonacci).A, 144);
assert.equal(runPro(PRO_PRESETS.sqrt49).Q, 7);
assert.equal(runPro(PRO_PRESETS.sqrt49).A, 0);
assert.equal(runPro(PRO_PRESETS.pow2).A, 128);
assert.equal(runPro(PRO_PRESETS.gauss).A, 120);
assert.equal(runPro(PRO_PRESETS.square).A, 225);
assert.equal(runPro(PRO_PRESETS.euclid).A, 3);

for (const qBits of [3, 4]) {
  for (const byte of [0x07, 0x08, 0x0f]) {
    const cpu = new ProtoCPU([byte], { qBits });
    const expected = qBits === 4 ? byte : byte & 7;
    assert.equal(cpu.peek().asm, `LOAD Q, ${expected}`);
    const event = cpu.step();
    assert.equal(event.ins.arg, expected);
    assert.equal(event.after.Q, expected);
  }
}

for (const [q, pc, finalA] of [[1, 3, 1], [0, 4, 0], [8, 3, 1]]) {
  const source = PRO_PRESETS.sensor.asm.replace("LOAD Q, 1", `LOAD Q, ${q}`);
  const cpu = new ProtoCPU(assembleGravedad8(source), { qBits: 4, mBits: 8, aBits: 8 });
  cpu.step();
  cpu.step();
  const jump = cpu.step();
  assert.equal(jump.ins.byte, 0x94);
  assert.equal(jump.before.A, 0);
  assert.equal(jump.after.pc, pc);
  assert.equal(cpu.run().A, finalA);
}

console.log("[ProtoCPU Gravedad-8] OK: paridad base, presets Pro, decodificación por perfil y experimento JZ.");
