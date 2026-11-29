/**
 * Componente reutilizable del Ábaco de Gravedad completo (mismo diseño y física que mecanica.html):
 * Tolva superior, Árbol Repartidor de 3 trinquetes (D0, DL, DR) con 4 ductos dedicados,
 * Q1–Q3 (trinquetes), M1–M4 (agujeros IF), A1–A7 (trinquetes en cascada),
 * sensor NOR(Q)=ZF y sensor CF (Overflow en A7).
 */

const POS_DIST = {
  d0: { x: 295, y: 118 },
  dl: { x: 242, y: 162 },
  dr: { x: 348, y: 162 },
};
const POS_Q = [0, 1, 2].map((i) => ({ x: 115, y: 290 + i * 74, w: 1 << i, name: `Q${i + 1}` }));
const POS_M = [0, 1, 2, 3].map((i) => ({ x: 295, y: 290 + i * 74, w: 1 << i, name: `M${i + 1}` }));
const POS_A = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: 470, y: 290 + i * 74, w: 1 << i, name: `A${i + 1}` }));

export class AbacusWidget {
  constructor(container, opts = {}) {
    this.container = container;
    this.msPerSeg = opts.msPerSeg ?? 115;
    this.qBits = opts.qBits ?? 3;
    this.mBits = opts.mBits ?? 4;
    this.aBits = opts.aBits ?? 7;
    this.qMask = (1 << this.qBits) - 1;
    this.mMask = (1 << this.mBits) - 1;
    this.aMask = (1 << this.aBits) - 1;
    const stepY = this.aBits >= 8 ? 64 : 74;
    const startY = this.aBits >= 8 ? 276 : 290;
    this.posQ = Array.from({ length: this.qBits }, (_, i) => ({ x: 115, y: startY + i * stepY, w: 1 << i, name: `Q${i + 1}` }));
    this.posM = Array.from({ length: this.mBits }, (_, i) => ({ x: 295, y: startY + i * stepY, w: 1 << i, name: `M${i + 1}` }));
    this.posA = Array.from({ length: this.aBits }, (_, i) => ({ x: 470, y: startY + i * stepY, w: 1 << i, name: `A${i + 1}` }));
    this.Q = 0;
    this.M = 0;
    this.A = 0;
    this.CF = 0;
    this.dist = { d0: 0, dl: 0, dr: 0 };
    this.audioCtx = null;
    this.mount();
    this.render();
  }

  get ZF() {
    return this.Q === 0 ? 1 : 0;
  }

  ping(freq = 480) {
    try {
      if (!this.audioCtx) this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const o = this.audioCtx.createOscillator();
      const g = this.audioCtx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      g.gain.setValueAtTime(0.035, this.audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.045);
      o.connect(g);
      g.connect(this.audioCtx.destination);
      o.start();
      o.stop(this.audioCtx.currentTime + 0.05);
    } catch { /* ignorar si audio bloqueado */ }
  }

