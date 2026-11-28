# Nivel 4 — Programa 4: Dividir dos enteros de 64 bits (System V AMD64 ABI)
# Firma C: int64_t div_i64(int64_t a, int64_t b)
#   rdi = a (dividendo)
#   rsi = b (divisor, b != 0)
#   rax = cociente (truncado hacia cero)
#   rdx = residuo (no se devuelve aquí, pero idiv lo escribe)

.intel_syntax noprefix
.text
.global div_i64

div_i64:
    mov rax, rdi        # coloca el dividendo 'a' en rax
    cqo                 # extiende el signo de rax (64b) a rdx:rax (128b)
    idiv rsi            # divide rdx:rax entre rsi -> cociente en rax, residuo en rdx
    ret                 # regresa al llamador con el cociente en rax

.section .note.GNU-stack,"",@progbits
