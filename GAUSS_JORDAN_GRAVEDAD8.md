# ¿Qué necesitaría Gravedad-8 Pro para hacer Gauss-Jordan?

**Relevo para Antigravity · alrobles Factory.** El experimento de ocho bytes se
puede ejecutar hoy en [la Dual Pro](site/proto-pro.html), pestaña **Programa**.
No se ha implementado un solucionador de matrices. El preset «Gauss 1..15»
suma una serie aritmética; no hace eliminación de Gauss-Jordan.

**Pregunta de investigación:** ¿puede el estudiante descubrir qué información
necesita una computadora para reducir una matriz, comparando dos sistemas que
la máquina actual recibe como si fueran el mismo?

## 1. Un sistema, dos restas, ocho bytes

En el pizarrón, empezar con `x + y = 3` y `x + 2y = 5`. Usar la **nueva**
segunda fila en la segunda operación:

| Momento | Fila 1 | Fila 2 | Qué se obtiene |
|---|---|---|---|
| Inicio | `[1  1 │ 3]` | `[1  2 │ 5]` | Todavía no conocemos x ni y. |
| `F2 ← F2 − F1` | `[1  1 │ 3]` | `[0  1 │ 2]` | `y = 2`; F1 no cambió. |
| `F1 ← F1 − F2` | `[1  0 │ 1]` | `[0  1 │ 2]` | `x = 1`; F2 no cambió. |

Los coeficientes están en el pizarrón, **no** en la memoria de la Pro. Como ya
elegimos las operaciones de fila, basta con ejecutar sus efectos sobre la
columna derecha:

```asm
LOAD M, 5
CLR A
ADD         ; A = 5, término independiente de F2
LOAD M, 3   ; M = 3, término independiente de F1
SUB         ; A = 5 - 3 = 2 (y)
SWAP A, M   ; A = 3 y M = 2; se conserva y
SUB         ; A = 3 - 2 = 1 (x)
HALT
```

**Comprobación:** al ensamblar se deben ver `15 20 30 13 40 71 40 F0` en
hexadecimal. Antes de cada `SUB`, pedir una predicción; después, abrir **Sigue
la pista** y contrastar los registros. Al parar, `A = 1` y `M = 2`. Sustituir
estos valores en *ambas* ecuaciones; el distintivo de paridad solo confirma
que CPU y ábaco concuerdan, no que el programa resuelva el sistema.

## 2. ¿Resolvimos un caso, una familia o cualquier matriz?

- **Transferencia:** mantener los coeficientes y cambiar la columna derecha a
  `4, 7` (cargar primero 7 y después 4). Predecir `A = 1`, `M = 3`. Para
  términos independientes `b, c`, el programa calcula `y = c − b` y
  `x = b − y`. Con inmediatos de 0 a 15 y `b ≤ c ≤ 2b`, ambas restas son
  exactas sin préstamo. Fuera de ese dominio, un byte sin signo no debe
  interpretarse sin más como un entero con signo.
- **Contraejemplo:** volver a `3, 5` y cambiar *solo en el pizarrón* las
  ecuaciones a `2x + 3y = 3` y `x + y = 5`. ¿Qué byte podría informar a la
  máquina de ese cambio? Ninguno. Seguirá entregando `(1, 2)`; basta comprobar
  `2·1 + 3·2 = 8 ≠ 3` para refutarlo, sin tener que resolver el nuevo sistema.
- **Evidencia de aprendizaje:** entregar dos trazas: una que cambie al editar
  los términos independientes y otra que permanezca idéntica al editar solo
  el pizarrón. Pedir al alumno que señale dónde están los coeficientes y quién
  eligió el pivote. Acertar el par `(1, 2)` no basta.

## 3. Siguiente paso para Antigravity

1. **Primera entrega propuesta: «Operaciones de fila», sin ampliar la ISA.**
   Vincular el ejemplo con la matriz aumentada. Al detenerse en cada `SUB`,
   preguntar qué fila cambia y cuál permanece intacta. Rotular por separado
   «pizarrón» y «registros reales»; no animar una supuesta lectura de
   coeficientes. Aceptación: se pueden repetir transferencia y contraejemplo,
   ver la RAM y consultar la traza sin reiniciar el paso.
2. **Experimento posterior: dos interruptores sobre GF(2).** Un sensor entrega
   `x XOR y = 1` y otro `y = 1`. Representar cada fila con tres bits
   `[x, y | resultado]`: `111 XOR 011 = 100`, luego `x = 0`. En este campo
   sumar y restar son la misma operación y todo pivote no nulo es 1. Para
   pasar de esta demostración a un programa que *lea* distintas filas,
   investigar RAM de datos, XOR, selección de pivote e intercambio de filas.
   Ninguno de esos accesos a filas está implícito en los ocho bytes anteriores.
3. **Gauss-Jordan general: definir el contrato antes del hardware.** Decidir
   cómo representar negativos y fracciones, qué hacer si el pivote es cero y
   cómo distinguir solución única, ninguna e infinitas. Probar al menos una
   matriz que requiera intercambio y dos con una fila reducida `0 0 │ r`:
   `r ≠ 0` contradice el sistema; `r = 0` no añade una restricción. No asumir
   que el algoritmo cabe en 16 bytes por el mero hecho de añadir RAM de datos.

La [guía del Laboratorio Dual](LABORATORIO_DUAL.md) explica el antecedente:
predecir un cambio, tocar una sola variable y contrastar la explicación con
una traza. Aquí se aplica el mismo método a la representación de las ecuaciones.
