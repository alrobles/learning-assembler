# Laboratorio Dual: ¿qué cero hace saltar al chip?

**Decisión propuesta:** mantener la ISA. Corregir primero lo que el Dual dice que ejecuta; después, pedir al alumno dos predicciones que puedan refutar su explicación. Con `A=0, Q=1`, acertar «no salta» no basta: también acierta quien cree que `JZ` nunca salta. El control cuesta cambiar un solo byte.

## Qué se puede verificar

Las referencias de la tabla y el diagnóstico P0 corresponden a `dca1ab9`; el experimento P1 usa el preset `sensor` de la implementación posterior. En la revisión inicial, `node site/js/test_proto.mjs` y `node site/js/test_emu.mjs` informaron 18 y 23 pruebas, respectivamente. No son pruebas de interfaz ni resultados de alumnos.

| Observación en esa revisión | Consecuencia para el laboratorio |
|---|---|
| `0F` se decodifica como `LOAD Q, 7` (`site/js/proto_emu.js:28–35`), pero Pro carga **15** tanto en la CPU como en el ábaco (`site/js/proto_emu.js:204–219`; `site/js/abacus_widget.js:375–387`). Lo comprobé en el motor con ese byte. | El puente puede decir «7», la paridad marcar ✓ y ambos registros valer 15. La insignia compara registros y banderas, **no** el texto, el operando ni el PC (`site/js/proto_emu.js:337–351`). No es un fallo aritmético. |
| El editor acepta inmediatos de 0 a 15 para Q y M; la ayuda Pro anuncia Q hasta 7 y omite `INC M` (`site/js/proto_emu.js:395–403`; `site/proto-pro.html:270–275`). | Distinguir ancho del registro de ancho del inmediato: M puede **guardar** 255 pero `LOAD M,255` no cabe en un byte de esta ISA. |
| La prueba independiente de trinquetes es de 3/4/7 bits; en Pro se comprueba HALT y el resultado de los seis presets (`site/js/test_proto.mjs:7–15,62–74,114–132`). La tira de A omite ceros, repeticiones y valores antiguos (`site/proto-pro.html:362–369,377–388`). | Un resultado correcto no demuestra paridad por paso. No usar la tira como historial de saltos; el evento ya contiene PC anterior y estado posterior (`site/js/proto_emu.js:313–320`). |
| Euclides resta dos veces al final, sin un segundo bucle de residuos (`site/js/proto_emu.js:457–463`). Cambiar únicamente la carga inicial de 15 a 10 deja **4** en A; el MCD de 10 y 6 es **2**. | Rotular «ejemplo resuelto para (15,6)», no «calculadora de MCD». Pedir al alumno localizar dónde la ejecución deja de ser un algoritmo general. |

## P0 · Mismo byte, mismo relato

Antes de enseñar el salto, probar `07`, `08` y `0F`: en base deben cargar 7, 0 y 7; en Pro, 7, 8 y 15. Verificar en cada perfil **valor previsto → `peek()` → texto de la celda → evento de `step()` → Q del ábaco**. La tabla de memoria decodifica por separado del motor (`site/proto-pro.html:343–359`): arreglar solo uno deja una explicación contradictoria. Revisar también los textos de `MOV`, `SWAP` y `JC` que citan anchos de la base. Conservar las pruebas de los seis presets.

## P1 · Experimento de predicción sin nuevas instrucciones

El preset **¿Qué cero ve JZ?** deja visible la condición de control: `CLR A` pone A a cero en todos los ensayos, sin cambiar Q.

```asm
LOAD Q, 1
CLR A
JZ FIN
INC A
FIN: HALT
```

1. **Empieza aquí.** Con el preset recién cargado, pulsa **Paso →** dos veces. El PC marca 2: la próxima instrucción es `94` (`JZ FIN`). Mira Q y el sensor NOR; anota si el PC irá a 3 o a 4 y cuánto valdrá A al parar. Elige **Saltará** o **Seguirá en orden**: el botón ejecuta el salto condicional. Completa el recorrido hasta `HALT`.
2. **Sigue la pista.** Copia la fila del byte `94`, en particular `PC → PC`, A y ZF. Los registros de esa fila son posteriores a `JZ`: el salto consulta el sensor pero no modifica A. Guarda la fila antes de cargar el siguiente ensayo.
3. **Programa.** Cambia solo `LOAD Q, 1` por `LOAD Q, 0`, pulsa **Ensamblar y cargar →** y repite los dos pasos, la predicción y la lectura de la fila. Repite con `LOAD Q, 8`, manteniendo `CLR A`. Compara las tres filas con tus predicciones.

Trazas verificadas ensamblando `PRO_PRESETS.sensor.asm` y sus variantes con `assembleGravedad8` y ejecutando `ProtoCPU` en perfil Pro (4/8/8):