  mount() {
    this.container.innerHTML = `
      <svg class="abacus-svg" viewBox="0 0 640 820" style="width:100%;height:auto;max-height:540px;display:block;border-radius:10px;background:#071115;border:1px solid var(--line)" aria-label="Ábaco de Gravedad completo">
        <defs>
          <radialGradient id="awBall" cx="32%" cy="28%" r="68%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="40%" stop-color="#fde68a"/>
            <stop offset="78%" stop-color="#d97706"/>
            <stop offset="100%" stop-color="#78350f"/>
          </radialGradient>
          <pattern id="awDots" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="rgba(45,212,191,0.11)"/>
          </pattern>
        </defs>
        <rect x="0" y="0" width="640" height="820" rx="10" fill="#071115"/>
        <rect x="0" y="0" width="640" height="820" rx="10" fill="url(#awDots)"/>

        <text x="24" y="32" style="font-family:var(--display);font-size:17px;font-weight:800;fill:#eaf4f4">ÁBACO DE GRAVEDAD · ${this.qBits}×${this.mBits}→${this.aBits}b</text>
        <text x="24" y="49" style="font-family:var(--mono);font-size:10px;fill:#709399">Tolva → Repartidor (3 trinquetes) → Q / M / A</text>

        <!-- Tolva superior -->
        <rect x="330" y="16" width="286" height="32" rx="8" fill="#0f2127" stroke="#284752" stroke-width="1.5"/>
        <g data-id="hopper"></g>

        <!-- Riel distribuidor superior -->
        <path d="M 565 48 L 565 74 L 115 74" fill="none" stroke="#182f37" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 565 48 L 565 74 L 115 74" fill="none" stroke="#264954" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Zona Árbol Repartidor -->
        <rect x="196" y="84" width="198" height="122" rx="10" fill="rgba(13,27,32,0.72)" stroke="#244049" stroke-width="1.4" stroke-dasharray="4 3"/>
        <path d="M 295 74 L 295 116 L 242 162 M 295 116 L 348 162" fill="none" stroke="#182f37" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 295 74 L 295 116 L 242 162 M 295 116 L 348 162" fill="none" stroke="#264954" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- 4 ductos dedicados hacia M1, M3, M2, M4 -->
        <path d="M 242 162 L 220 202 L 220 290 L 295 290" fill="none" stroke="#2dd4bf" stroke-width="4" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 242 162 L 260 206 L 236 250 L 236 438 L 295 438" fill="none" stroke="#38bdf8" stroke-width="4" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 348 162 L 330 206 L 352 250 L 352 364 L 295 364" fill="none" stroke="#fbbf24" stroke-width="4" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 348 162 L 372 202 L 372 512 L 295 512" fill="none" stroke="#fb923c" stroke-width="4" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="206" y="100" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">REPARTIDOR</text>
        <text x="384" y="100" text-anchor="end" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">1 → 4</text>
        <text x="204" y="198" style="font-family:var(--mono);font-size:10px;fill:#709399">M1</text>
        <text x="264" y="198" style="font-family:var(--mono);font-size:10px;fill:#709399">M3</text>
        <text x="314" y="198" style="font-family:var(--mono);font-size:10px;fill:#709399">M2</text>
        <text x="374" y="198" style="font-family:var(--mono);font-size:10px;fill:#709399">M4</text>

        <!-- Columnas Q, M, A y puentes -->
        <path d="M 115 74 L 115 755 L 310 782 M 295 224 L 295 550 M 470 74 L 470 755 L 310 782 M 295 290 L 470 290 M 295 364 L 470 364 M 295 438 L 470 438 M 295 512 L 470 512"
              fill="none" stroke="#182f37" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 115 74 L 115 755 L 310 782 M 295 224 L 295 550 M 470 74 L 470 755 L 310 782 M 295 290 L 470 290 M 295 364 L 470 364 M 295 438 L 470 438 M 295 512 L 470 512"
              fill="none" stroke="#264954" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Marcos -->
        <rect x="34" y="228" width="162" height="260" rx="10" fill="rgba(13,27,32,0.7)" stroke="#244049" stroke-width="1.4" stroke-dasharray="4 3"/>
        <text x="46" y="246" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">COL 1 · Q1–Q${this.qBits}</text>
        <rect x="214" y="228" width="162" height="${this.mBits >= 8 ? 534 : 334}" rx="10" fill="rgba(13,27,32,0.7)" stroke="#244049" stroke-width="1.4" stroke-dasharray="4 3"/>
        <text x="226" y="246" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">COL 2 · M1–M${this.mBits}</text>
        <rect x="392" y="228" width="214" height="534" rx="10" fill="rgba(13,27,32,0.7)" stroke="#244049" stroke-width="1.4" stroke-dasharray="4 3"/>
        <text x="404" y="246" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">COL 3 · A1–A${this.aBits}</text>

        <!-- Sensor NOR(Q) -->
        <g data-id="nor" transform="translate(115, 526)">
          <rect x="-74" y="-22" width="148" height="44" rx="8" fill="#0d1e24" stroke="#25444e" stroke-width="1.6"/>
          <text x="0" y="-4" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#8fb0b6;font-weight:800">NOR (Q=0) · ZF</text>
          <text data-id="norTxt" x="0" y="13" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#6e8d94">ZF=0</text>
        </g>

        <!-- Sensor CF(A7) -->
        <g data-id="cf" transform="translate(515, 785)">
          <rect x="-76" y="-19" width="152" height="38" rx="8" fill="#0d1e24" stroke="#25444e" stroke-width="1.6"/>
          <text x="0" y="-2" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#8fb0b6;font-weight:800">SENSOR CF (A${this.aBits})</text>
          <text data-id="cfTxt" x="0" y="12" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#6e8d94">CF = 0</text>
        </g>

        <!-- Colector -->
        <rect x="200" y="766" width="220" height="38" rx="9" fill="#0f2127" stroke="#2dd4bf" stroke-width="1.5"/>
        <text data-id="basin" x="310" y="790" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;font-weight:700;fill:#2dd4bf">COLECTOR · LISTO</text>

        <g data-id="lDist"></g>
        <g data-id="lQ"></g>
        <g data-id="lM"></g>
        <g data-id="lA"></g>

        <circle data-id="ball" cx="565" cy="32" r="10.5" fill="url(#awBall)" stroke="#fef3c7" stroke-width="1" opacity="0"/>
      </svg>
    `;
    this.svg = this.container.querySelector("svg");
    this.$ = (id) => this.svg.querySelector(`[data-id="${id}"]`);

    // Canicas decorativas en la tolva
    const hopper = this.$("hopper");
    for (let i = 0; i < 11; i++) {
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", 352 + i * 22);
      c.setAttribute("cy", 32);
      c.setAttribute("r", 8.5);
      c.setAttribute("fill", "url(#awBall)");
      hopper.appendChild(c);
    }
  }

