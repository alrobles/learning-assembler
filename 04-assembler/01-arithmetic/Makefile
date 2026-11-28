CC = gcc
AS = as
CFLAGS = -Wall -Wextra -Werror -O2

ASM_SRCS = 01_add.s 02_sub.s 03_mul.s 04_div.s
ASM_OBJS = $(ASM_SRCS:.s=.o)
TEST_SRC = ../../02-compiled/01-arithmetic/test_ops.c

.PHONY: all test clean

all: test_asm

%.o: %.s
	$(AS) -o $@ $<

test_asm: $(ASM_OBJS) $(TEST_SRC)
	$(CC) $(CFLAGS) -o $@ $(TEST_SRC) $(ASM_OBJS)

test: test_asm
	./test_asm

clean:
	rm -f $(ASM_OBJS) test_asm
