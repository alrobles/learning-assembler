# Nivel 4 — Programa 2: Restar dos enteros de 64 bits (System V AMD64 ABI)
# Firma C: int64_t sub_i64(int64_t a, int64_t b)
#   rdi = a
#   rsi = b
#   rax = valor de retorno

.intel_syntax noprefix
.text
.global sub_i64

sub_i64:
    mov rax, rdi        # copia 'a' al acumulador (rax)
    sub rax, rsi        # rax = rax - b (actualiza flags ZF, SF, OF, CF)
    ret                 # regresa al llamador con el resultado en rax

.section .note.GNU-stack,"",@progbits
