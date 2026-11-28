	.file	"ops.c"
	.intel_syntax noprefix
	.text
	.p2align 4
	.globl	add_i64
	.type	add_i64, @function
add_i64:
	endbr64
	lea	rax, [rdi+rsi]
	ret
	.size	add_i64, .-add_i64
	.p2align 4
	.globl	sub_i64
	.type	sub_i64, @function
sub_i64:
	endbr64
	mov	rax, rdi
	sub	rax, rsi
	ret
	.size	sub_i64, .-sub_i64
	.p2align 4
	.globl	mul_i64
	.type	mul_i64, @function
mul_i64:
	endbr64
	mov	rax, rdi
	imul	rax, rsi
	ret
	.size	mul_i64, .-mul_i64
	.p2align 4
	.globl	div_i64
	.type	div_i64, @function
div_i64:
	endbr64
	mov	rax, rdi
	cqo
	idiv	rsi
	ret
	.size	div_i64, .-div_i64
	.ident	"GCC: (Ubuntu 13.3.0-6ubuntu2~24.04.1) 13.3.0"
	.section	.note.GNU-stack,"",@progbits
	.section	.note.gnu.property,"a"
	.align 8
	.long	1f - 0f
	.long	4f - 1f
	.long	5
0:
	.string	"GNU"
1:
	.align 8
	.long	0xc0000002
	.long	3f - 2f
2:
	.long	0x3
3:
	.align 8
4:
