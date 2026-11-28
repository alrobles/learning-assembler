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

// Bonus: GCC -O2 lea rax, [rdi+rsi] con a=-1, b=1 vs add
const addZero = new MiniCPU("add", -1n, 1n);
assert.equal(addZero.run(), 0n);
assert.equal(addZero.flags.ZF, 1);
assert.equal(addZero.flags.CF, 1);
total += 1;

const leaZero = new MiniCPU("add_lea", -1n, 1n);
assert.equal(leaZero.run(), 0n);
assert.deepEqual(leaZero.flags, { ZF: 0, SF: 0, OF: 0, CF: 0 });
total += 1;

// Hardware #DE en división por cero
const divZero = new MiniCPU("div", 7n, 0n);
divZero.run();
assert.ok(divZero.fault && divZero.fault.includes("#DE"), "Debe disparar #DE en b=0");
total += 1;

// Hardware #DE en INT64_MIN / -1 (Devin GPT-6.2 Astra)
const divMin = new MiniCPU("div", -(1n << 63n), -1n);
divMin.run();
assert.ok(divMin.fault && divMin.fault.includes("#DE"), "Debe disparar #DE en INT64_MIN / -1");
total += 1;

// Residuo negativo en rdx y banderas indefinidas (null) tras idiv válido
const divNeg = new MiniCPU("div", -7n, 2n);
assert.equal(divNeg.run(), -3n);
assert.equal(toI64(divNeg.regs.rdx), -1n);
assert.deepEqual(divNeg.flags, { ZF: null, SF: null, OF: null, CF: null });
total += 1;

// Step-back (Muse)
const backCpu = new MiniCPU("add", 10n, 5n);
backCpu.step(); // mov rax, rdi -> rax = 10
assert.equal(toI64(backCpu.regs.rax), 10n);
backCpu.step(); // add rax, rsi -> rax = 15
assert.equal(toI64(backCpu.regs.rax), 15n);
assert.equal(backCpu.stepBack(), true);
assert.equal(toI64(backCpu.regs.rax), 10n);
assert.equal(backCpu.stepCount, 1);
total += 1;

console.log(`[MiniCPU JS] OK: ${total} casos verificados (incluye add vs lea, INT64_MIN/-1 #DE, flags indefinidas y stepBack).`);
