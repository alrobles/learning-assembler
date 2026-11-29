// Motor didáctico de Gauss-Jordan sin fracciones para «Dentro del silicio»
// Nivel 1: Operaciones de fila en Gravedad-8 Pro (pizarrón vs. registros reales, 8 bytes)
// Nivel 2: Eliminación de Gauss-Jordan sobre GF(2) (bits 0/1 + XOR, 1 fila = 1 celda de RAM)

import { assembleGravedad8 } from "./proto_emu.js";

/**
 * Genera el programa de 8 bytes de Gravedad-8 Pro para el sistema triangularizable
 *   x + y  = b
 *   x + 2y = c
 * con inmediatos de 4 bits (0..15) y dominio sin préstamo b <= c <= 2*b.
 */
export function buildRowOpsProgram(b, c) {
  const bInt = Math.max(0, Math.min(15, Math.trunc(b)));
  const cInt = Math.max(0, Math.min(15, Math.trunc(c)));
  const asm = [
    `LOAD M, ${cInt}   ; M = ${cInt} (término derecho de F2)`,
    `CLR A        ; A = 0`,
    `ADD          ; A = ${cInt}`,
    `LOAD M, ${bInt}   ; M = ${bInt} (término derecho de F1)`,
    `SUB          ; F2 ← F2 − F1 → A = ${cInt} − ${bInt} (y)`,
    `SWAP A, M    ; A = ${bInt} (F1), M = y (se conserva)`,
    `SUB          ; F1 ← F1 − F2 → A = ${bInt} − y (x)`,
    `HALT`,
  ].join("\n");
  const bytes = assembleGravedad8(asm);
  const inDomain = bInt <= cInt && cInt <= 2 * bInt;
  return {
    b: bInt,
    c: cInt,
    asm,
    bytes,
    errors: [],
    inDomain,
    expectedY: (cInt - bInt) & 0xff,
    expectedX: (bInt - ((cInt - bInt) & 0xff)) & 0xff,
  };
}

/**
 * Escenarios del Nivel 1 (Pizarrón vs. Registros reales, sin ampliar la ISA).
 */
export const LEVEL1_SCENARIOS = {
  original: {
    id: "original",
    title: "Sistema original",
    tag: "8 bytes · 2 restas",
    b: 3,
    c: 5,
    board: [
      { a: 1, b: 1, rhs: 3, label: "x + y = 3" },
      { a: 1, b: 2, rhs: 5, label: "x + 2y = 5" },
    ],
    matchesProgram: true,
    note: "Los coeficientes [1,1] y [1,2] viven solo en el pizarrón. La Pro ejecuta las dos restas sobre la columna derecha (3 y 5).",
  },
  transfer: {
    id: "transfer",
    title: "Transferencia (4, 7)",
    tag: "Cambia la derecha",
    b: 4,
    c: 7,
    board: [
      { a: 1, b: 1, rhs: 4, label: "x + y = 4" },
      { a: 1, b: 2, rhs: 7, label: "x + 2y = 7" },
    ],
    matchesProgram: true,
    note: "Mismos coeficientes, nuevos términos independientes (4 y 7). Cambian 2 bytes del programa (17 y 14) y entrega x = 1, y = 3.",
  },
  counterexample: {
    id: "counterexample",
    title: "Contraejemplo (pizarrón)",
    tag: "Mismos 8 bytes",
    b: 3,
    c: 5,
    board: [
      { a: 2, b: 3, rhs: 3, label: "2x + 3y = 3" },
      { a: 1, b: 1, rhs: 5, label: "x + y = 5" },
    ],
    matchesProgram: false,
    note: "Cambiamos las ecuaciones SOLO en el pizarrón, manteniendo 3 y 5. Ningún byte informa a la máquina: sigue devolviendo (1, 2), que es FALSO.",
  },
};

/**
 * Verifica el par (x, y) contra las dos ecuaciones del pizarrón.
 */
export function verifyBoardSolution(board, x, y) {
  const checks = board.map((eq, idx) => {
    const lhs = eq.a * x + eq.b * y;
    return {
      row: idx + 1,
      expr: `${eq.a}·${x} + ${eq.b}·${y} = ${lhs}`,
      rhs: eq.rhs,
      ok: lhs === eq.rhs,
    };
  });
  return {
    allOk: checks.every((c) => c.ok),
    checks,
  };
}

