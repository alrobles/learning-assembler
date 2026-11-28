# Nivel 3 — Qué hace el compilador (`gcc -O0` vs `gcc -O2`)

Los archivos `ops_O0.s` y `ops_O2.s` se generaron directamente desde `02-compiled/01-arithmetic/ops.c`:

```bash
gcc -O0 -S -masm=intel -fno-asynchronous-unwind-tables ../../02-compiled/01-arithmetic/ops.c -o ops_O0.s
gcc -O2 -S -masm=intel -fno-asynchronous-unwind-tables ../../02-compiled/01-arithmetic/ops.c -o ops_O2.s
```

## Lo que aprendes comparando ambos archivos

1. **Sin optimización (`-O0`)**:
   - Crea un *stack frame* (`push rbp; mov rbp, rsp`), guarda los argumentos `rdi` y `rsi` en la pila (`[rbp-8]`, `[rbp-16]`), los vuelve a leer de memoria para operar, y luego deshace el *frame* (`pop rbp`).
   - Es fácil de depurar, pero hace accesos innecesarios a memoria.

2. **Con optimización (`-O2`)**:
   - Elimina completamente el uso de la pila: todo ocurre en registros.
   - **Truco clásico del compilador en `add_i64`**:
     En vez de `mov rax, rdi; add rax, rsi`, GCC emite una sola instrucción:
     ```asm
     lea rax, [rdi+rsi]
     ```
     `lea` (*Load Effective Address*) calcula direcciones de memoria, pero el compilador la usa como un sumador de 3 operandos que no toca las banderas (*flags*).
   - **`endbr64`**: instrucción de seguridad (Intel CET — *Control-flow Enforcement Technology*) que marca puntos válidos de salto indirecto en sistemas Linux modernos.
   - **`div_i64` es idéntico a nuestro ensamblador a mano**: `mov rax, rdi` → `cqo` → `idiv rsi` → `ret`.
