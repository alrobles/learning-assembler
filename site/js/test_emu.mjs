import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MiniCPU, toI64 } from "./x86_emu.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const vectorsPath = path.resolve(
  __dirname,
  "../../00-ai-intent/01-arithmetic/test_vectors.json"
);
const vectors = JSON.parse(fs.readFileSync(vectorsPath, "utf8"));

let total = 0;
for (const op of ["add", "sub", "mul", "div"]) {
  for (const c of vectors[op]) {
    const cpu = new MiniCPU(op, BigInt(c.a), BigInt(c.b));
    const got = cpu.run();
    assert.equal(got, BigInt(c.expected), `${op}(${c.a}, ${c.b}) => ${got} != ${c.expected}`);
    assert.equal(cpu.halted, true);
    assert.equal(cpu.fault, null);
    total += 1;
  }
}

// Bonus: GCC -O2 lea rax, [rdi+rsi]
for (const c of vectors.add) {
  const cpu = new MiniCPU("add_lea", BigInt(c.a), BigInt(c.b));
  assert.equal(cpu.run(), BigInt(c.expected));
  // lea no modifica flags
  assert.deepEqual(cpu.flags, { ZF: 0, SF: 0, OF: 0, CF: 0 });
  total += 1;
}

// Hardware #DE en división por cero
const divZero = new MiniCPU("div", 7n, 0n);
divZero.run();
assert.ok(divZero.fault && divZero.fault.includes("#DE"), "Debe disparar #DE");
total += 1;

// Verificar residuo en rdx para -7 / 2
const divNeg = new MiniCPU("div", -7n, 2n);
assert.equal(divNeg.run(), -3n);
assert.equal(toI64(divNeg.regs.rdx), -1n);
total += 1;

console.log(`[MiniCPU JS] OK: ${total} casos verificados (incluye lea y #DE).`);
