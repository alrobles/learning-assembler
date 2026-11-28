"""Nivel 1 (Python): las 4 operaciones aritméticas + inspección de bytecode."""

from __future__ import annotations

import dis
import json
from pathlib import Path


def add_i64(a: int, b: int) -> int:
    return a + b


def sub_i64(a: int, b: int) -> int:
    return a - b


def mul_i64(a: int, b: int) -> int:
    return a * b


def div_i64(a: int, b: int) -> int:
    # Truncación hacia cero (como C y x86_64 idiv), no floor division (//)
    q = abs(a) // abs(b)
    return -q if (a < 0) ^ (b < 0) else q


OPS = {
    "add": add_i64,
    "sub": sub_i64,
    "mul": mul_i64,
    "div": div_i64,
}


def run_tests() -> None:
    vectors_path = (
        Path(__file__).resolve().parents[2]
        / "00-ai-intent"
        / "01-arithmetic"
        / "test_vectors.json"
    )
    vectors = json.loads(vectors_path.read_text(encoding="utf-8"))
    total = 0
    for name, fn in OPS.items():
        for case in vectors[name]:
            got = fn(case["a"], case["b"])
            assert got == case["expected"], (
                f"{name}({case['a']}, {case['b']}) = {got}, expected {case['expected']}"
            )
            total += 1
    print(f"[Python] OK: {total} casos verificados.")


def show_bytecode() -> None:
    for name, fn in OPS.items():
        print(f"\n=== CPython bytecode: {name}_i64 ===")
        dis.dis(fn)


if __name__ == "__main__":
    run_tests()
    show_bytecode()
