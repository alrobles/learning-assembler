# Nivel 5 — Código Máquina Real (Hexadecimal y Binario)

Puedes regenerar esta salida en cualquier momento ejecutando:

```bash
./inspect.sh
```

## Los 4 programas en bytes reales (x86_64)

### 1. `01_add.s` — Sumar (`7 bytes`)

| Ensamblador | Hex | Binario | Significado byte a byte |
| --- | --- | --- | --- |
| `mov rax, rdi` | `48 89 f8` | `01001000 10001001 11111000` | `48` = REX.W (64-bit), `89` = `MOV r/m64, r64`, `f8` = ModR/M (`rax` ← `rdi`) |
| `add rax, rsi` | `48 01 f0` | `01001000 00000001 11110000` | `48` = REX.W, `01` = `ADD r/m64, r64`, `f0` = ModR/M (`rax` += `rsi`) |
| `ret` | `c3` | `11000011` | `c3` = *Return near* (saca la dirección de retorno de la pila a `rip`) |

### 2. `02_sub.s` — Restar (`7 bytes`)

| Ensamblador | Hex | Binario | Significado byte a byte |
| --- | --- | --- | --- |
| `mov rax, rdi` | `48 89 f8` | `01001000 10001001 11111000` | Igual que en `add` |
| `sub rax, rsi` | `48 29 f0` | `01001000 00101001 11110000` | `48` = REX.W, `29` = `SUB r/m64, r64`, `f0` = ModR/M (`rax` -= `rsi`) |
| `ret` | `c3` | `11000011` | *Return near* |

> **Observación clave**: entre `01_add` y `02_sub` solo cambia **un único byte** (`0x01` → `0x29`, es decir `00000001` → `00101001`). Todo lo demás es bit por bit idéntico.

### 3. `03_mul.s` — Multiplicar (`8 bytes`)

| Ensamblador | Hex | Binario | Significado byte a byte |
| --- | --- | --- | --- |
| `mov rax, rdi` | `48 89 f8` | `01001000 10001001 11111000` | `rax` ← `rdi` |
| `imul rax, rsi` | `48 0f af c6` | `01001000 00001111 10101111 11000110` | `48` = REX.W, `0f af` = opcode de 2 bytes (`IMUL r64, r/m64`), `c6` = ModR/M (`rax` *= `rsi`) |
| `ret` | `c3` | `11000011` | *Return near* |

### 4. `04_div.s` — Dividir (`9 bytes`)

| Ensamblador | Hex | Binario | Significado byte a byte |
| --- | --- | --- | --- |
| `mov rax, rdi` | `48 89 f8` | `01001000 10001001 11111000` | `rax` ← `rdi` (dividendo) |
| `cqo` | `48 99` | `01001000 10011001` | `48` = REX.W, `99` = extiende signo de `rax` hacia `rdx:rax` (128 bits) |
| `idiv rsi` | `48 f7 fe` | `01001000 11110111 11111110` | `48` = REX.W, `f7` = grupo aritmético unario, `fe` = ModR/M (extensión `/7` = `IDIV` sobre `rsi`) |
| `ret` | `c3` | `11000011` | *Return near* (`rax` tiene el cociente; `rdx` tiene el residuo) |

## Anatomía rápida de un byte `ModR/M`

Un byte `ModR/M` se divide en 3 campos de bits: `[mod: 2 bits | reg: 3 bits | rm: 3 bits]`.

Por ejemplo, en `add rax, rsi` (`48 01 f0`), el byte `0xf0` es `11 110 000`:
- `mod = 11` → ambos operandos son registros (no memoria)
- `reg = 110` (`6`) → registro `rsi`
- `rm  = 000` (`0`) → registro `rax`

Esta misma decodificación es la base que usaremos más adelante para construir nuestro **mini-emulador** y el **visualizador web**.