| Caso | Bytes hex | Q, A antes de `JZ` | ZF | Próximo PC | A al parar |
|---|---|---|---:|---:|---:|
| Inicial | `01 20 94 60 F0` | 1, 0 | 0 | 3 | 1 |
| Control: solo cambia Q | `00 20 94 60 F0` | 0, 0 | 1 | 4 | 0 |
| Transferencia Pro: solo el bit alto de Q está activo | `08 20 94 60 F0` | 8, 0 | 0 | 3 | 1 |

**Evidencia de aprendizaje:** pedir que explique por qué, sin cambiar A, cambió el destino. En una ronda nueva, sustituir `JZ` por `JNZ` con Q=8 (`08 20 84 60 F0`): debe justificar **PC=2 → 4, A final=0**, no repetir la respuesta anterior. El caso `08` prueba simultáneamente el modelo mental y la corrección Pro; en la base ese mismo byte carga cero.

## P1 · De la canica a un byte x86

| Estación | Acción y evidencia que se lleva el alumno |
|---|---|
| Mecánica → base | Con Q=1, dejar A en cero; descontar una canica de Q. Señalar el sensor que cambió sin tocar A. Seguir `03 12 20 30 50 83 F0` en la base: dibujar las tres llegadas a `ADD` con A=0,2,4 y explicar por qué no hay cuarta (`PROTO_CPU_DESIGN.md`, ejemplo `3 × 2`). |
| Base → Pro → ALU | Predecir `127+1` en los dos anchos: base A=0/CF=1; Pro A=128/CF=0. En `site/alu.html` seguir el acarreo que entra en el octavo bit: no confundirlo con uno que **sale** del octavo bit. Entregar ambos dibujos con el bit descartado marcado, si lo hay. |
| ALU → máquina x86-64 | En el miniemulador comparar `add` y `lea` con −1 y 1. Ambos devuelven `RAX=0`; `add` fija ZF y CF, `lea` conserva las banderas previas, que aquí empiezan a cero (`site/js/test_emu.mjs:26–36`). Preguntar «¿qué escribió ZF esta vez?». No hay un registro Q del que x86 lea NOR. |
| Del resultado a los bytes | Sin el nombre de la función, distinguir suma de resta con 4 y 1: esperar 5 o 3 y señalar `01` o `29` dentro de la instrucción de tres bytes. Contrastar con `30`, que es una instrucción **entera** de Gravedad-8 (`05-machine-and-re/01-arithmetic/MACHINE_CODE.md:11–27`). No presentar la ISA de canicas como subconjunto binario de x86. |

## P2 · RAM de datos: primero un experimento de ida y vuelta

El handoff propone arreglos; la «RAM» actual son 16 bytes de **programa**, rellenos con `F0`, y el PC vuelve a 0 tras F (`site/js/proto_emu.js:180–185,204–210`). Recomiendo un prototipo **Harvard**: conservar ese programa y añadir 16 celdas de datos de 8 bits inicializadas a cero. Primer diseño: solo `STORE [d],A` y `LOAD A,[d]`, con dirección directa de cuatro bits; no usar M como índice todavía. Así se distingue el número de una celda de su contenido sin decidir qué hacer con `M=255`. Ambas operaciones conservan Q, M y CF; ZF sigue siendo NOR(Q).

Prueba de aceptación futura: `INC A; STORE [0],A; CLR A; LOAD A,[0]; HALT`. Tras guardar, programa[0] sigue siendo `60`, datos[0] vale `01`; tras cargar, A vuelve a 1. El alumno rotula las dos celdas «0» y predice qué ocurriría si cargara de [1]. Exigir la misma traza en ambas vistas y rechazar [16] en el editor. Esto **no** basta para recorrer un vector con un índice variable: posponer direccionamiento indirecto, ordenamiento y Rule 110 hasta demostrar la necesidad con un recorrido manual. No alterar los bytes de presets existentes ni prometer programas de más de 16 instrucciones.

## P3 · Audio que pueda leerse en silencio

Ya hay oscilador y tonos de impacto; el agujero de la base incluso suena. Pro recorre los bits activos de M sin animar un agujero por cada cero (`site/js/abacus_widget.js:46–59,300–307,430–444`). **No** convertir la duración de la animación en reloj del procesador ni llamar «ritmo euclidiano» al sonido del preset MCD.

Experimento futuro: con `M=5`, leer los ocho bits Pro desde el menos significativo. Antes de `ADD`, marcar ocho casillas: `● · ● · · · · ·`. Reproducir un pulso o un silencio por casilla a tiempo fijo; repetir con `M=6` y pedir que identifique qué pulso se desplazó. Audio opcional, apagado de inicio y activado por gesto, con pausa y equivalente visual. Criterio: la misma secuencia de ocho casillas y el mismo estado final con sonido, en silencio o sin Web Audio. Solo después comparar patrones musicales generados expresamente con los eventos aritméticos.
