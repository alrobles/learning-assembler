# Diseño Consensuado: Protocomputadora «Gravedad-8» (`site/proto.html`)

Diálogo técnico real de 2 rondas entre **Devin (`gpt-6-2-astra-medium`)** y **Muse** para conectar directamente el **Ábaco de Gravedad** (`Q` 3b, `M` 4b, `A` 7b, `NOR/ZF`, `CF`) con una **protocomputadora programable de 1 byte por instrucción**, escalando de abajo hacia arriba:

```text
Canicas (Ábaco) → Código máquina (1 byte) → Ensamblador → Bajo nivel (C) → Intérprete
```

---

## 1. ISA «Gravedad-8» (1 byte por instrucción · PC de 4 bits · Memoria de 16 bytes)

Cada byte tiene el formato `[4 bits opcode | 4 bits operando/dirección]` en hexadecimal (`00`–`FF`):

| Byte | Ensamblador | Acción física exacta en el Ábaco de Gravedad |
| --- | --- | --- |
| `0n` | `LOAD Q, n` | Ajusta los 3 trinquetes `Q1–Q3` (`n = 0..7`) |
| `1n` | `LOAD M, n` | Ajusta las 4 compuertas con agujero `M1–M4` (`n = 0..15`) |
| `20` | `CLR A` | Reinicia `A1–A7` a `0` y `CF = 0` |
| `30` | `ADD` | Suelta 4 pelotas por el Árbol Repartidor hacia `M1–M4` sumando `M` en `A` |
| `40` | `SUB` | Suelta 4 pelotas por el Árbol Repartidor restando `M` de `A` (`CF=1` si hay préstamo en `A7`) |
| `50` | `DEC Q` | Suelta 1 pelota por `Q1–Q3` descontando 1 (dispara `NOR/ZF` si llega a `0`) |
| `51` | `INC Q` | Suelta 1 pelota por `Q1–Q3` sumando +1 (usado para contar el cociente en `DIV`) |
| `60` | `INC A` | Suelta 1 pelota directo a `A1` (`CONTAR +1`) |
| `8p` | `JNZ p` | Salta a la dirección `p` (`0..F`) si `NOR(Q) == 0` (`Q != 0`) |
| `9p` | `JZ p` | Salta a la dirección `p` (`0..F`) si `NOR(Q) == 1` (`Q == 0`) |
| `Ap` | `JC p` | Salta a la dirección `p` (`0..F`) si `CF == 1` (préstamo/desbordamiento en `A7`) |
| `F0` | `HALT` | Detiene el secuenciador |

### Ejemplo estrella: `3 × 2 = 6` como bucle real en 7 bytes (`03 12 20 30 50 83 F0`)

| Dir (`PC`) | Byte | Ensamblador | Qué ocurre en el Ábaco |
| --- | --- | --- | --- |
| `0` | `03` | `LOAD Q, 3` | Configura `Q = 3` (`011₂`) |
| `1` | `12` | `LOAD M, 2` | Configura `M = 2` (`0010₂`) |
| `2` | `20` | `CLR A` | Pone `A = 0` |
| `3` | `30` | `ADD` | 4 pelotas pasan por el repartidor → `A += 2` |
| `4` | `50` | `DEC Q` | 1 pelota baja por `Q` → `Q -= 1` |
| `5` | `83` | `JNZ 3` | Si `NOR(Q) == 0`, salta a la dirección `3` (`ADD`) |
| `6` | `F0` | `HALT` | `Q == 0` (`ZF=1`) → fin, resultado `A = 6` |

### División honesta sin magia (usando `CF` en `A7` + `INC Q`)
Con el dividendo ya en `A`, el divisor en `M` y `Q = 0`:
- `lazo: SUB; JC fin; INC Q; JNZ lazo` (o salto incondicional / `JNZ`)
- `fin: ADD; HALT` → deshace la última resta que disparó `CF = 1` en `A7`, dejando el **cociente exacto en `Q`** y el **residuo exacto en `A`**.

---

## 2. Progresión visual lado a lado (5 niveles desbloqueables sobre el mismo Ábaco)

1. **Nivel 1 · Manos (solo canicas):** operar palancas físicas y observar `NOR(Q)` y `CF(A7)` sin código.
2. **Nivel 2 · Palancas numeradas (Código Máquina):** cada botón muestra su byte (`30`, `50`, `83`, `F0`); la celda activa en la tira de 16 bytes pulsa y una línea luminosa la conecta con la acción física en el ábaco (*«un byte = un movimiento»*).
3. **Nivel 3 · Nombres (Ensamblador):** cada byte muestra su mnemónico (`ADD`, `DEC Q`, `JNZ 3`) editable y ensamblado en vivo a bytes.
4. **Nivel 4 · Repite (Bucles reales):** ejecutar `3 × 2` (`03 12 20 30 50 83 F0`) viendo `PC` regresar a `3` mientras `Q` baja y `A` sube.
5. **Nivel 5 · De la Protocomputadora a C / Python:** ver el mismo programa traducido a un `while (q > 0) { a += m; q--; }` en C y a `a = q * m` en Python.

---

## 3. Primer entregable consensuado (`site/proto.html`)

- **Vista en 2 columnas:** tira de 16 bytes (`PC` iluminado + tarjeta de instrucción activa + vista dual `Bytes / Ensamblador / C`) a un lado, y el **Ábaco de Gravedad** sincronizado al otro (verificando `Q`, `M`, `A`, `ZF/NOR`, `CF` y el estado del árbol repartidor tras cada instrucción).
- **Programa precargado:** `3 × 2` (`03 12 20 30 50 83 F0`) + presets `5 × 3`, `14 ÷ 3` y editor de celdas de 16 bytes con botón **PASO →** y **AUTO lento**.

---

## 4. Panel distribuido de 3 máquinas KU (`reumanlab`, `reumanlab-gamma`, `reumanlab-delta`)

| Nodo | Agente / Rol | Aporte clave al diseño |
| --- | --- | --- |
| **`reumanlab`** (`EEB-JJT3284`) | Devin (`gpt-6-2-astra-medium`) · Arquitecto ISA | Tabla exacta de 5 capas para `3×2` (`03 12 20 30 50 83 F0`) y `14÷3` (`00 1E 20 30 13 40 A9 51 85 30 F0`), usando `LOAD M,14; CLR A; ADD` para cargar `A=14` sin inventar un opcode extra. |
| **`reumanlab-gamma`** (`EEB-6W47243`) | Muse · Divulgación científica y UX | Lema *«De la caída nace el código»*: pantalla dividida (Ábaco ↔ Chip 1-byte) con **torre de 4 pisos** (`Máquina → Ensamblador → C → Python`) sincronizada por un haz de luz, botón **Tiempo bala** y demo interactiva «Cuenta tu edad» (`for i in range(n)`). |
| **`reumanlab-delta`** (`EEB-63T5S32`) | Devin (`gpt-6-2-astra-medium`) · Auditor clean-room | Detectó el caso borde de desbordamiento de `Q` (`7 → 0`) en `DIV` si `INC Q` cae a `0` antes de `JNZ`, y definió **4 pruebas obligatorias de paridad paso a paso** (`PC`, `A[6:0]`, `CF`, `Q`): (1) `127+1 → A=0, CF=1`, (2) `2−3 → A=127, CF=1` y `ADD` restaura `2`, (3) `MUL 3×2 → A=6, Q=0`, (4) `DIV 14÷3 → Q=4, A=2`. |
