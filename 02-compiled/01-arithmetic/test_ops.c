#include <assert.h>
#include <stdint.h>
#include <stdio.h>

extern int64_t add_i64(int64_t a, int64_t b);
extern int64_t sub_i64(int64_t a, int64_t b);
extern int64_t mul_i64(int64_t a, int64_t b);
extern int64_t div_i64(int64_t a, int64_t b);

int main(void) {
    assert(add_i64(2, 3) == 5);
    assert(add_i64(-10, 4) == -6);
    assert(add_i64(0, 0) == 0);
    assert(add_i64(1000000000LL, 2000000000LL) == 3000000000LL);

    assert(sub_i64(10, 3) == 7);
    assert(sub_i64(3, 10) == -7);
    assert(sub_i64(-5, -5) == 0);
    assert(sub_i64(100, -25) == 125);

    assert(mul_i64(6, 7) == 42);
    assert(mul_i64(-6, 7) == -42);
    assert(mul_i64(-6, -7) == 42);
    assert(mul_i64(123456, 0) == 0);

    assert(div_i64(20, 4) == 5);
    assert(div_i64(7, 2) == 3);
    assert(div_i64(-7, 2) == -3);
    assert(div_i64(7, -2) == -3);
    assert(div_i64(-7, -2) == 3);

    printf("[OK] 17 casos verificados.\n");
    return 0;
}
