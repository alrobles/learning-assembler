#!/usr/bin/env bash
set -euo pipefail

# Nivel 5: Ensambla los 4 programas y muestra su código máquina real
# (desensamblado Intel + bytes en hexadecimal + bits en binario).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ASM_DIR="$SCRIPT_DIR/../../04-assembler/01-arithmetic"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

for src in 01_add 02_sub 03_mul 04_div; do
    obj="$TMP_DIR/${src}.o"
    bin="$TMP_DIR/${src}.bin"
    as -o "$obj" "$ASM_DIR/${src}.s"
    objcopy -O binary -j .text "$obj" "$bin"

    echo "================================================================"
    echo "Programa: ${src}.s"
    echo "================================================================"
    objdump -d -M intel "$obj" | sed -n '/<.*>:/,$p'
    python3 - "$bin" <<'PY'
import sys
data = open(sys.argv[1], "rb").read()
hex_str = " ".join(f"{b:02x}" for b in data)
bin_str = " ".join(f"{b:08b}" for b in data)
print(f"Tamaño .text : {len(data)} bytes")
print(f"Hexadecimal  : {hex_str}")
print(f"Binario      : {bin_str}")
PY
    echo
done
