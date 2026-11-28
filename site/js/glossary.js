/**
 * Glosario / Diccionario de términos de Dentro del silicio.
 * Fuente única compartida entre la portada (index.html) y el panel 1/3 del emulador.
 */

export const GLOSSARY = [
  // --- Registros ---
  {
    term: "rax",
    category: "Registros",
    origin: "A (8080, 1974) → AX (8086, 16b) → EAX (386, 32b) → RAX (AMD64, 64b)",
    short: "El «acumulador» de 64 bits y la cajita oficial del resultado.",
    detail: "Viene de Register Accumulator eXtended (R = 64 bits, A = Accumulator, X = eXtended). al (8b), ax (16b), eax (32b) y rax (64b) son rebanadas del mismo registro físico. En Linux x86_64 toda función entera devuelve su respuesta aquí.",
  },
  {
    term: "rdi",
    category: "Registros",
    origin: "DI (8086, 16b) → EDI (386, 32b) → RDI (AMD64, 64b)",
    short: "Registro donde entra el 1.er argumento de una función (a).",
    detail: "Viene de Register Destination Index (originalmente apuntaba al destino al copiar cadenas en el 8086). En Linux x86_64 (System V ABI) recibe el primer argumento entero o puntero.",
  },
  {
    term: "rsi",
    category: "Registros",
    origin: "SI (8086, 16b) → ESI (386, 32b) → RSI (AMD64, 64b)",
    short: "Registro donde entra el 2.º argumento de una función (b).",
    detail: "Viene de Register Source Index (origen al copiar bloques de memoria en el 8086). En Linux x86_64 recibe el segundo argumento entero o puntero.",
  },
  {
    term: "rdx",
    category: "Registros",
    origin: "DX (8086, 16b) → EDX (386, 32b) → RDX (AMD64, 64b)",
    short: "3.er argumento y compañero de rax en divisiones (residuo).",
    detail: "Viene de Register Data eXtended. Antes de idiv, cqo copia el signo de rax hacia rdx para formar el dividendo de 128 bits rdx:rax. Tras idiv, rdx guarda el residuo.",
  },
  {
    term: "rip",
    category: "Registros",
    origin: "IP (8086, 16b) → EIP (386, 32b) → RIP (AMD64, 64b)",
    short: "Puntero de instrucción: señala qué byte va a ejecutar la CPU ahora.",
    detail: "Viene de Register Instruction Pointer. Cada vez que la CPU ejecuta una instrucción, suma su longitud en bytes a rip para avanzar a la siguiente.",
  },
  {
    term: "rsp",
    category: "Registros",
    origin: "SP (8086, 16b) → ESP (386, 32b) → RSP (AMD64, 64b)",
    short: "Puntero de pila: marca la cima de la memoria temporal (stack).",
    detail: "Viene de Register Stack Pointer. Cuando llamas a una función (call), se guarda la dirección de regreso en la pila; al terminar (ret), se saca y rsp suma +8 bytes.",
  },
  {
    term: "rbp",
    category: "Registros",
    origin: "BP (8086, 16b) → EBP (386, 32b) → RBP (AMD64, 64b)",
    short: "Puntero base del marco de pila (muy visible en gcc -O0).",
    detail: "Viene de Register Base Pointer. Sin optimización (-O0), el compilador usa rbp como referencia fija para leer variables locales en [rbp-8], [rbp-16]. Con -O2 suele eliminarse.",
  },

  // --- CPU y Arquitectura ---
  {
    term: "ALU",
    category: "CPU",
    short: "Unidad Aritmético-Lógica: la «calculadora» dentro del procesador.",
    detail: "Circuito digital que realiza sumas, restas, multiplicaciones, desplazamientos y operaciones lógicas (AND, OR, XOR) sobre los registros y actualiza RFLAGS.",
  },
  {
    term: "ABI (System V AMD64)",
    category: "CPU",
    short: "El «reglamento» que acuerdan C, el compilador y el ensamblador en Linux.",
    detail: "Define en qué registros entran los argumentos (rdi, rsi, rdx, rcx, r8, r9), dónde vuelve el resultado (rax) y qué registros debe preservar una función.",
  },
  {
    term: "Complemento a dos",
    category: "CPU",
    short: "Cómo representa la CPU los números negativos en binario.",
    detail: "El bit más alto (bit 63) indica el signo: 0 es positivo/cero y 1 es negativo. Así −1 son 64 unos seguidos (0xffffffffffffffff) y sumar −1 + 1 da 0 automáticamente.",
  },
  {
    term: "#DE (Divide Error)",
    category: "CPU",
    short: "Alarma de hardware cuando una división es imposible.",
    detail: "Se dispara al dividir entre 0 o cuando el cociente no cabe en 64 bits con signo (INT64_MIN / −1). En Linux el sistema la convierte en la señal SIGFPE.",
  },

  // --- Banderas (RFLAGS) ---
  {
    term: "RFLAGS",
    category: "Banderas",
    short: "Tablero de «foquitos» (bits) que reportan cómo salió la última operación.",
    detail: "Instrucciones como add y sub encienden o apagan ZF, SF, OF y CF. Después, los saltos condicionales (je, jg, jl) miran estos foquitos para decidir si saltar.",
  },
  {
    term: "ZF (Zero Flag)",
    category: "Banderas",
    short: "Se enciende (1) cuando el resultado fue exactamente cero.",
    detail: "Por ejemplo, en −1 + 1 = 0 o en 5 − 5 = 0. Es la bandera que revisan je (salta si igual) y jne (salta si distinto).",
  },
  {
    term: "SF (Sign Flag)",
    category: "Banderas",
    short: "Copia del bit 63: vale 1 si el resultado con signo es negativo.",
    detail: "En 3 − 10 = −7, el bit 63 queda en 1, así que SF = 1.",
  },
  {
    term: "CF (Carry Flag)",
    category: "Banderas",
    short: "Acarreo sin signo: se enciende si la operación se salió de 64 bits.",
    detail: "En −1 + 1, sin signo estás sumando 0xffffffffffffffff + 1 = 2⁶⁴: se desborda un bit hacia afuera (acarreo del bit 63), por eso CF = 1.",
  },
  {
    term: "OF (Overflow Flag)",
    category: "Banderas",
    short: "Desbordamiento con signo: cuando el resultado cambia de signo por error.",
    detail: "Ocurre, por ejemplo, si sumas dos números positivos enormes y el resultado «da la vuelta» y aparece como negativo.",
  },

  // --- Instrucciones ---
  {
    term: "mov",
    category: "Instrucciones",
    short: "Copia un dato de un registro o memoria a otro (no borra el origen).",
    detail: "En sintaxis Intel: mov destino, origen. Importante: mov nunca modifica las banderas de RFLAGS.",
  },
  {
    term: "add / sub",
    category: "Instrucciones",
    short: "Suman o restan dos registros y actualizan RFLAGS.",
    detail: "En código máquina, add rax, rsi (48 01 f0) y sub rax, rsi (48 29 f0) solo se diferencian por un único byte de opcode: 01 frente a 29.",
  },
  {
    term: "imul",
    category: "Instrucciones",
    short: "Multiplicación entera con signo.",
    detail: "imul rax, rsi multiplica ambos valores y deja los 64 bits bajos en rax. Usa opcode de 2 bytes (0f af). Tras imul, ZF y SF quedan indefinidas.",
  },
  {
    term: "cqo",
    category: "Instrucciones",
    short: "Extiende el signo de rax (64 bits) hacia rdx:rax (128 bits).",
    detail: "Si rax es positivo pone rdx = 0; si rax es negativo pone rdx = −1 (todo unos). Es obligatorio antes de idiv para que los negativos se dividan bien.",
  },
  {
    term: "idiv",
    category: "Instrucciones",
    short: "División entera con signo: devuelve cociente en rax y residuo en rdx.",
    detail: "Divide el par de 128 bits rdx:rax entre el divisor (ej. rsi), truncando hacia cero (−7 / 2 = −3, residuo −1). Deja las banderas aritméticas indefinidas (?).",
  },
  {
    term: "lea",
    category: "Instrucciones",
    short: "«Load Effective Address»: calcula una suma/dirección sin tocar memoria ni flags.",
    detail: "GCC -O2 usa lea rax, [rdi+rsi] para sumar a + b en una sola instrucción sin alterar RFLAGS.",
  },
  {
    term: "ret",
    category: "Instrucciones",
    short: "Termina la función y devuelve el control a quien la llamó (byte 0xc3).",
    detail: "Saca la dirección de retorno desde la cima de la pila (rsp) y la coloca en rip.",
  },

  // --- Código máquina y Binario ---
  {
    term: ".text",
    category: "Código máquina",
    short: "La sección del binario donde viven los bytes ejecutables del programa.",
    detail: "En un archivo ELF de Linux, .text guarda las instrucciones ya traducidas a código máquina (solo lectura y ejecutable).",
  },
  {
    term: "Opcode",
    category: "Código máquina",
    short: "El número (en hex/binario) que le dice a la CPU qué operación hacer.",
    detail: "Ejemplos reales de este proyecto: 89 = mov, 01 = add, 29 = sub, 0f af = imul, 99 = cqo, f7 /7 = idiv, 8d = lea, c3 = ret.",
  },
  {
    term: "REX.W (0x48)",
    category: "Código máquina",
    short: "Prefijo de 1 byte que activa el modo de 64 bits en x86_64.",
    detail: "Sin el prefijo 0x48 (01001000 en binario), muchas instrucciones operarían en 32 bits (eax, edi, esi) en vez de 64 bits (rax, rdi, rsi).",
  },
  {
    term: "ModR/M",
    category: "Código máquina",
    short: "Byte que codifica qué registros participan en la instrucción.",
    detail: "Se divide en 3 campos de bits [mod:2 | reg:3 | rm:3]. Por ejemplo, 0xf0 = 11 110 000 significa: modo registro (11), rsi (6) y rax (0).",
  },
  {
    term: "SIB",
    category: "Código máquina",
    short: "Byte «Scale-Index-Base» para direcciones complejas como [rdi+rsi].",
    detail: "Aparece en lea rax, [rdi+rsi] (48 8d 04 37): el byte 0x37 codifica escala=1, índice=rsi y base=rdi.",
  },
];

export const GLOSSARY_CATEGORIES = ["Todos", "Registros", "CPU", "Banderas", "Instrucciones", "Código máquina"];