/**
 * Convierte una fila binaria [c0, c1, ..., c_{n-1}, rhs] a un byte empaquetado.
 * Bit más significativo = x (col 0), bit menos significativo = rhs.
 */
export function packGF2Row(row) {
  let byte = 0;
  for (let i = 0; i < row.length; i++) {
    byte = (byte << 1) | (row[i] & 1);
  }
  return byte;
}

/**
 * Clona una matriz binaria.
 */
function cloneMatrix(M) {
  return M.map((r) => r.map((v) => v & 1));
}

/**
 * Presets curados de Gauss-Jordan sobre GF(2) (sin fracciones, 1 fila = 1 celda de RAM).
 */
export const GF2_PRESETS = {
  switches: {
    id: "switches",
    title: "2 interruptores (2×2)",
    badge: "Solución única",
    vars: ["x", "y"],
    matrix: [
      [1, 1, 1], // x XOR y = 1
      [0, 1, 1], //     y = 1
    ],
    desc: "El ejemplo de Astra: un sensor da x ⊕ y = 1 y otro da y = 1. Con un solo XOR (111 ⊕ 011 = 100) se obtiene x = 0, y = 1.",
  },
  swap2: {
    id: "swap2",
    title: "Intercambio de filas (2×2)",
    badge: "Pivote 0 → SWAP",
    vars: ["x", "y"],
    matrix: [
      [0, 1, 1], //     y = 1
      [1, 1, 0], // x XOR y = 0
    ],
    desc: "La fila 1 tiene 0 en la columna de x. La máquina busca un pivote 1 abajo, intercambia F1 ↔ F2 y luego elimina con XOR.",
  },
  sys3x3: {
    id: "sys3x3",
    title: "Sistema 3×3 en 3 bytes",
    badge: "3 filas en RAM",
    vars: ["x", "y", "z"],
    matrix: [
      [1, 1, 0, 1], // x XOR y       = 1
      [0, 1, 1, 0], //     y XOR z   = 0
      [1, 1, 1, 0], // x XOR y XOR z = 0
    ],
    desc: "Tres ecuaciones con tres incógnitas caben en apenas 3 celdas de RAM de 4 bits. Sin fracciones ni signo: solo XOR y pivotes 1.",
  },
  inconsistent: {
    id: "inconsistent",
    title: "Sin solución (0 0 │ 1)",
    badge: "Contradicción",
    vars: ["x", "y"],
    matrix: [
      [1, 1, 1], // x XOR y = 1
      [1, 1, 0], // x XOR y = 0
    ],
    desc: "Dos sensores se contradicen: x ⊕ y no puede ser 1 y 0 a la vez. Al hacer F2 ← F2 ⊕ F1 aparece la fila imposible [0 0 │ 1].",
  },
  infinite: {
    id: "infinite",
    title: "Infinitas / Libre (0 0 │ 0)",
    badge: "Variable libre",
    vars: ["x", "y"],
    matrix: [
      [1, 1, 1], // x XOR y = 1
      [1, 1, 1], // x XOR y = 1 (redundante)
    ],
    desc: "La segunda fila repite la primera. Al reducir queda [0 0 │ 0]: no hay contradicción, sino una variable libre (y puede ser 0 o 1).",
  },
};

/**
 * Ejecuta eliminación de Gauss-Jordan completa (RREF) sobre GF(2)
 * devolviendo cada paso atómico (SWAP o XOR) y la clasificación final:
 *   - "unique"       (solución única, con vector solution)
 *   - "inconsistent" (fila [0 ... 0 | 1])
 *   - "infinite"     (sin contradicción pero rango < nVars, con freeVars y soluciones en GF(2))
 */
