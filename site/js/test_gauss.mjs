import assert from "node:assert/strict";
import { ProtoCPU, fmtByte } from "./proto_emu.js";
import {
  buildRowOpsProgram,
  LEVEL1_SCENARIOS,
  verifyBoardSolution,
  packGF2Row,
  GF2_PRESETS,
  solveGF2Trace,
} from "./gauss_engine.js";

const PRO_BITS = { qBits: 4, mBits: 8, aBits: 8 };

function runPro(bytes) {
  const cpu = new ProtoCPU(PRO_BITS);
  cpu.load(bytes);
  for (let i = 0; i < 32 && !cpu.halted; i++) cpu.step();
  assert.equal(cpu.halted, true, "Debe terminar en HALT");
  return cpu;
}

// --- Nivel 1: 8 bytes en Gravedad-8 Pro ---
{
  const prog = buildRowOpsProgram(3, 5);
  assert.equal(prog.errors.length, 0);
  assert.equal(prog.inDomain, true);
  assert.equal(prog.bytes.slice(0, 8).map(fmtByte).join(" "), "15 20 30 13 40 71 40 F0");
  const cpu = runPro(prog.bytes);
  assert.equal(cpu.A, 1);
  assert.equal(cpu.M, 2);
  const vOrig = verifyBoardSolution(LEVEL1_SCENARIOS.original.board, cpu.A, cpu.M);
  assert.equal(vOrig.allOk, true);

  // Contraejemplo: mismos 8 bytes, pero el pizarrón cambia y refuta (1, 2)
  const vContra = verifyBoardSolution(LEVEL1_SCENARIOS.counterexample.board, cpu.A, cpu.M);
  assert.equal(vContra.allOk, false);
  assert.equal(vContra.checks[0].ok, false);
}

{
  const prog = buildRowOpsProgram(4, 7);
  assert.equal(prog.bytes.slice(0, 8).map(fmtByte).join(" "), "17 20 30 14 40 71 40 F0");
  const cpu = runPro(prog.bytes);
  assert.equal(cpu.A, 1);
  assert.equal(cpu.M, 3);
  const vTrans = verifyBoardSolution(LEVEL1_SCENARIOS.transfer.board, cpu.A, cpu.M);
  assert.equal(vTrans.allOk, true);
}

// --- Nivel 2: GF(2) en RAM ---
assert.equal(packGF2Row([1, 1, 1]), 0x07);
assert.equal(packGF2Row([1, 0, 0]), 0x04);

{
  const t = solveGF2Trace(GF2_PRESETS.switches.matrix, GF2_PRESETS.switches.vars);
  assert.equal(t.status, "unique");
  assert.deepEqual(t.solution, [0, 1]);
  assert.equal(t.steps.some((s) => s.op === "XOR"), true);
}

{
  const t = solveGF2Trace(GF2_PRESETS.swap2.matrix, GF2_PRESETS.swap2.vars);
  assert.equal(t.status, "unique");
  assert.deepEqual(t.solution, [1, 1]);
  assert.equal(t.steps.some((s) => s.op === "SWAP"), true);
}

{
  const t = solveGF2Trace(GF2_PRESETS.sys3x3.matrix, GF2_PRESETS.sys3x3.vars);
  assert.equal(t.status, "unique");
  assert.deepEqual(t.solution, [0, 1, 1]);
  // Verificar cada ecuación original en GF(2)
  for (const row of GF2_PRESETS.sys3x3.matrix) {
    const lhs = (row[0] * t.solution[0] + row[1] * t.solution[1] + row[2] * t.solution[2]) & 1;
    assert.equal(lhs, row[3]);
  }
}

{
  const t = solveGF2Trace(GF2_PRESETS.inconsistent.matrix, GF2_PRESETS.inconsistent.vars);
  assert.equal(t.status, "inconsistent");
  assert.equal(t.contradictionRow, 1);
}

{
  const t = solveGF2Trace(GF2_PRESETS.infinite.matrix, GF2_PRESETS.infinite.vars);
  assert.equal(t.status, "infinite");
  assert.deepEqual(t.freeVars, [1]);
  assert.deepEqual(t.allSolutions, [[1, 0], [0, 1]]);
}

console.log("[Gauss-Jordan GF(2) + Nivel 1] OK: 8 bytes (original/transferencia/contraejemplo) y 5 casos GF(2) verificados.");
