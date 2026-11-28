AS = as
LD = ld

.PHONY: all test inspect clean

all: calc

calc.o: calc.s
	$(AS) -o $@ $<

calc: calc.o
	$(LD) -o $@ $<

test: calc
	@set -e; \
	check() { \
		got=$$(printf '%s\n' "$$1" | ./calc || true); \
		if [ "$$got" != "$$2" ]; then \
			echo "FAIL: '$$1' -> '$$got' (expected '$$2')"; exit 1; \
		fi; \
	}; \
	check "2 + 3" "5"; \
	check "-10 + 4" "-6"; \
	check "10 - 3" "7"; \
	check "3 - 10" "-7"; \
	check "12 * 7" "84"; \
	check "-6 * 7" "-42"; \
	check "-7 / 2" "-3"; \
	check "1000000000 + 2000000000" "3000000000"; \
	check "0 * 999" "0"; \
	check "7 / 0" "ERR: div0"; \
	check "-9223372036854775808 / -1" "ERR: div0"; \
	echo "[calc asm puro] OK: 11 casos verificados (sin C, sin libc)."

inspect: calc
	@size calc
	@objcopy -O binary -j .text calc calc_text.bin
	@wc -c calc_text.bin
	@rm -f calc_text.bin
	@objdump -d -M intel calc | head -n 45

clean:
	rm -f calc.o calc calc_text.bin
