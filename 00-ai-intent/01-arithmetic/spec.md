# Práctica 01 — Aritmética entera de 64 bits (`add`, `sub`, `mul`, `div`)

## Contrato (Nivel 0 — Intención)

Implementar y verificar **4 operaciones independientes** sobre enteros con signo de 64 bits (`int64_t`):

1. `add_i64(a, b) -> a + b`
2. `sub_i64(a, b) -> a - b`
3. `mul_i64(a, b) -> a * b`
4. `div_i64(a, b) -> trunc(a / b)` (división entera truncada hacia cero, con `b != 0`)

## Reglas y casos borde

- **Signo**: todos los operandos son enteros con signo en complemento a dos (64 bits).
- **División entera**: debe truncar hacia cero (ej. `-7 / 2 == -3`, `7 / -2 == -3`, `-7 / -2 == 3`).
  - *Nota importante*: en Python `//` hace *floor division* (`-7 // 2 == -4`), por lo que en Python se usa `int(a / b)` (o truncamiento entero explícito) para coincidir con C y `idiv` de x86_64.
  - En R, `trunc(a / b)` trunca hacia cero.
- **División entre cero**: fuera del dominio (en hardware x86_64 dispara `#DE` / `SIGFPE`).

## Oráculo de pruebas

Todos los niveles (Python, R, C y ensamblador x86_64) deben pasar los casos definidos en `test_vectors.json`.
