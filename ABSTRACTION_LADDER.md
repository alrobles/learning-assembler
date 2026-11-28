# Niveles de Abstracción del Aprendizaje

Este documento describe cada capa desde la intención humana asistida por IA hasta los bytes que decodifica la CPU, explicando **qué oculta cada capa**, **qué se gana/pierde al bajar** y **cómo observarla** en Linux x86_64.

---

## Nivel 0 — IA Generativa y Lenguaje Natural

- **Qué es**: La capa más alta de abstracción disponible hoy. Expresamos *qué* queremos (especificación, invariantes, casos borde) sin comprometernos todavía con una implementación concreta.
- **Qué oculta**: Sintaxis, estructuras de datos, gestión de memoria, detalles de hardware.
- **Valor en este proyecto**:
  - Diseñar especificaciones claras y oráculos de prueba para validar todas las capas inferiores.
  - Explicar y contrastar salidas del compilador y desensamblados.
  - Acelerar el ciclo de hipótesis → prueba → medición.
- **Límite**: Sin bajar a las capas inferiores no puedes verificar *por qué* algo es lento, inseguro o se comporta distinto a lo esperado en hardware real.

---

## Nivel 1 — Lenguajes Interpretados (Python / R)

- **Qué es**: Lenguajes orientados a productividad humana y análisis de datos, ejecutados por una máquina virtual o intérprete (CPython, GNU R).
- **Qué ocurre debajo**:
  - El código fuente se compila a un **bytecode** o árbol AST que un bucle intérprete evalúa en tiempo de ejecución.
  - Los números y variables viven dentro de objetos con metadatos (*boxing*, conteo de referencias / *garbage collection*, despacho dinámico de tipos).
- **Cómo observarlo**:
  - Python: `python3 -m dis archivo.py`
  - R: `compiler::disassemble(compiler::cmpfun(fn))`
- **Costo de la abstracción**: Cada operación simple (como `a + b`) implica comprobar tipos, despachar operadores y manejar memoria dinámicamente.

---

## Nivel 2 — Lenguajes Compilados (C / C++ / Rust)

- **Qué es**: Lenguajes que se traducen *ahead-of-time* directamente a código máquina nativo, con representación explícita de memoria y tipos de tamaño fijo (`int32_t`, `uint64_t`, `double`).
- **Qué ocurre debajo**:
  - Desaparece el intérprete y el *boxing*: un `int64_t` ocupa exactamente 8 bytes en un registro o en la pila.
  - Control explícito de **stack** vs **heap**, punteros y disposición contigua en memoria (*cache locality*).
  - Las funciones se comunican mediante una **ABI** (*Application Binary Interface*); en Linux x86_64 es **System V AMD64**:
    - Argumentos enteros/punteros: `rdi`, `rsi`, `rdx`, `rcx`, `r8`, `r9`
    - Argumentos flotantes: `xmm0`–`xmm7`
    - Valor de retorno: `rax` (o `xmm0`)
- **Puente clave**: C es casi un "ensamblador portable"; entender cómo C mapea a registros y pila hace que el salto a ensamblador sea natural.

---

## Nivel 3 — El Compilador (GCC / Clang / LLVM)

- **Qué es**: El puente real entre el pensamiento estructurado humano y la máquina. No es una traducción literal línea por línea: es una cadena de transformaciones matemáticas.
- **Fases principales**:
  1. **Front-end**: código fuente → AST (árbol de sintaxis).
  2. **Middle-end (IR)**: representación intermedia independiente de arquitectura (GIMPLE/SSA en GCC, LLVM IR en Clang). Aquí ocurren la mayoría de las optimizaciones: *constant folding*, *dead code elimination*, *inlining*, *loop unrolling*, *auto-vectorization*.
  3. **Back-end**: selección de instrucciones, asignación de registros (*register allocation*) y planificación de pipeline para x86_64.
- **Cómo observarlo**:
  - Emitir ensamblador Intel: `gcc -O0 -S -masm=intel foo.c -o foo_O0.s`
  - Comparar con optimización: `gcc -O2 -S -masm=intel foo.c -o foo_O2.s`
  - Ver IR de GCC: `gcc -O2 -fdump-tree-optimized foo.c`

---

## Nivel 4 — Ensamblador (x86_64, sintaxis Intel)

- **Qué es**: Representación simbólica 1-a-1 (casi exacta) de las instrucciones de la CPU. Aquí ya no hay `if`, `for`, ni variables con tipo: solo **registros**, **banderas (flags)**, **saltos** y **direcciones de memoria**.
- **Núcleo mínimo para empezar (~20 instrucciones)**:
  - Movimiento y direcciones: `mov`, `lea`, `push`, `pop`
  - Aritmética y bits: `add`, `sub`, `imul`, `inc`, `dec`, `and`, `or`, `xor`, `shl`, `shr`
  - Comparación y control de flujo: `cmp`, `test`, `jmp`, `je`/`jne`, `jg`/`jl`/`jge`/`jle`, `call`, `ret`
- **Por qué sintaxis Intel**: `dst, src` (ej. `mov rax, rdi`), sin prefijos `%` ni `$`, más legible y estándar en ingeniería inversa (`objdump -M intel`, `gdb`, Ghidra, Radare2).

---

## Nivel 5 — Código Máquina, Binarios ELF e Ingeniería Inversa

- **Qué es**: La secuencia real de bytes (*opcodes*) que la CPU lee desde memoria y ejecuta, empaquetada en Linux dentro del formato **ELF** (`.text`, `.rodata`, `.data`, `.bss`).
- **Qué ocurre en ingeniería inversa**:
  - Es recorrer la escalera **en sentido contrario**: partir del binario (Nivel 5) → desensamblar (Nivel 4) → reconocer patrones del compilador (Nivel 3) → reconstruir estructuras y lógica de alto nivel (Niveles 2–0).
- **Cómo observarlo**:
  - Desensamblado con bytes en hexadecimal: `objdump -d -M intel archivo.o`
  - Extraer solo los bytes puros de `.text` (código máquina): `objcopy -O binary -j .text archivo.o code.bin`
  - Ver los bytes en **hexadecimal**: `hexdump -C code.bin` (o `od -tx1 -An code.bin`)
  - Ver los **bits (0s y 1s)** reales que lee la CPU: `xxd -b code.bin` (o con Python: `python3 -c "print(' '.join(f'{b:08b}' for b in open('code.bin','rb').read()))"`)
  - Estructura ELF: `readelf -S archivo.o`
  - Ejecución paso a paso viendo registros: `gdb ./binario` (`set disassembly-flavor intel`, `si`, `info registers`)
