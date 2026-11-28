/**
 * Narrador didáctico paso a paso para Dentro del silicio.
 * Traduce cada ciclo Fetch -> Decode -> Execute a español claro
 * para cualquier persona curiosa (niño o adulto), usando los valores reales del paso.
 */

import { toI64, fmtHex8 } from "./x86_emu.js";

export function explainState(cpu, blindRE = false) {
  const a0 = toI64(cpu.regs.rdi);
  const b0 = toI64(cpu.regs.rsi);

  if (cpu.stepCount === 0 && !cpu.fault) {
    return {
      badge: "Inicio · Paso 0",
      title: "La CPU está lista para arrancar",
      story:
        `Imagina que los registros son cajitas ultrarrápidas dentro del chip. ` +
        `Ya guardamos el primer número (${a0}) en la cajita rdi y el segundo (${b0}) en rsi. ` +
        `Pulsa el botón amarillo «Paso →» para ver cómo la CPU lee y ejecuta la primera instrucción.`,
      fetch: `rip apunta al byte +0 de .text. Todavía no se ejecuta ninguna instrucción.`,
      decode: `En Linux x86_64, los dos primeros argumentos de una función siempre llegan en rdi y rsi.`,
      execute: `Nada ha cambiado todavía. Al final del programa, la respuesta quedará en la cajita rax.`,
    };
  }

  const ins = cpu.lastInstruction;
  const prev = cpu.history.length ? cpu.history[cpu.history.length - 1] : null;
  const prevRax = prev ? toI64(prev.regs.rax) : 0n;
  const prevRdx = prev ? toI64(prev.regs.rdx) : 0n;
  const curRax = toI64(cpu.regs.rax);
  const curRdx = toI64(cpu.regs.rdx);
  const bytesHex = ins ? ins.raw.map(fmtHex8).join(" ") : "";

  if (cpu.fault) {
    return {
      badge: `Excepción · Paso ${cpu.stepCount}`,
      title: "¡La CPU detuvo el programa (#DE)!",
      story:
        `Al intentar ejecutar la división con rdi=${a0} y rsi=${b0}, el hardware detectó una operación imposible ` +
        `(${b0 === 0n ? "no existe división entre cero" : "el cociente no cabe en 64 bits con signo"}). ` +
        `En vez de inventar un número falso, la CPU lanza una alarma de hardware llamada #DE (Divide Error).`,
      fetch: `Leyó los bytes ${bytesHex} en la posición +${ins.offset}.`,
      decode: blindRE ? "Instrucción oculta (Modo RE ciego)." : `Orden: ${ins.mnemonic}.`,
      execute: `Se abortó antes de escribir rax o rdx. En Linux el sistema operativo envía la señal SIGFPE.`,
    };
  }

  if (blindRE) {
    const delta = [];
    if (curRax !== prevRax) delta.push(`rax cambió de ${prevRax} a ${curRax}`);
    if (curRdx !== prevRdx) delta.push(`rdx cambió de ${prevRdx} a ${curRdx}`);
    return {
      badge: `Modo RE · Paso ${cpu.stepCount}`,
      title: "Pista de detective (sin spoiler)",
      story:
        `La CPU acaba de ejecutar ${ins.length} byte(s) (${bytesHex}) desde la posición +${ins.offset}. ` +
        (delta.length
          ? `Observa el rastro: ${delta.join(" y ")}.`
          : `Ni rax ni rdx cambiaron su número en este paso; revisa rip, rsp y RFLAGS.`),
      fetch: `Bytes leídos: ${bytesHex} (offset +${ins.offset}).`,
      decode: `Nombre oculto. Fíjate en el byte de opcode y compáralo con las opciones de arriba.`,
      execute: delta.length ? delta.join(" · ") : `El puntero rip avanzó a +${cpu.regs.rip}.`,
    };
  }

  const fetch = `Leyó ${ins.length} byte(s) en +${ins.offset}: ${bytesHex}.`;

  switch (ins.kind) {
    case "mov":
      return {
        badge: `Paso ${cpu.stepCount} · Copiar`,
        title: `Copiar ${ins.src} dentro de ${ins.dst}`,
        story:
          `La CPU copió el número ${curRax} desde la cajita ${ins.src} hacia ${ins.dst} (el acumulador). ` +
          `Nota que ${ins.src} no se borra: sigue guardando ${a0}. Como solo fue una copia, ninguna bandera de RFLAGS cambió.`,
        fetch,
        decode: `mov ${ins.dst}, ${ins.src} significa «copia lo que hay a la derecha dentro de la izquierda».`,
        execute: `${ins.dst}: ${prevRax} → ${curRax}. rip avanzó a +${cpu.regs.rip}.`,
      };

    case "add": {
      const flagNotes = [];
      if (cpu.flags.ZF === 1) flagNotes.push("ZF=1 porque el resultado fue exactamente 0");
      if (cpu.flags.CF === 1) flagNotes.push("CF=1 porque en binario hubo un acarreo que se salió del bit 63 (como 99 + 1)");
      if (cpu.flags.SF === 1) flagNotes.push("SF=1 porque el resultado es negativo");
      if (cpu.flags.OF === 1) flagNotes.push("OF=1 porque hubo desbordamiento con signo");
      return {
        badge: `Paso ${cpu.stepCount} · Sumar`,
        title: `Sumar ${prevRax} + ${b0} = ${curRax}`,
        story:
          `La ALU sumó lo que había en rax (${prevRax}) más rsi (${b0}) y guardó ${curRax} de vuelta en rax. ` +
          (flagNotes.length
            ? `Además levantó banderas: ${flagNotes.join("; ")}.`
            : `El resultado encajó limpio sin activar ninguna bandera especial.`),
        fetch,
        decode: `add rax, rsi suma ambos registros de 64 bits y actualiza las banderas aritméticas.`,
        execute: `rax: ${prevRax} → ${curRax}. Banderas: ZF=${cpu.flags.ZF}, SF=${cpu.flags.SF}, OF=${cpu.flags.OF}, CF=${cpu.flags.CF}.`,
      };
    }

    case "sub": {
      const flagNotes = [];
      if (cpu.flags.ZF === 1) flagNotes.push("ZF=1 porque ambos números eran iguales (resultado 0)");
      if (cpu.flags.SF === 1) flagNotes.push("SF=1 porque el resultado quedó negativo");
      if (cpu.flags.CF === 1) flagNotes.push("CF=1 porque sin signo hubo préstamo (borrow)");
      return {
        badge: `Paso ${cpu.stepCount} · Restar`,
        title: `Restar ${prevRax} − ${b0} = ${curRax}`,
        story:
          `La ALU restó rsi (${b0}) a rax (${prevRax}), dejando ${curRax} en rax. ` +
          `Curiosidad: el código máquina de esta resta (29) solo cambia un byte respecto a la suma (01). ` +
          (flagNotes.length ? `Banderas activas: ${flagNotes.join("; ")}.` : ""),
        fetch,
        decode: `sub rax, rsi calcula rax = rax − rsi y actualiza RFLAGS.`,
        execute: `rax: ${prevRax} → ${curRax}. Banderas: ZF=${cpu.flags.ZF}, SF=${cpu.flags.SF}, OF=${cpu.flags.OF}, CF=${cpu.flags.CF}.`,
      };
    }

    case "imul":
      return {
        badge: `Paso ${cpu.stepCount} · Multiplicar`,
        title: `Multiplicar ${prevRax} × ${b0} = ${curRax}`,
        story:
          `La CPU multiplicó ${prevRax} por ${b0} respetando los signos (+ / −) y guardó el resultado (${curRax}) en rax. ` +
          `Como multiplicar es una instrucción más compleja, su opcode ocupa 2 bytes (0f af).`,
        fetch,
        decode: `imul rax, rsi multiplica dos enteros con signo de 64 bits.`,
        execute: `rax: ${prevRax} → ${curRax}. OF/CF = ${cpu.flags.OF} (${cpu.flags.OF ? "no cupo en 64 bits" : "cupo limpio en 64 bits"}).`,
      };

    case "cqo":
      return {
        badge: `Paso ${cpu.stepCount} · Preparar división`,
        title: `Extender el signo de rax (${curRax}) hacia rdx`,
        story:
          `¡Paso clave antes de dividir! La instrucción idiv siempre divide un número gigante de 128 bits hecho pegando dos cajitas: rdx:rax. ` +
          (curRax < 0n
            ? `Como rax (${curRax}) es negativo, cqo llenó toda la cajita rdx con puros 1s (−1 = 0xffff…ffff) para que el número de 128 bits siga valiendo exactamente ${curRax}.`
            : `Como rax (${curRax}) es positivo o cero, cqo puso 0 en rdx para que el número de 128 bits valga exactamente ${curRax}.`),
        fetch,
        decode: `cqo (Convert Quadword to Octaword) copia el bit 63 de rax en los 64 bits de rdx.`,
        execute: `rdx: ${prevRdx} → ${curRdx}. rax permanece en ${curRax}.`,
      };

    case "idiv":
      return {
        badge: `Paso ${cpu.stepCount} · Dividir`,
        title: `Dividir ${prevRax} ÷ ${b0} → cociente ${curRax}, residuo ${curRdx}`,
        story:
          `La CPU dividió el número de 128 bits rdx:rax (${prevRax}) entre rsi (${b0}), truncando hacia cero. ` +
          `Entregó dos respuestas a la vez: el cociente (${curRax}) en rax y el residuo (${curRdx}) en rdx. ` +
          `Las banderas pasan a «?» porque la arquitectura x86_64 las deja indefinidas tras dividir.`,
        fetch,
        decode: `idiv rsi divide rdx:rax entre rsi (con signo).`,
        execute: `rax (cociente) = ${curRax} · rdx (residuo) = ${curRdx}. RFLAGS = indefinidas (?).`,
      };

    case "lea":
      return {
        badge: `Paso ${cpu.stepCount} · Truco GCC`,
        title: `Atajo LEA: ${a0} + ${b0} = ${curRax} sin tocar banderas`,
        story:
          `¡Truco clásico del compilador GCC -O2! La instrucción lea nació para calcular direcciones de memoria, ` +
          `pero aquí suma rdi (${a0}) + rsi (${b0}) = ${curRax} en un solo paso y sin encender ninguna bandera de RFLAGS. ` +
          `Compáralo con add usando a = -1 y b = 1: ambos dan 0, pero lea deja ZF=0 y CF=0.`,
        fetch,
        decode: `lea rax, [rdi+rsi] calcula rdi + rsi y lo guarda en rax sin acceder a RAM.`,
        execute: `rax: ${prevRax} → ${curRax}. RFLAGS intactas (ZF=${cpu.flags.ZF}, CF=${cpu.flags.CF}).`,
      };

    case "ret":
      return {
        badge: `Paso ${cpu.stepCount} · Fin`,
        title: `Regresar resultado: rax = ${curRax}`,
        story:
          `¡Misión cumplida! El byte c3 (ret) saca de la pila la dirección de regreso y devuelve el control al programa que llamó a esta función. ` +
          `El resultado oficial que recibe C, Python o el usuario es lo que quedó en rax: ${curRax}.`,
        fetch,
        decode: `ret (Return) termina la función actual.`,
        execute: `rsp aumentó +8 bytes (pop de dirección de retorno). Valor devuelto en rax = ${curRax}.`,
      };

    default:
      return {
        badge: `Paso ${cpu.stepCount}`,
        title: ins.mnemonic,
        story: ins.detail,
        fetch,
        decode: ins.mnemonic,
        execute: `rax = ${curRax}`,
      };
  }
}
