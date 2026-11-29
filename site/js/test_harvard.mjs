import assert from "node:assert/strict";
import { HarvardCPU, assembleHarvard, HARVARD_PRESETS } from "./harvard_emu.js";

function runPreset(key, overrideData = null, maxSteps = 200) {
  const p = HARVARD_PRESETS[key];
  const bytes = assembleHarvard(p.asm);
  const cpu = new HarvardCPU();
  cpu.load(bytes, overrideData ?? p.initData);
  for (let i = 0; i < maxSteps && !cpu.halted; i++) cpu.step();
  assert.equal(cpu.halted, true, `${key} debe llegar a HALT`);
  return cpu;
}

// 1. Prueba de aceptación Harvard P2 (Astra): Programa[0]=0x60 intacto, Datos[0]=1, A=1
{
  const cpu = runPreset("roundtrip");
  assert.equal(cpu.prog[0], 0x60);
  assert.equal(cpu.data[0], 1);
  assert.equal(cpu.A, 1);
}

// 2. Suma de arreglo en RAM D[0..4] = [3, 5, 8, 2, 7] -> 25
{
  const cpu = runPreset("arrsum");
  assert.equal(cpu.A, 25);
  assert.equal(cpu.Q, 0);
}

// 3. Máximo de arreglo en RAM D[0..4] = [4, 19, 7, 42, 11] -> 42
{
  const cpu = runPreset("arrmax");
  assert.equal(cpu.A, 42);
}

// 4. Cifrado XOR reversible: 1ª pasada cifra, 2ª pasada sin borrar RAM restaura exacto
{
  const orig = [...HARVARD_PRESETS.xorcipher.initData];
  const cpu = runPreset("xorcipher");
  const encrypted = Array.from(cpu.data.slice(0, orig.length));
  assert.notDeepEqual(encrypted, orig);
  assert.deepEqual(encrypted, orig.map((v) => v ^ 10));

  // Re-ejecutar conservando RAM
  cpu.reset();
  for (let i = 0; i < 200 && !cpu.halted; i++) cpu.step();
  assert.equal(cpu.halted, true);
  assert.deepEqual(Array.from(cpu.data.slice(0, orig.length)), orig);
}

// 5. Gauss-Jordan GF(2) en vivo: Caso A (pivote 0 -> hace SWAP + XOR -> [101, 011])
{
  const cpu = runPreset("gf2_gauss", [0b011, 0b110]);
  assert.equal(cpu.data[0], 0b101); // x = 1
  assert.equal(cpu.data[1], 0b011); // y = 1
}

// 6. Gauss-Jordan GF(2) en vivo: Caso B (ya hay pivote 1 -> salta SWAP, solo XOR -> [100, 011])
{
  const cpu = runPreset("gf2_gauss", [0b111, 0b011]);
  assert.equal(cpu.data[0], 0b100); // x = 0
  assert.equal(cpu.data[1], 0b011); // y = 1
}

// 7. Invertir vector in-place con SWAP A, [Q]
{
  const cpu = runPreset("reverse");
  assert.deepEqual(Array.from(cpu.data.slice(0, 4)), [4, 3, 2, 1]);
}

// 8. Rechazo de dirección fuera de rango [16] en ensamblador (requisito Astra P2)
assert.throws(() => assembleHarvard("LOAD A, [16]\nHALT"), /rango/);
assert.throws(() => assembleHarvard("STORE [16], A\nHALT"), /rango/);

console.log("[Gravedad-H Harvard] OK: 6 presets (incl. Gauss-Jordan GF(2) con/sin SWAP, XOR reversible, [Q] indirecto) y límites verificados.");
