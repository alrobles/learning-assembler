# ==============================================================================
# Bloque 2 — Calculadora real desde cero en puro ensamblador x86_64 (Linux)
# Cero C, cero libc, cero printf: habla directo al kernel con `syscall` (0f 05).
#
# Uso:
#   echo "12 * 7" | ./calc        -> 84
#   echo "-7 / 2" | ./calc        -> -3
#   echo "7 / 0"  | ./calc        -> ERR: div0
#
# Ensamblar y enlazar:
#   as -o calc.o calc.s && ld -o calc calc.o
# ==============================================================================

.intel_syntax noprefix

.bss
inbuf:  .skip 128               # buffer donde sys_read guarda lo tecleado
outbuf: .skip 32                # buffer donde format_i64 construye dígitos ASCII

.section .rodata
err_div:  .ascii "ERR: div0\n"
.equ err_div_len, . - err_div
err_fmt:  .ascii "ERR: syntax\n"
.equ err_fmt_len, . - err_fmt

.text
.global _start

_start:
    # 1) sys_read(fd=0 stdin, buf=inbuf, count=127)
    xor rax, rax                # syscall 0 = sys_read
    xor rdi, rdi                # fd 0 = stdin
    lea rsi, [rip + inbuf]
    mov rdx, 127
    syscall

    cmp rax, 0
    jle .exit_ok                # EOF o lectura vacía
    lea rsi, [rip + inbuf]
    mov byte ptr [rsi + rax], 0 # terminador nulo

    # 2) Leer primer entero (a) -> r12
    call skip_spaces
    call parse_i64
    test rdx, rdx
    jz .syntax_error
    mov r12, rax

    # 3) Leer operador (+, -, *, /) -> r13b
    call skip_spaces
    mov r13b, byte ptr [rsi]
    test r13b, r13b
    jz .syntax_error
    inc rsi

    # 4) Leer segundo entero (b) -> r14
    call skip_spaces
    call parse_i64
    test rdx, rdx
    jz .syntax_error
    mov r14, rax

    # 5) Despachar operador y ejecutar en la ALU
    mov rax, r12                # rax = a
    cmp r13b, '+'
    je .do_add
    cmp r13b, '-'
    je .do_sub
    cmp r13b, '*'
    je .do_mul
    cmp r13b, '/'
    je .do_div
    jmp .syntax_error

.do_add:
    add rax, r14
    jmp .print_result

.do_sub:
    sub rax, r14
    jmp .print_result

.do_mul:
    imul rax, r14
    jmp .print_result

.do_div:
    test r14, r14
    jz .div_error               # proteger contra división por cero (#DE)
    mov rcx, 0x8000000000000000
    cmp rax, rcx
    jne .div_ok
    cmp r14, -1
    je .div_error               # proteger contra INT64_MIN / -1 (#DE)
.div_ok:
    cqo                         # extiende signo de rax -> rdx:rax (128 bits)
    idiv r14                    # cociente en rax, residuo en rdx
    jmp .print_result

.print_result:
    # 6) Convertir entero en rax -> texto ASCII en outbuf
    call format_i64             # devuelve rsi = inicio texto, rdx = longitud
    mov rax, 1                  # syscall 1 = sys_write
    mov rdi, 1                  # fd 1 = stdout
    syscall
    jmp .exit_ok

.div_error:
    mov rax, 1
    mov rdi, 1
    lea rsi, [rip + err_div]
    mov rdx, err_div_len
    syscall
    mov rdi, 1
    jmp .exit_code

.syntax_error:
    mov rax, 1
    mov rdi, 1
    lea rsi, [rip + err_fmt]
    mov rdx, err_fmt_len
    syscall
    mov rdi, 2
    jmp .exit_code

.exit_ok:
    xor rdi, rdi
.exit_code:
    mov rax, 60                 # syscall 60 = sys_exit
    syscall

# ------------------------------------------------------------------------------
# skip_spaces: avanza rsi mientras apunte a ' ', '\t', '\r' o '\n'
# ------------------------------------------------------------------------------
skip_spaces:
.ss_loop:
    mov al, byte ptr [rsi]
    cmp al, ' '
    je .ss_next
    cmp al, '\t'
    je .ss_next
    cmp al, '\r'
    je .ss_next
    cmp al, '\n'
    je .ss_next
    ret
.ss_next:
    inc rsi
    jmp .ss_loop

# ------------------------------------------------------------------------------
# parse_i64: convierte dígitos ASCII en [rsi] a entero con signo en rax.
# Salida: rax = valor, rdx = 1 si leyó al menos un dígito (0 si error), rsi avanzado.
# ------------------------------------------------------------------------------
parse_i64:
    xor rax, rax                # acumulador = 0
    xor rdx, rdx                # dígitos leídos = 0
    xor r8, r8                  # bandera negativo = 0

    mov cl, byte ptr [rsi]
    cmp cl, '-'
    jne .p_check_plus
    mov r8, 1
    inc rsi
    jmp .p_loop
.p_check_plus:
    cmp cl, '+'
    jne .p_loop
    inc rsi

.p_loop:
    movzx rcx, byte ptr [rsi]
    sub rcx, '0'                # convierte ASCII '0'..'9' -> 0..9
    cmp rcx, 9
    ja .p_done                  # si < 0 o > 9 (sin signo), termina
    imul rax, rax, 10           # acc = acc * 10
    add rax, rcx                # acc = acc + dígito
    mov rdx, 1
    inc rsi
    jmp .p_loop

.p_done:
    test r8, r8
    jz .p_ret
    neg rax                     # complemento a dos si había '-'
.p_ret:
    ret

# ------------------------------------------------------------------------------
# format_i64: convierte entero con signo en rax a ASCII + '\n' dentro de outbuf.
# Salida: rsi = puntero al inicio, rdx = longitud en bytes.
# ------------------------------------------------------------------------------
format_i64:
    lea r9, [rip + outbuf + 31] # construimos de derecha a izquierda
    mov byte ptr [r9], '\n'
    mov rsi, r9
    mov r10, 10                 # divisor base 10
    xor r8, r8                  # bandera negativo = 0

    test rax, rax
    jns .f_loop_start
    mov r8, 1
    neg rax                     # valor absoluto (maneja bien todos salvo INT64_MIN)

.f_loop_start:
    test rax, rax
    jnz .f_loop
    dec rsi
    mov byte ptr [rsi], '0'     # caso especial: 0
    jmp .f_finish

.f_loop:
    xor rdx, rdx
    div r10                     # división sin signo: rax = rax / 10, rdx = rax % 10
    add dl, '0'                 # dígito 0..9 -> ASCII '0'..'9'
    dec rsi
    mov byte ptr [rsi], dl
    test rax, rax
    jnz .f_loop

    test r8, r8
    jz .f_finish
    dec rsi
    mov byte ptr [rsi], '-'

.f_finish:
    lea rdx, [rip + outbuf + 32]
    sub rdx, rsi                # longitud = fin - inicio
    ret

.section .note.GNU-stack,"",@progbits
