# Nivel 1 (R): las 4 operaciones aritméticas + inspección de bytecode

add_i64 <- function(a, b) a + b
sub_i64 <- function(a, b) a - b
mul_i64 <- function(a, b) a * b
div_i64 <- function(a, b) trunc(a / b)

run_tests <- function() {
  stopifnot(
    add_i64(2, 3) == 5,
    add_i64(-10, 4) == -6,
    add_i64(0, 0) == 0,
    add_i64(1e9, 2e9) == 3e9,
    sub_i64(10, 3) == 7,
    sub_i64(3, 10) == -7,
    sub_i64(-5, -5) == 0,
    sub_i64(100, -25) == 125,
    mul_i64(6, 7) == 42,
    mul_i64(-6, 7) == -42,
    mul_i64(-6, -7) == 42,
    mul_i64(123456, 0) == 0,
    div_i64(20, 4) == 5,
    div_i64(7, 2) == 3,
    div_i64(-7, 2) == -3,
    div_i64(7, -2) == -3,
    div_i64(-7, -2) == 3
  )
  cat("[R] OK: 17 casos verificados.\n")
}

run_tests()

cat("\n=== R bytecode: add_i64 ===\n")
print(compiler::disassemble(compiler::cmpfun(add_i64)))
