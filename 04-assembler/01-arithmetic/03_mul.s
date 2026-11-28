# Nivel 4 — Programa 3: Multiplicar dos enteros de 64 bits (System V AMD64 ABI)
# Firma C: int64_t mul_i64(int64_t a, int64_t b)
#   rdi = a
#   rsi = b
#   rax = valor de retorno

.intel_syntax noprefix
.text
.global mul_i64

mul_i64:
    mov rax, rdi        # copia 'a' a rax
    imul rax, rsi       # multiplicación entera con signo: rax = rax * b
    ret                 # regresa al llamador con el resultado en rax

.section .note.GNU-stack,"",@progbits