  setState({ Q = 0, M = 0, A = 0, CF = 0 }) {
    this.Q = Q & this.qMask;
    this.M = M & this.mMask;
    this.A = A & this.aMask;
    this.CF = CF ? 1 : 0;
    this.dist = { d0: 0, dl: 0, dr: 0 };
    this.$("basin").textContent = "COLECTOR · LISTO";
    this.render();
  }

  render() {
    const lD = this.$("lDist"), lQ = this.$("lQ"), lM = this.$("lM"), lA = this.$("lA");
    lD.innerHTML = ""; lQ.innerHTML = ""; lM.innerHTML = ""; lA.innerHTML = "";

    for (const [k, p] of Object.entries(POS_DIST)) {
      const bit = this.dist[k];
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("transform", `translate(${p.x}, ${p.y})`);
      const rot = bit ? 30 : -30;
      const col = bit ? "#f59e0b" : "#38bdf8";
      g.innerHTML = `
        <circle r="15" fill="#0d1e24" stroke="${col}" stroke-width="1.5"/>
        <g style="transform:rotate(${rot}deg);transition:transform 0.18s">
          <path d="M -11 -3 L 11 -3 L 11 3 L 3 3 L 3 11 L -3 11 L -3 3 L -11 3 Z" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="1.4"/>
          <circle r="2.2" fill="#fde68a"/>
        </g>
        <text x="19" y="3" style="font-family:var(--mono);font-size:9px;fill:#8fb0b6;font-weight:700">${k.toUpperCase()}</text>
      `;
      lD.appendChild(g);
    }

    const drawRatchet = (parent, p, bit) => {
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("transform", `translate(${p.x}, ${p.y})`);
      const rot = bit ? 30 : -30;
      const col = bit ? "#f59e0b" : "#2dd4bf";
      g.innerHTML = `
        <circle r="23" fill="#0d1e24" stroke="${bit ? "#f59e0b" : "#25444e"}" stroke-width="1.5"/>
        <g style="transform:rotate(${rot}deg);transition:transform 0.18s">
          <path d="M -17 -4 L 17 -4 L 17 4 L 4 4 L 4 16 L -4 16 L -4 4 L -17 4 Z" fill="${col}" fill-opacity="0.32" stroke="${col}" stroke-width="1.8"/>
          <circle r="2.8" fill="#fde68a"/>
        </g>
        <text x="30" y="4" style="font-family:var(--mono);font-size:10px;fill:#91b3b8">${p.name} (${p.w})</text>
      `;
      parent.appendChild(g);
    };

    this.posQ.forEach((p, i) => drawRatchet(lQ, p, (this.Q >> i) & 1));
    this.posA.forEach((p, i) => drawRatchet(lA, p, (this.A >> i) & 1));

    this.posM.forEach((p, i) => {
      const bit = (this.M >> i) & 1;
      const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
      g.setAttribute("transform", `translate(${p.x}, ${p.y})`);
      const rot = bit ? -32 : 32;
      const col = bit ? "#f59e0b" : "#2dd4bf";
      g.innerHTML = `
        <rect x="-36" y="-21" width="68" height="42" rx="8" fill="#0d1e24" stroke="${bit ? "#f59e0b" : "#25444e"}" stroke-width="1.4"/>
        <circle cx="-21" cy="8" r="9.5" fill="#020608" stroke="${bit ? "#244049" : "#f43f5e"}" stroke-width="1.4"/>
        <g style="transform:translate(4px, 2px) rotate(${rot}deg);transition:transform 0.18s">
          <rect x="-17" y="-4" width="34" height="8" rx="4" fill="${col}" fill-opacity="0.35" stroke="${col}" stroke-width="1.7"/>
          <circle r="2.6" fill="#fde68a"/>
        </g>
        <text x="37" y="4" style="font-family:var(--mono);font-size:10px;fill:#91b3b8">${p.name}=${bit}</text>
      `;
      lM.appendChild(g);
    });

    const norRect = this.$("nor").querySelector("rect");
    const norTxt = this.$("norTxt");
    norRect.setAttribute("stroke", this.ZF ? "#f43f5e" : "#25444e");
    norRect.setAttribute("fill", this.ZF ? "rgba(244,63,94,0.16)" : "#0d1e24");
    norTxt.setAttribute("fill", this.ZF ? "#fb7185" : "#6e8d94");
    norTxt.textContent = this.ZF ? "ZF=1 · HALT!" : `Q=${this.Q} (ZF=0)`;

    const cfRect = this.$("cf").querySelector("rect");
    const cfTxt = this.$("cfTxt");
    cfRect.setAttribute("stroke", this.CF ? "#f59e0b" : "#25444e");
    cfRect.setAttribute("fill", this.CF ? "rgba(245,158,11,0.18)" : "#0d1e24");
    cfTxt.setAttribute("fill", this.CF ? "#fbbf24" : "#6e8d94");
    cfTxt.textContent = this.CF ? "CF = 1 · OVERFLOW!" : "CF = 0";
  }