export function solveGF2Trace(initialMatrix, vars) {
  const M = cloneMatrix(initialMatrix);
  const nRows = M.length;
  const nVars = M[0].length - 1;
  const varNames = vars && vars.length === nVars
    ? vars
    : Array.from({ length: nVars }, (_, i) => `x${i + 1}`);

  const steps = [
    {
      op: "INIT",
      title: "Estado inicial en RAM",
      detail: `${nRows} filas cargadas (${nVars + 1} bits por celda). Sin fracciones: todo pivote no nulo es 1.`,
      activeRows: [],
      pivotCol: -1,
      matrix: cloneMatrix(M),
      ramBytes: M.map(packGF2Row),
    },
  ];

  const pivotCols = [];
  let pivotRow = 0;

  for (let col = 0; col < nVars && pivotRow < nRows; col++) {
    let found = -1;
    for (let r = pivotRow; r < nRows; r++) {
      if (M[r][col] === 1) {
        found = r;
        break;
      }
    }
    if (found === -1) continue;

    if (found !== pivotRow) {
      const tmp = M[pivotRow];
      M[pivotRow] = M[found];
      M[found] = tmp;
      steps.push({
        op: "SWAP",
        title: `SWAP F${pivotRow + 1} ↔ F${found + 1}`,
        detail: `La columna de ${varNames[col]} tenía 0 en F${pivotRow + 1}; intercambiamos con F${found + 1} para colocar el pivote 1.`,
        activeRows: [pivotRow, found],
        pivotCol: col,
        matrix: cloneMatrix(M),
        ramBytes: M.map(packGF2Row),
      });
    }

    for (let r = 0; r < nRows; r++) {
      if (r !== pivotRow && M[r][col] === 1) {
        const beforeRow = M[r].join("");
        const pivRowStr = M[pivotRow].join("");
        for (let c = 0; c <= nVars; c++) {
          M[r][c] = (M[r][c] ^ M[pivotRow][c]) & 1;
        }
        const afterRow = M[r].join("");
        steps.push({
          op: "XOR",
          title: `F${r + 1} ← F${r + 1} ⊕ F${pivotRow + 1}`,
          detail: `Elimina ${varNames[col]} en F${r + 1}: ${beforeRow} ⊕ ${pivRowStr} = ${afterRow}.`,
          activeRows: [r, pivotRow],
          targetRow: r,
          sourceRow: pivotRow,
          pivotCol: col,
          matrix: cloneMatrix(M),
          ramBytes: M.map(packGF2Row),
        });
      }
    }

    pivotCols.push({ row: pivotRow, col });
    pivotRow++;
  }

  // Clasificar RREF final
  let contradictionRow = -1;
  for (let r = 0; r < nRows; r++) {
    const allZeroCoeff = M[r].slice(0, nVars).every((v) => v === 0);
    if (allZeroCoeff && M[r][nVars] === 1) {
      contradictionRow = r;
      break;
    }
  }

  let status = "unique";
  let solution = null;
  let freeVars = [];
  let allSolutions = [];

  if (contradictionRow !== -1) {
    status = "inconsistent";
  } else if (pivotCols.length < nVars) {
    status = "infinite";
    const pivotSet = new Set(pivotCols.map((p) => p.col));
    freeVars = [];
    for (let c = 0; c < nVars; c++) {
      if (!pivotSet.has(c)) freeVars.push(c);
    }
    // Enumerar todas las soluciones en GF(2) (2^k, para nVars <= 4 es <= 16)
    const combos = 1 << freeVars.length;
    for (let mask = 0; mask < combos; mask++) {
      const vec = new Array(nVars).fill(0);
      freeVars.forEach((fc, idx) => {
        vec[fc] = (mask >> idx) & 1;
      });
      for (const { row, col } of pivotCols) {
        let val = M[row][nVars];
        for (const fc of freeVars) {
          val ^= M[row][fc] & vec[fc];
        }
        vec[col] = val & 1;
      }
      allSolutions.push(vec);
    }
  } else {
    status = "unique";
    solution = new Array(nVars).fill(0);
    for (const { row, col } of pivotCols) {
      solution[col] = M[row][nVars];
    }
    allSolutions = [solution];
  }

  return {
    vars: varNames,
    nRows,
    nVars,
    steps,
    rref: cloneMatrix(M),
    ramBytes: M.map(packGF2Row),
    status,
    contradictionRow,
    solution,
    freeVars,
    allSolutions,
  };
}
