# Nivel 4 — Programa 1: Sumar dos enteros de 64 bits (System V AMD64 ABI)
# Firma C: int64_t add_i64(int64_t a, int64_t b)
#   rdi = a
#   rsi = b
#   rax = valor de retorno

.intel_syntax noprefix
.text
.global add_i64

add_i64:
    mov rax, rdi        # copia 'a' al acumulador (rax)
    add rax, rsi        # rax = rax + b (actualiza flags ZF, SF, OF, CF)
    ret                 # regresa al llamador con el resultado en rax

.section .note.GNU-stack,"",@progbits