  roll(pts) {
    return new Promise((resolve) => {
      const m = this.$("ball");
      m.setAttribute("opacity", "1");
      let i = 0;
      const ms = this.msPerSeg;
      const seg = () => {
        if (i >= pts.length - 1) { m.setAttribute("opacity", "0"); resolve(); return; }
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const t0 = performance.now();
        const frame = (now) => {
          const t = Math.min(1, (now - t0) / ms);
          m.setAttribute("cx", x0 + (x1 - x0) * t);
          m.setAttribute("cy", y0 + (y1 - y0) * t);
          if (t < 1) requestAnimationFrame(frame);
          else { i++; seg(); }
        };
        requestAnimationFrame(frame);
      };
      seg();
    });
  }

  async routeThroughTree() {
    await this.roll([[565, 32], [565, 74], [295, 74], [295, POS_DIST.d0.y]]);
    const goRight = this.dist.d0 === 1;
    this.dist.d0 ^= 1;
    this.ping(goRight ? 540 : 490);
    this.render();
    if (!goRight) {
      await this.roll([[295, POS_DIST.d0.y], [POS_DIST.dl.x, POS_DIST.dl.y]]);
      const subR = this.dist.dl === 1;
      this.dist.dl ^= 1;
      this.ping(subR ? 520 : 460);
      this.render();
      const b = subR ? 2 : 0;
      const chute = subR
        ? [[POS_DIST.dl.x, POS_DIST.dl.y], [260, 206], [236, 250], [236, POS_M[2].y], [295, POS_M[2].y]]
        : [[POS_DIST.dl.x, POS_DIST.dl.y], [220, 202], [220, POS_M[0].y], [295, POS_M[0].y]];
      await this.roll(chute);
      return b;
    } else {
      await this.roll([[295, POS_DIST.d0.y], [POS_DIST.dr.x, POS_DIST.dr.y]]);
      const subR = this.dist.dr === 1;
      this.dist.dr ^= 1;
      this.ping(subR ? 520 : 460);
      this.render();
      const b = subR ? 3 : 1;
      const chute = subR
        ? [[POS_DIST.dr.x, POS_DIST.dr.y], [372, 202], [372, POS_M[3].y], [295, POS_M[3].y]]
        : [[POS_DIST.dr.x, POS_DIST.dr.y], [330, 206], [352, 250], [352, POS_M[1].y], [295, POS_M[1].y]];
      await this.roll(chute);
      return b;
    }
  }

