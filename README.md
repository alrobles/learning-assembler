# learning-assembler

Práctica guiada para aprender **ensamblador (x86_64)** e **ingeniería inversa** descendiendo paso a paso por los **niveles de abstracción** de la computación moderna: desde la especificación en lenguaje natural con IA generativa hasta el código máquina ejecutado por la CPU.

## La escalera de abstracción

```text
  [Nivel 0]  IA Generativa / Lenguaje Natural   ──► Intención, especificación, oráculo de pruebas
       │
       ▼
  [Nivel 1]  Interpretados (Python / R)         ──► Prototipado, bytecode, runtime dinámico
       │
       ▼
  [Nivel 2]  Compilados (C / C++ / Rust)        ──► Tipos fijos, memoria explícita, punteros, ABI
       │
       ▼
  [Nivel 3]  El Compilador (GCC / IR / Passes)  ──► AST → GIMPLE/SSA → optimización → código asm
       │
       ▼
  [Nivel 4]  Ensamblador (x86_64, sintaxis Intel)──► Registros, pila, flags, saltos, SIMD
       │
       ▼
  [Nivel 5]  Código Máquina / ELF / RE          ──► Bytes, opcodes, desensamblado, depuración
```

> Ver el mapa completo de cada capa en [ABSTRACTION_LADDER.md](ABSTRACTION_LADDER.md).

Para una primera clase con canicas, abre **Proto Pro → ¿Qué cero ve JZ?**.
La [guía del Laboratorio Dual](LABORATORIO_DUAL.md) incluye el experimento,
sus controles y la ruta desde el sensor mecánico hasta las banderas de x86.

## Metodología: descenso e ingeniería inversa

Cada práctica sigue el mismo algoritmo pequeño (por ejemplo: suma de arreglo, búsqueda, conteo de bits, producto punto) bajando por todas las capas:

1. **Definir el contrato (Nivel 0)**: qué entra, qué sale, casos borde y suite de verificación.
2. **Implementar en alto nivel (Nivel 1)**: Python y/o R, inspeccionando su bytecode (`dis`, `compiler::disassemble`).
3. **Bajar a lenguaje de sistemas (Nivel 2)**: C (y opcionalmente C++/Rust), controlando tipos y memoria.
4. **Abrir la caja negra del compilador (Nivel 3)**: comparar `gcc -O0`, `-O2` y `-O3`, y ver sus representaciones intermedias.
5. **Escribir y leer ensamblador (Nivel 4)**: x86_64 en sintaxis Intel (`.intel_syntax noprefix`), siguiendo la convención **System V AMD64 ABI** en Linux.
6. **Invertir el proceso (Nivel 5)**: tomar un binario compilado, inspeccionarlo con `objdump` y `gdb`, y reconstruir la lógica original.

## Estructura del repositorio

| Directorio | Nivel | Contenido |
| --- | --- | --- |
| `00-ai-intent/` | Nivel 0 | Especificaciones, contratos y generadores de casos de prueba |
| `01-interpreted/` | Nivel 1 | Implementaciones en Python y R + inspección de bytecode |
| `02-compiled/` | Nivel 2 | Implementaciones en C / C++ / Rust y pruebas de ABI |
| `03-compiler/` | Nivel 3 | Dumps de compilador (`-S`, `-fdump-tree-*`), comparativas `-O0` vs `-O2` vs `-O3` |
| `04-assembler/` | Nivel 4 | Rutinas en ensamblador x86_64 (sintaxis Intel) enlazadas y probadas |
| `05-machine-and-re/` | Nivel 5 | Retos de ingeniería inversa, desensamblado (`objdump`) y análisis con `gdb` |
| `site/` | Web | Página interactiva «Dentro del silicio» + mini-emulador x86_64 (HTML/CSS/JS puro, offline) |

### Ver la página interactiva en local

```bash
python3 -m http.server -d site 8080
# Abre http://localhost:8080
```

## Herramientas base (Linux x86_64)

- **Compilación y ensamblado**: `gcc`, `as` (GNU Assembler con `.intel_syntax noprefix`), `ld`
- **Inspección y depuración**: `objdump -d -M intel`, `objcopy`, `readelf`, `gdb`
- **Rendimiento**: `perf`
- **Alto nivel**: `python3`, `Rscript`

## Hoja de ruta

1. **Bloque 1 — Aritmética básica (`01-arithmetic`)**: 4 programas (`add`, `sub`, `mul`, `div`) recorriendo los 6 niveles hasta los bytes reales en hex y binario.
2. **Bloque 2 — Calculadora real en puro ensamblador (`04-assembler/02-calculator/`)**: ejecutable nativo Linux de **493 bytes** en `.text` (cero C, cero `libc`, `syscall` directo) + visualizador `site/calculator.html`.
3. **Bloque 3 — Ábaco de Gravedad (`site/mecanica.html`)**: computadora mecánica original de terrazas inclinadas (3 bits × 4 bits → 7 bits) con canicas que caen por gravedad (`CONTAR`, `SUMAR`, `RESTAR`, `MULTIPLICAR`).
4. **Bloque 4 — Laboratorio web «Dentro del silicio» (`site/`)**: escalera de 6 niveles, compuertas de `add` (`alu.html`), máquina visual x86_64 (`emulator.html`) y retos de ingeniería inversa (`challenges.html`).
