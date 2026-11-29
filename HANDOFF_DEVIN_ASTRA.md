# Handoff para Sesión Devin (GPT-6.2 Astra) — `learning-assembler` («Dentro del silicio»)

## 1. Estado actual del repositorio

Repositorio privado: `alrobles/learning-assembler` (local: `/home/a474r867/GitHub/learning-assembler`, rama `main`).
Servidor local de desarrollo activo en `http://127.0.0.1:8088/` (`python3 -m http.server 8088 --bind 127.0.0.1 --directory site`).

### Filosofía del proyecto
- **Marca:** *Dentro del silicio* (alrobles Factory) — divulgación científica y aprendizaje de arquitectura de computadoras, ensamblador x86_64 e ingeniería inversa.
- **Cero dependencias externas:** 100% HTML/CSS/JS puro, offline, con tema *Silicon Die* (oscuro) + *Blueprint* (claro).

### Mapa de páginas y módulos verificados

| Ruta | Qué hace | Tests |
| --- | --- | --- |
| `site/index.html` | Portada + Escalera de 6 niveles (IA → Python/R → C → GCC `-O0`/`-O2` → x86_64 → Bytes) + Glosario de 28 términos con etimología `8→16→32→64b` | HTTP 200 |
| `site/mecanica.html` | **Ábaco de Gravedad** original (3b `Q1–Q3`, 4b `M1–M4` con agujeros `IF`, 7b `A1–A7`, Árbol Repartidor `D0/DL/DR` con 4 ductos físicos, `NOR(Q)/ZF`, `CF`, cámara lenta de 1 trinquete, `CONTAR/SUMAR/RESTAR/MULTIPLICAR/DIVIDIR`) | HTTP 200 |
| `site/proto.html` | **Protocomputadora Gravedad-8 (base 3/4/7b):** vista compacta `46% | 8% | 46%` con el `AbacusWidget` completo a la izquierda, puente luminoso con paridad en vivo `Q/M/A/ZF/CF = ✓`, RAM de 16 bytes, compilador en vivo `Tu cuenta` y pestañas `Ensamblador | Bytes | Mini-C | Python` | `site/js/test_proto.mjs` (18/18 OK) |
| `site/proto-pro.html` | **Gravedad-8 Pro (4b `Q`, 8b `M`, 8b `A`):** corre **Fibonacci (144)**, **Raíz cuadrada entera `⌊√49⌋=7`**, **Potencias `2⁷=128`**, **Gauss `1..15=120`**, **Cuadrado `15²=225`** y **Euclides `MCD(15,6)=3`**, más editor ensamblador de 2 pasadas con etiquetas (`LOOP:`) | `site/js/test_proto.mjs` (18/18 OK) |
| `site/alu.html` | Cómo suma/resta `add`/`sub` desde compuertas `XOR`/`AND` de 1 bit hasta cuaderno binario de 8 bits | HTTP 200 |
| `site/emulator.html` | **La Máquina por Dentro (x86_64 real):** traductor decimal→hex, mapa SVG animado (RAM `.text`, Unidad de Control, Registros, ALU, `RFLAGS`), guía paso a paso 1/3 + glosario | `site/js/test_emu.mjs` (23/23 OK) |
| `site/calculator.html` | Visualizador de la calculadora real en **493 bytes** de puro ensamblador Linux (`04-assembler/02-calculator/calc.s`, sin C ni `libc`, `syscall` directo) | `make -C 04-assembler/02-calculator test` (11/11 OK) |
| `site/challenges.html` | Arena separada de retos de ingeniería inversa (3 misiones: `01 vs 29`, `add vs lea`, caja negra 5 funciones) | HTTP 200 |

### Comandos de verificación rápida

```bash
node site/js/test_proto.mjs
node site/js/test_emu.mjs
make -C 04-assembler/02-calculator test && make -C 04-assembler/02-calculator clean
```

---

## 2. Siguiente paso a diseñar con Devin (GPT-6.2 Astra)

**Avance del laboratorio:** la Pro incorpora las pestañas *Empieza aquí*, *Programa*
y *Sigue la pista*, con la memoria de programa siempre visible. Arranca con
«¿Qué cero ve JZ?». La [guía de aula y decisiones](LABORATORIO_DUAL.md)
separa lo que ya se puede probar de las propuestas de RAM de datos y audio.

**Para Antigravity:** [experimento de Gauss-Jordan y siguiente entrega](GAUSS_JORDAN_GRAVEDAD8.md).
Reproducir primero el programa de ocho bytes y su contraejemplo; la pestaña
«Operaciones de fila» y la eliminación sobre GF(2) son propuestas, no funciones existentes.

Ahora que **Gravedad-8 Pro** ya tiene **4b `Q` (0–15), 8b `M` (0–255), 8b `A` (0–255)** y un ensamblador real de 2 pasadas, el objetivo de la siguiente sesión es diseñar el **salto evolutivo** sin perder el valor didáctico para niños y adultos:

1. **¿Memoria direccionable (RAM de datos) o arquitectura Harvard?**
   - Añadir 8–16 celdas de RAM de datos (`LOAD A, [M]` / `STORE [M], A`) para pasar a algoritmos con arreglos (ordenamiento burbuja visual, suma de un vector, o autómata celular 1D Rule 110).
2. **Audio musical / Ritmos Euclidianos:**
   - Aprovechar Web Audio API para que cada impacto en agujero (silencio) vs puente (pulso) convierta `Euclides` y `Fibonacci` en patrones sonoros audibles.
3. **Puente narrativo unificado (Ruta guiada de divulgación):**
   - Conectar en una sola historia interactiva: `Ábaco de Gravedad` → `Gravedad-8` → `Gravedad-8 Pro` → `Compuertas ALU` → `La Máquina x86_64` → `Calculadora 493 B` → `Retos RE`.
4. **Publicación / GitHub Pages:**
   - Revisar si conviene publicar `site/` en GitHub Pages (o repo público espejo para divulgación científica) con pruebas E2E automatizadas.