  async dropHole(b) {
    const p = POS_M[b];
    await this.roll([[295, p.y], [p.x - 21, p.y + 8]]);
    const m = this.$("ball");
    m.setAttribute("cx", p.x - 21);
    m.setAttribute("cy", p.y + 8);
    m.setAttribute("opacity", "1");
    this.ping(190);
    await new Promise((res) => {
      const t0 = performance.now();
      const shrink = (now) => {
        const t = Math.min(1, (now - t0) / 140);
        m.setAttribute("r", String(10.5 * (1 - t)));
        m.setAttribute("opacity", String(1 - t));
        if (t < 1) requestAnimationFrame(shrink);
        else { m.setAttribute("r", "10.5"); m.setAttribute("opacity", "0"); res(); }
      };
      requestAnimationFrame(shrink);
    });
  }

  async rippleAddA(startBit, fromM = false) {
    const pM = this.posM[startBit] || this.posA[startBit];
    if (fromM) await this.roll([[295, pM.y], [470, this.posA[startBit].y]]);
    else await this.roll([[565, 32], [565, 74], [470, 74], [470, this.posA[startBit].y]]);
    let i = startBit;
    while (i < this.aBits) {
      if (((this.A >> i) & 1) === 0) {
        this.A |= (1 << i);
        this.ping(640 - i * 35);
        this.render();
        await this.roll([[470, this.posA[i].y], [555, this.posA[i].y + 16], [555, 755], [310, 782]]);
        return;
      } else {
        this.A &= ~(1 << i);
        this.ping(340 + i * 25);
        this.render();
        await this.roll([[470, this.posA[i].y], [470, i + 1 < this.aBits ? this.posA[i + 1].y : 778]]);
        i++;
      }
    }
    this.CF = 1;
    this.ping(220);
    this.render();
    await this.roll([[470, 778], [515, 785]]);
  }

  async rippleSubA(startBit) {
    const pM = this.posM[startBit] || this.posA[startBit];
    await this.roll([[295, pM.y], [470, this.posA[startBit].y]]);
    let i = startBit;
    while (i < this.aBits) {
      if (((this.A >> i) & 1) === 1) {
        this.A &= ~(1 << i);
        this.ping(560 - i * 35);
        this.render();
        await this.roll([[470, this.posA[i].y], [555, this.posA[i].y + 16], [555, 755], [310, 782]]);
        return;
      } else {
        this.A |= (1 << i);
        this.ping(290 + i * 25);
        this.render();
        await this.roll([[470, this.posA[i].y], [470, i + 1 < this.aBits ? this.posA[i + 1].y : 778]]);
        i++;
      }
    }
    this.CF = 1;
    this.ping(220);
    this.render();
    await this.roll([[470, 778], [515, 785]]);
  }

  /**
   * Ejecuta físicamente una instrucción Gravedad-8 / Gravedad-H sobre el Ábaco real.
   * memVal es opcional (usado en Gravedad-H cuando la instrucción lee de RAM de datos).
   */
  async executeInstruction(ins, memVal) {
    const basin = this.$("basin");
    basin.textContent = `EJECUTANDO: ${ins.asm}`;
    switch (ins.op) {
      case "LOAD_Q":
        this.Q = (ins.byte & 0xf) & this.qMask;
        this.ping(500);
        this.render();
        break;
      case "LOAD_M":
        this.M = (ins.byte & 0xf) & this.mMask;
        this.ping(460);
        this.render();
        break;
      case "CLR_A":
        this.A = 0;
        this.CF = 0;
        this.ping(300);
        this.render();
        break;
      case "XOR":
      case "XOR_AQ": {
        const mask = (ins.op === "XOR_AQ" ? (memVal ?? 0) : this.M) & this.aMask;
        this.CF = 0;
        for (let b = 0; b < this.aBits; b++) {
          if ((mask >> b) & 1) {
            // XOR físico: la canica voltea el trinquete A_b SIN propagar acarreo
            const y = this.posA[b].y;
            await this.roll([[350, y], [515, y]]);
            this.A ^= (1 << b);
            this.ping(480 + b * 28);
            this.render();
            await this.roll([[515, y], [580, y + 12], [580, 755], [310, 782]]);
          }
        }
        break;
      }
      case "AND":
        this.CF = 0;
        this.A = (this.A & this.M) & this.aMask;
        this.ping(420);
        this.render();
        break;
      case "SHR_A":
        this.CF = this.A & 1;
        this.A = (this.A >> 1) & this.aMask;
        this.ping(this.CF ? 620 : 380);
        this.render();
        break;
      case "MOV_QA":
        this.Q = this.A & this.qMask;
        this.ping(540);
        this.render();
        break;
      case "DEC_M":
        this.M = (this.M - 1) & this.mMask;
        this.ping(440);
        this.render();
        break;
      case "DEC_A":
        this.CF = this.A === 0 ? 1 : 0;
        this.A = (this.A - 1) & this.aMask;
        this.ping(360);
        this.render();
        break;
      case "LOAD_AD":
      case "LOAD_AQ":
        this.A = (memVal ?? 0) & this.aMask;
        this.ping(610);
        this.render();
        break;
      case "LOAD_MQ":
        this.M = (memVal ?? 0) & this.mMask;
        this.ping(550);
        this.render();
        break;
      case "SWAP_AQ":
        this.A = (memVal ?? 0) & this.aMask;
        this.ping(640);
        this.render();
        break;
      case "STORE_DA":
      case "STORE_QA":
        this.ping(520);
        this.render();
        break;
      case "MOV_MA":
        this.M = this.A & this.mMask;
        this.ping(510);
        this.render();
        break;
      case "SWAP_AM": {
        const oldA = this.A & this.mMask;
        this.A = this.M & this.aMask;
        this.M = oldA;
        this.ping(580);
        this.render();
        break;
      }
      case "SHL_A": {
        const s = this.A << 1;
        this.CF = s > this.aMask ? 1 : 0;
        this.A = s & this.aMask;
        this.ping(this.CF ? 220 : 660);
        this.render();
        break;
      }
      case "MOV_MQ":
        this.M = this.Q & this.mMask;
        this.ping(500);
        this.render();
        break;
      case "INC_M":
        this.M = (this.M + 1) & this.mMask;
        this.ping(520);
        this.render();
        break;
      case "INC_A":
        this.CF = 0;
        await this.rippleAddA(0, false);
        break;
      case "ADD":
        this.CF = 0;
        if (this.mBits === 4) {
          this.dist = { d0: 0, dl: 0, dr: 0 };
          this.render();
          for (let k = 0; k < 4; k++) {
            const b = await this.routeThroughTree();
            if ((this.M >> b) & 1) await this.rippleAddA(b, true);
            else await this.dropHole(b);
          }
        } else {
          for (let b = 0; b < this.mBits; b++) {
            if ((this.M >> b) & 1) await this.rippleAddA(b, true);
          }
        }
        break;
      case "SUB":
        this.CF = 0;
        if (this.mBits === 4) {
          this.dist = { d0: 0, dl: 0, dr: 0 };
          this.render();
          for (let k = 0; k < 4; k++) {
            const b = await this.routeThroughTree();
            if ((this.M >> b) & 1) await this.rippleSubA(b);
            else await this.dropHole(b);
          }
        } else {
          for (let b = 0; b < this.mBits; b++) {
            if ((this.M >> b) & 1) await this.rippleSubA(b);
          }
        }
        break;
      case "DEC_Q":
        await this.roll([[565, 32], [565, 74], [115, 74], [115, this.posQ[0].y]]);
        for (let i = 0; i < this.qBits; i++) {
          if (((this.Q >> i) & 1) === 1) {
            this.Q &= ~(1 << i);
            this.ping(560 - i * 40);
            this.render();
            await this.roll([[115, this.posQ[i].y], [175, this.posQ[i].y + 16], [175, 755], [310, 782]]);
            break;
          } else {
            this.Q |= (1 << i);
            this.ping(310 + i * 25);
            this.render();
            await this.roll([[115, this.posQ[i].y], [115, i + 1 < this.qBits ? this.posQ[i + 1].y : 526]]);
          }
        }
        break;
      case "INC_Q":
        await this.roll([[565, 32], [565, 74], [115, 74], [115, this.posQ[0].y]]);
        for (let i = 0; i < this.qBits; i++) {
          if (((this.Q >> i) & 1) === 0) {
            this.Q |= (1 << i);
            this.ping(600 - i * 40);
            this.render();
            await this.roll([[115, this.posQ[i].y], [175, this.posQ[i].y + 16], [175, 755], [310, 782]]);
            break;
          } else {
            this.Q &= ~(1 << i);
            this.ping(340 + i * 25);
            this.render();
            await this.roll([[115, this.posQ[i].y], [115, i + 1 < this.qBits ? this.posQ[i + 1].y : 526]]);
          }
        }
        break;
      case "HALT":
        basin.textContent = `HALT · A=${this.A}, Q=${this.Q}`;
        return;
    }
    basin.textContent = `A=${this.A} · Q=${this.Q} · LISTO`;
  }
}
