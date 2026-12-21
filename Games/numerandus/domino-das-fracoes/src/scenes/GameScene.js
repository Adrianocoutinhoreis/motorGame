import {
  Scene, Node, ScoreSystem, Button, IconButton, SoundToggle, PauseScreen, HelpScreen,
  Background, Tween, Easing, ESTADOS, Watchdog,
} from '../../engine/index.js';
import {
  CONJUNTOS, criarPedras, layoutMesa, lances, serveNaPonta, colocar, direcaoDoComputador, direcoesLivres,
  pecaNaDirecao, quemComeca, abreCerto, pedraDeAbertura, vencedorDaRodada, placarDeRodadas, depoisDaRodada, notaDaPartida,
  pontaEsq, pontaDir, rotulo, sortear, indiceDaMetadeQueServe,
} from '../regras.js';
import {
  CORES, PALETA_VALOR, FONTE, escrever, quebrarLinhas, desenharPedra, desenharPedraVirada, desenharEspaco, desenharEstrela,
  desenharGirar, desenharDedo, APONTA, desenharMetade,
} from '../desenho.js';

// ---------------------------------------------------------------------------
// Layout (1280 × 720, paisagem, mobile primeiro: pedido do humano, 03/12/2026). A MESA é a área principal; no
// alto uma faixa fina (estrelas e placar à esquerda, a mão do computador no meio, os botões do HUD à direita);
// embaixo a mão da criança, numa fileira só, na largura toda (o PASSAR só aparece sobre a mesa, quando precisa).
// Medidas conferidas no protótipo.
// ---------------------------------------------------------------------------
/**
 * A mão da criança: pedras DEITADAS (uma metade à esquerda e outra à direita, como na mesa) ou EM PÉ. Teste de
 * 14/12/2026, a pedido do humano ("o formato vertical fica um pouco pequeno"): a faixa da mão tem 1064 px de largura
 * e as pedras em pé só usavam o miolo dela, com 58 px de lado por metade; deitadas, 7 pedras ocupam a faixa toda e
 * cada metade passa a ter ~70 px (cerca de 20% maior). Deitada, a faixa também fica mais baixa e a mesa ganha esses
 * 30 px. Para voltar ao formato anterior, troque por `false`: tudo o que depende dele muda junto.
 * 21/12/2026: a faixa deitada passou a ocupar a largura toda da tela (1240) porque o PASSAR saiu de ao lado dela; cada
 * metade passa de ~70 para ~82 px (pedido do humano: pedras da mão maiores, no celular).
 */
const MAO_DEITADA = true;
const MESA = { x: 20, y: 98, w: 1240, h: MAO_DEITADA ? 484 : 454 };
/** O alto da mesa fica para a etiqueta de retorno (e a barra de tempo do Difícil): a fila não vai para baixo dela. */
const TOPO_MESA = 52;
const MAO = MAO_DEITADA ? { x: 20, y: 596, w: 1240, h: 112 } : { x: 20, y: 566, w: 1064, h: 142 };
/**
 * O PASSAR só existe quando a criança precisa (nenhuma pedra encaixa): aparece grande, no meio de baixo da mesa. Quando
 * ele acende não há pedra para jogar, então cobrir um espaço da mesa não atrapalha. Fica longe dos botões − + ⤢ (canto).
 */
const PASSAR = { x: MESA.x + MESA.w / 2 - 105, y: MESA.y + MESA.h - 80 - 14, w: 210, h: 80 };
const MAO_PC = { cx: 640, y: 20, w: 26, h: 54, gap: 6 };
/**
 * As pedras do computador quando a rodada TRANCA e elas se viram: ~2,5 vezes maiores, para as frações se lerem no
 * celular (26 × 54 não se liam). Descem um pouco sobre a mesa (o quadro do fim da rodada começa mais abaixo).
 */
const REVELADA = { w: 64, h: 132, gap: 8, y: 6 };
const ESTRELAS = { x: 34, y: 48, r: 17, passo: 42 };
/** O monte, à esquerda da mesa, só durante a distribuição. */
const MONTE = { x: MESA.x + 40, w: 46 };
const LIMIAR_ARRASTO = 10;
/** A câmera da mesa: quanto dá para afastar e ampliar (sobre o enquadramento automático). */
const Z_MIN = 0.6;
const Z_MAX = 3;
/** O dedo precisa andar isto na mesa para virar "mover a câmera" (antes, é um toque num espaço). */
const LIMIAR_CAMERA = 8;

const dentro = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

// ---------------------------------------------------------------------------
// Nós de desenho
// ---------------------------------------------------------------------------

/**
 * A mesa: a fila de pedras, os espaços livres das pontas, a prévia do arrasto e o monte (na distribuição).
 *
 * Coordenadas: a fila é medida em u (meia pedra, ver regras.js). O ENQUADRAMENTO automático escolhe u, ox e oy
 * para a fila (e os espaços) caberem e ficarem centrados: as pedras começam grandes (meia pedra = 1/5 da altura) e
 * só encolhem quando a fila cresce, numa transição suave. Por cima dele, a CÂMERA da criança (cam: z, x, y), que
 * amplia e move: tela = cam + cam.z × (o + X·u).
 */
class Mesa extends Node {
  constructor() {
    super({ x: MESA.x, y: MESA.y, largura: MESA.w, altura: MESA.h, interativo: true });
    this.layout = layoutMesa([], 0);
    this.porValor = false;
    this.u = MESA.h / 5;
    this.ox = MESA.w / 2;
    this.oy = TOPO_MESA + (MESA.h - TOPO_MESA) / 2;
    this.alvo = { u: this.u, ox: this.ox, oy: this.oy };
    this.cam = { z: 1, x: 0, y: 0 };
    /** O espaço sob a pedra arrastada ({ lado, dir }) e a prévia dela nele ({ s, ok }). */
    this.mira = null;
    this.previa = null;
    /** A ponta que acabou de recusar uma pedra (contorno vermelho por um instante). */
    this.erroPonta = null;
    /** O espaço da dica ({ lado, dir }) e o relógio da animação dele. */
    this.dicaAlvo = null;
    this.tDica = 0;
    this.mostrarAlvos = false;
    this.monte = false;
    /** A fila (para saber quais pedras são antigas) e a opacidade atual de cada pedra (esmaece devagar). */
    this.cadeia = null;
    this.alfas = new Map();
    /** Há quanto tempo (s) cada pedra está fora da ponta: o esmaecer só começa depois de `ATRASO_ESMAECER`. */
    this.tFora = new Map();
    /**
     * A câmera que desliza sozinha (só o deslocamento, nunca o zoom) para mostrar os espaços de uma pedra. `camAuto` diz
     * que o deslocamento atual foi do jogo e não do dedo: só então ele volta sozinho ao enquadramento.
     */
    this.camAnim = null;
    this.camAuto = false;
  }

  /** As pedras longe das duas pontas esmaecem: o foco fica nas pedras de agora (pedido do humano, 14/12/2026). */
  _alvoDeOpacidade(it) {
    const n = this.cadeia?.length ?? 0;
    const i = this.cadeia ? this.cadeia.indexOf(it) : -1;
    if (i < 0) return 1;
    return Math.min(i, n - 1 - i) < PEDRAS_EM_FOCO ? 1 : OPACIDADE_ANTIGA;
  }

  definirLayout(layout, imediato = false, cadeia = null) {
    this.layout = layout;
    this.cadeia = cadeia;
    this._enquadrar(imediato);
  }

  _enquadrar(imediato) {
    // O enquadramento cobre a fila e os espaços RETOS das pontas. Os de curva (para cima e para baixo, pedras em pé
    // de altura 2) pediam altura demais e encolhiam a pedra a metade do tamanho já com 6 pedras na mesa; agora a câmera
    // desliza para mostrá-los quando a criança escolhe uma pedra que encaixa ali (`mostrarEspacos`). Pedido do
    // humano, 21/12/2026.
    const todos = [...this.layout.pecas.map((p) => p.rect), ...this.layout.alvos.filter((a) => a.reto).map((a) => a.rect)];
    const minX = Math.min(-1, ...todos.map((r) => r.x));
    const maxX = Math.max(1, ...todos.map((r) => r.x + r.w));
    const minY = Math.min(-1, ...todos.map((r) => r.y));
    const maxY = Math.max(1, ...todos.map((r) => r.y + r.h));
    const Hu = MESA.h - TOPO_MESA;
    const u = Math.min(MESA.h / 5, MESA.w / (maxX - minX + 1.2), Hu / (maxY - minY + 0.5));
    this.alvo = { u, ox: MESA.w / 2 - ((minX + maxX) / 2) * u, oy: TOPO_MESA + Hu / 2 - ((minY + maxY) / 2) * u };
    if (imediato) Object.assign(this, this.alvo);
  }

  /** Dois anéis verdes que se abrem a partir do espaço da dica, em repetição (sem piscar: só crescem e esmaecem). */
  _anelDaDica(ctx, r) {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const s = Math.min(r.w, r.h);
    ctx.save();
    ctx.strokeStyle = CORES.serve;
    for (let i = 0; i < 2; i++) {
      const f = ((this.tDica * 0.9 + i * 0.5) % 1);
      const e = 1 + f * 0.45;
      ctx.globalAlpha = (1 - f) * 0.9;
      ctx.lineWidth = Math.max(3, s * 0.08);
      ctx.beginPath();
      ctx.roundRect(cx - (r.w * e) / 2, cy - (r.h * e) / 2, r.w * e, r.h * e, s * 0.25 * e);
      ctx.stroke();
    }
    ctx.restore();
  }

  atualizar(dt) {
    super.atualizar(dt);
    const k = Math.min(1, dt * 7);
    this.u += (this.alvo.u - this.u) * k;
    this.ox += (this.alvo.ox - this.ox) * k;
    this.oy += (this.alvo.oy - this.oy) * k;
    this.tDica += dt;
    if (this.camAnim) {
      const kc = Math.min(1, dt * 7);
      const dx = this.camAnim.x - this.cam.x;
      const dy = this.camAnim.y - this.cam.y;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
        this.cam = { ...this.cam, x: this.camAnim.x, y: this.camAnim.y };
        if (this.camAnim.volta) this.camAuto = false;
        this.camAnim = null;
      } else {
        this.cam = { ...this.cam, x: this.cam.x + dx * kc, y: this.cam.y + dy * kc };
      }
    }
    for (const p of this.layout.pecas) {
      let alvo = this._alvoDeOpacidade(p.it);
      if (alvo === 1) {
        this.tFora.delete(p.it);
      } else {
        const fora = (this.tFora.get(p.it) ?? 0) + dt;
        this.tFora.set(p.it, fora);
        if (fora < ATRASO_ESMAECER) alvo = 1;
      }
      const atual = this.alfas.get(p.it) ?? alvo;
      this.alfas.set(p.it, Math.abs(alvo - atual) < 0.01 ? alvo : atual + (alvo - atual) * Math.min(1, dt * 4));
    }
    if (this.erroPonta) {
      this.erroPonta.t -= dt;
      if (this.erroPonta.t <= 0) this.erroPonta = null;
    }
  }

  /** Um retângulo da fila (em u) em coordenadas locais da mesa, já com a câmera. */
  rectTela(r) {
    const { z, x, y } = this.cam;
    return { x: x + z * (this.ox + r.x * this.u), y: y + z * (this.oy + r.y * this.u), w: r.w * this.u * z, h: r.h * this.u * z };
  }

  /** O espaço livre sob o ponto (global), ou null. Vale perto do espaço (o dedo cobre a pedra). */
  alvoSob(gx, gy) {
    if (!this.mostrarAlvos) return null;
    const lx = gx - MESA.x;
    const ly = gy - MESA.y;
    let melhor = null;
    let dist = Infinity;
    for (const a of this.layout.alvos) {
      const r = this.rectTela(a.rect);
      const d = Math.hypot(lx - (r.x + r.w / 2), ly - (r.y + r.h / 2));
      if (d < Math.max(r.w, r.h) * 0.8 && d < dist) { dist = d; melhor = a; }
    }
    return melhor;
  }

  /** Amplia (fator > 1) ou afasta mantendo parado o ponto local (mx, my). */
  zoomEm(fator, mx, my) {
    this.cancelarCamera();
    const z2 = Math.max(Z_MIN, Math.min(Z_MAX, this.cam.z * fator));
    const k = z2 / this.cam.z;
    this.cam = { z: z2, x: mx - (mx - this.cam.x) * k, y: my - (my - this.cam.y) * k };
  }

  enquadrar() {
    this.cancelarCamera();
    this.cam = { z: 1, x: 0, y: 0 };
  }

  /** O dedo (ou os botões) assumiu a câmera: o jogo deixa de deslizar e de devolvê-la. */
  cancelarCamera() {
    this.camAnim = null;
    this.camAuto = false;
  }

  /**
   * Desliza a câmera o MÍNIMO para os espaços ficarem à vista, abaixo da faixa da etiqueta. `grupos` são os espaços
   * (em u) de cada ponta: se todos cabem juntos, mostra todos; senão, mostra por inteiro os de UMA ponta, a que pede
   * o menor deslize (os retos da outra ponta ficam à vista pelo enquadramento). O enquadramento automático também se
   * mexe: a conta usa o destino dele.
   */
  mostrarEspacos(grupos) {
    const todos = grupos.flat();
    if (!todos.length) return;
    const base = this.camAnim ?? this.cam;
    const f = this.alvo;
    const z = this.cam.z;
    const M = 10;
    const ajuste = (ini, tam, lo, hi) => {
      if (tam > hi - lo) return (lo + hi) / 2 - (ini + tam / 2);
      if (ini < lo) return lo - ini;
      if (ini + tam > hi) return hi - (ini + tam);
      return 0;
    };
    /** O deslize que traz `rects` à vista, e se eles cabem juntos na vista. */
    const deslize = (rects) => {
      const minX = Math.min(...rects.map((r) => r.x));
      const maxX = Math.max(...rects.map((r) => r.x + r.w));
      const minY = Math.min(...rects.map((r) => r.y));
      const maxY = Math.max(...rects.map((r) => r.y + r.h));
      const ux = base.x + z * (f.ox + minX * f.u);
      const uy = base.y + z * (f.oy + minY * f.u);
      const uw = z * (maxX - minX) * f.u;
      const uh = z * (maxY - minY) * f.u;
      return {
        dx: ajuste(ux, uw, M, MESA.w - M),
        dy: ajuste(uy, uh, TOPO_MESA, MESA.h - M),
        cabe: uw <= MESA.w - 2 * M && uh <= MESA.h - M - TOPO_MESA,
      };
    };
    let escolha = deslize(todos);
    if (!escolha.cabe && grupos.length > 1) {
      const porPonta = grupos.filter((g) => g.length).map((g) => deslize(g));
      porPonta.sort((a, b) => (Number(b.cabe) - Number(a.cabe)) || (Math.abs(a.dx) + Math.abs(a.dy)) - (Math.abs(b.dx) + Math.abs(b.dy)));
      escolha = porPonta[0];
    }
    if (Math.abs(escolha.dx) < 1 && Math.abs(escolha.dy) < 1) return;
    this.camAnim = { x: base.x + escolha.dx, y: base.y + escolha.dy };
    this.camAuto = true;
  }

  /** Devolve a câmera ao enquadramento, se foi o jogo que a deslocou (se foi o dedo, fica onde o dedo deixou). */
  voltarCamera() {
    if (!this.camAuto) return;
    this.camAnim = { x: 0, y: 0, volta: true };
  }

  get cameraLivre() {
    return this.cam.z === 1 && this.cam.x === 0 && this.cam.y === 0;
  }

  desenhar(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(0, 0, MESA.w, MESA.h, 14);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.clip();

    const folga = Math.max(1, this.u * this.cam.z * 0.035);
    for (const p of this.layout.pecas) {
      const r = this.rectTela(p.rect);
      const alfa = this.alfas.get(p.it) ?? 1;
      ctx.save();
      ctx.globalAlpha *= alfa;
      desenharPedra(ctx, r.x + folga, r.y + folga, r.w - 2 * folga, r.h - 2 * folga, p.a, p.b, { porValor: this.porValor });
      ctx.restore();
    }
    if (this.erroPonta && this.layout.fins) {
      const r = this.rectTela(this.layout.fins[this.erroPonta.lado].rect);
      ctx.save();
      ctx.strokeStyle = CORES.naoServe;
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(239, 68, 68, 0.7)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(r.x + folga, r.y + folga, r.w - 2 * folga, r.h - 2 * folga, 8);
      ctx.stroke();
      ctx.restore();
    }
    if (this.mostrarAlvos) {
      for (const a of this.layout.alvos) {
        const r = this.rectTela(a.rect);
        const mira = (this.mira && this.mira.lado === a.lado && this.mira.dir === a.dir)
          || (!this.mira && this.dicaAlvo && this.dicaAlvo.lado === a.lado && this.dicaAlvo.dir === a.dir);
        desenharEspaco(ctx, r.x + folga, r.y + folga, r.w - 2 * folga, r.h - 2 * folga, a.dir, { reto: a.reto, mira, setas: this.layout.pecas.length > 0 });
        if (!this.mira && this.dicaAlvo && this.dicaAlvo.lado === a.lado && this.dicaAlvo.dir === a.dir) this._anelDaDica(ctx, r);
      }
    }
    // A prévia: a pedra já no espaço, como vai ficar (verde serve, vermelho não serve).
    if (this.previa && this.mira) {
      const { s, ok } = this.previa;
      const fins = this.layout.fins;
      let r;
      let a = s.h[0];
      let b = s.h[1];
      if (fins) {
        const f = fins[this.mira.lado];
        const p = pecaNaDirecao(f.cx, f.cy, this.mira.dir);
        r = this.rectTela(p.rect);
        const ponta = this.mira.lado === 'D' ? this.pontas.D : this.pontas.E;
        // Giro manual: a pedra cai como está na mão (sem inverter); a metade que fica do lado da ponta é a que conta
        // (se não serve, a prévia fica vermelha: quem vira é o aluno).
        if (this.previa.girado !== undefined) {
          a = this.previa.girado ? s.h[1] : s.h[0];
          b = this.previa.girado ? s.h[0] : s.h[1];
        } else {
          const i = Math.max(0, indiceDaMetadeQueServe(s, ponta));
          const toca = s.h[i];
          const outra = s.h[1 - i];
          a = p.primeiraInterna ? toca : outra;
          b = p.primeiraInterna ? outra : toca;
        }
      } else {
        r = this.rectTela({ x: -1, y: -0.5, w: 2, h: 1 });
        if (this.previa.girado !== undefined) {
          a = this.previa.girado ? s.h[1] : s.h[0];
          b = this.previa.girado ? s.h[0] : s.h[1];
        }
      }
      ctx.save();
      ctx.globalAlpha *= 0.9;
      desenharPedra(ctx, r.x + folga, r.y + folga, r.w - 2 * folga, r.h - 2 * folga, a, b, { porValor: this.porValor, destaque: ok ? CORES.serve : CORES.naoServe });
      ctx.restore();
    }
    if (!this.layout.pecas.length && !this.monte && this.mostrarAlvos) {
      escrever(ctx, 'A MESA ESTÁ VAZIA', MESA.w / 2, this.oy + this.u * 1.6, 22, CORES.tintaSuave);
    }
    if (this.monte) {
      const h = MONTE.w * 2.06;
      const y = MESA.h / 2 - h / 2;
      for (let i = 2; i >= 0; i--) desenharPedraVirada(ctx, MONTE.x - MESA.x - i * 4, y + i * 4, MONTE.w, h);
    }
    ctx.restore();
  }
}

/** Uma pedra da mão da criança (deitada ou em pé, ver MAO_DEITADA), lado a lado. Toque = escolher; arrastar = levar até um espaço. */
class PedraMao extends Node {
  constructor(s, x, y, w, h, porValor, { girado = false, opacidade = 1, girarManual = false } = {}) {
    super({ x: x + w / 2, y, largura: w, altura: h, interativo: true, regX: w / 2 });
    this.s = s;
    this.w = w;
    this.h = h;
    this.porValor = porValor;
    this.levantada = false;
    this.selecionada = false;
    this.dica = false;
    this.tremor = 0;
    /** Relógio da animação da dica (a pedra pulsa e um dedo aponta para ela). */
    this.tDica = 0;
    /** A escala da pedra: a escolhida cresce (mais evidente no celular) e volta ao normal ao ser solta. */
    this.escala = 1;
    /** Giro manual: a metade de CIMA é a que a criança virou para encostar na ponta. */
    this.girado = girado;
    this.opacidade = opacidade;
    this.girarManual = girarManual;
    /** Giro visual de 360° (graus): 0 = de frente, 180 = de costas. */
    this.giroAnim = 0;
    /** Enquanto gira, a peça não aceita toque (a metade lógica troca no meio do giro). */
    this.girando = false;
  }

  /** Volta tremendo (a pedra não serve nessa ponta). */
  tremer() {
    this.tremor = 0.45;
  }

  atualizar(dt) {
    super.atualizar(dt);
    if (this.tremor > 0) this.tremor = Math.max(0, this.tremor - dt);
    if (this.dica) this.tDica += dt;
    const alvo = this.selecionada ? ESCALA_ESCOLHIDA : 1;
    this.escala += (alvo - this.escala) * Math.min(1, dt * 14);
    if (Math.abs(alvo - this.escala) < 0.002) this.escala = alvo;
  }

  desenhar(ctx) {
    // A dica (Fácil): a pedra sobe e desce, cresce um pouco e brilha em verde (o mesmo verde do espaço dela).
    const pulso = this.dica && !this.selecionada ? (Math.sin(this.tDica * 6) + 1) / 2 : 0;
    const sobe = this.selecionada ? -14 : this.dica ? -10 - pulso * 9 : 0;
    const dx = this.tremor > 0 ? Math.sin(this.tremor * 50) * 7 * (this.tremor / 0.45) : 0;
    const a = this.girado ? this.s.h[1] : this.s.h[0];
    const b = this.girado ? this.s.h[0] : this.s.h[1];
    ctx.save();
    if (this.levantada) ctx.globalAlpha *= 0.25;
    if (this.escala !== 1) {
      // cresce a partir da base, no meio: sobe para fora da faixa em vez de invadir as vizinhas
      const px = dx + this.w / 2;
      const py = this.h;
      ctx.translate(px, py);
      ctx.scale(this.escala, this.escala);
      ctx.translate(-px, -py);
    }
    ctx.globalAlpha *= this.opacidade;
    ctx.save();
    // Giro no sentido horário (pedido do humano, 14/12/2026): a pedra RODA no plano, 180° em volta do próprio centro,
    // como quem vira um dominó sobre a mesa. As metades trocam de lado e os desenhos/números ficam sempre de pé
    // (só a pedra gira; as metades percorrem o meio círculo sem virar de cabeça para baixo). No fim, a troca lógica
    // (girado) põe cada metade exatamente onde a animação a deixou: sem salto.
    const girando = this.giroAnim !== 0;
    if (pulso) {
      const cx = dx + this.w / 2;
      const cy = sobe + this.h / 2;
      ctx.translate(cx, cy);
      ctx.scale(1 + 0.07 * pulso, 1 + 0.07 * pulso);
      ctx.translate(-cx, -cy);
    }
    const estilo = {
      porValor: this.porValor,
      sombra: this.selecionada || !!pulso,
      destaque: this.selecionada ? 'rgba(255, 255, 255, 0.95)' : this.dica ? `rgba(124, 240, 162, ${0.55 + 0.45 * pulso})` : null,
    };
    if (!girando) {
      desenharPedra(ctx, dx, sobe, this.w, this.h, a, b, estilo);
    } else {
      const ang = (this.giroAnim * Math.PI) / 180;
      const deitada = this.w >= this.h;
      const cx = dx + this.w / 2;
      const cy = sobe + this.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.translate(-cx, -cy);
      desenharPedra(ctx, dx, sobe, this.w, this.h, a, b, { ...estilo, semMetades: true });
      ctx.restore();
      // as metades: o centro de cada uma gira com a pedra, mas o desenho não gira
      const esp = Math.max(2, (deitada ? this.w : this.h) / 2 * 0.07);
      const s = (deitada ? this.w : this.h) / 2;
      const m = (this.h - esp) / (deitada ? 1 : 2);
      const q = Math.min(deitada ? s : this.w, m);
      const centros = deitada
        ? [[dx + q / 2, sobe + q / 2], [dx + s + q / 2, sobe + q / 2]]
        : [[dx + q / 2, sobe + q / 2], [dx + q / 2, sobe + m + q / 2]];
      [a, b].forEach((h, i) => {
        const ox = centros[i][0] - cx;
        const oy = centros[i][1] - cy;
        // girado de 180° o centro cairia no espelho exato; a correção (ang/π) fecha a diferença do deslocamento vertical
        const px = cx + ox * Math.cos(ang) - oy * Math.sin(ang) + (deitada ? 0 : 2 * ox * (ang / Math.PI));
        const py = cy + ox * Math.sin(ang) + oy * Math.cos(ang) + (deitada ? 2 * oy * (ang / Math.PI) : 0);
        desenharMetade(ctx, h, px - q / 2, py - q / 2, q, this.porValor);
      });
    }
    ctx.restore();
    // O dedinho acima da pedra, apontando para ela e batendo de leve.
    if (this.dica && !this.selecionada && !this.girando) {
      desenharDedo(ctx, this.w / 2 + dx, sobe - 6 - pulso * 8, 56, 1, APONTA.baixo);
    }
    // A opção de girar só aparece na peça escolhida e some durante o giro (não polui a mão).
    if (this.selecionada && this.girarManual && !this.girando) desenharGirar(ctx, this.w - 7 + dx, 7 + sobe, 13);
    ctx.restore();
  }
}

/** Quanto a pedra escolhida cresce na mão (pedido do humano, 14/12/2026: mais evidente no celular). */
const ESCALA_ESCOLHIDA = 1.3;

/** A pedra que a criança está arrastando (acima do dedo, para o dedo não a esconder). */
class PedraNoAr extends Node {
  constructor(s, w, h, porValor, girado = false) {
    super({ largura: w, altura: h });
    this.s = s;
    this.w = w;
    this.h = h;
    this.porValor = porValor;
    this.girado = girado;
  }

  desenhar(ctx) {
    ctx.save();
    ctx.globalAlpha *= 0.92;
    const a = this.girado ? this.s.h[1] : this.s.h[0];
    const b = this.girado ? this.s.h[0] : this.s.h[1];
    desenharPedra(ctx, -this.w / 2, -this.h / 2, this.w, this.h, a, b, { porValor: this.porValor, sombra: true });
    ctx.restore();
  }
}

/**
 * Uma pedra voando (a distribuição e a jogada do computador), SEMPRE na proporção de uma pedra: o voo muda só o
 * tamanho (`comp`, o lado comprido) por igual e o giro (`rot`, graus), nunca a largura e a altura separadas — esticar
 * as duas com fatores diferentes deformava a pedra do computador ao ir de em pé (na mão dele) para deitada (na mesa).
 *   cx, cy   o centro
 *   deitada  a pedra é desenhada deitada (a à esquerda, b à direita) ou em pé (a em cima, b embaixo): é a posição
 *            em que ela vai POUSAR, para a face chegar sem texto de lado. Uma pedra deitada sai da mão em pé com
 *            rot = 90 e gira até 0 no ar.
 *   face     { a, b, porValor } depois que vira (senão, virada para baixo)
 */
class PedraVoando extends Node {
  constructor(cx, cy, comp, deitada = false, rot = 0) {
    super();
    this.cx = cx;
    this.cy = cy;
    this.comp = comp;
    this.deitada = deitada;
    this.rot = rot;
    this.face = null;
  }

  desenhar(ctx) {
    const comp = this.comp;
    const curto = comp / 2.06;
    const w = this.deitada ? comp : curto;
    const h = this.deitada ? curto * 1.03 : comp;
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate((this.rot * Math.PI) / 180);
    if (this.face) desenharPedra(ctx, -w / 2, -h / 2, w, h, this.face.a, this.face.b, { porValor: this.face.porValor, sombra: true });
    else desenharPedraVirada(ctx, -w / 2, -h / 2, w, h, { sombra: true });
    ctx.restore();
  }
}

/**
 * A mão do computador, no alto: pedras viradas (só dá para ver quantas são). Quando a rodada TRANCA, elas se
 * viram e ficam à mostra, para a criança contar as pedras que sobraram para o computador.
 */
class MaoComputador extends Node {
  constructor() {
    super();
    this.n = 0;
    /** As pedras de verdade, para desenhar a face depois da virada. */
    this.pedras = [];
    this.porValor = false;
    this.revelar = false;
    /** 0 → 1 durante a virada de 180° em torno do eixo vertical. */
    this.revelarAnim = 0;
    /** 0 → 1 enquanto as pedras crescem e descem até o tamanho de leitura (REVELADA). */
    this.ampliarAnim = 0;
    this._flip = null;
    this._cresce = null;
  }

  /** O canto da pedra `i` de um total `n`. */
  static posicao(i, n) {
    const largura = n * MAO_PC.w + (n - 1) * MAO_PC.gap;
    return { x: MAO_PC.cx - largura / 2 + i * (MAO_PC.w + MAO_PC.gap), y: MAO_PC.y };
  }

  /** O canto da pedra `i` de um total `n`, no tamanho de leitura (as pedras reveladas). */
  static posicaoRevelada(i, n) {
    const largura = n * REVELADA.w + (n - 1) * REVELADA.gap;
    return { x: MAO_PC.cx - largura / 2 + i * (REVELADA.w + REVELADA.gap), y: REVELADA.y };
  }

  /**
   * Vira as pedras para cima (fim de rodada trancada) e as AMPLIA: com 26 × 54 px as frações não se liam no celular
   * (pedido do humano, 04/12/2026). Elas crescem para REVELADA (64 × 132 px, ~2,5 vezes) enquanto viram.
   */
  revelarPedras(pedras, porValor) {
    this.pedras = pedras ?? [];
    this.porValor = !!porValor;
    this.revelar = true;
    this.revelarAnim = 0;
    this.ampliarAnim = 0;
    this._flip?.parar();
    this._cresce?.parar();
    this._flip = Tween.para(this, { revelarAnim: 1 }, 320, Easing.suaveSaida);
    this._cresce = Tween.para(this, { ampliarAnim: 1 }, 420, Easing.suaveSaida);
  }

  /** Esconde de novo, na rodada seguinte. */
  esconder() {
    this._flip?.parar();
    this._cresce?.parar();
    this._flip = null;
    this._cresce = null;
    this.revelar = false;
    this.revelarAnim = 0;
    this.ampliarAnim = 0;
  }

  desenhar(ctx) {
    const k = Math.max(0, Math.min(1, this.ampliarAnim));
    for (let i = 0; i < this.n; i++) {
      const p = MaoComputador.posicao(i, this.n);
      const pedra = this.pedras?.[i];
      if (!this.revelar || !pedra) {
        desenharPedraVirada(ctx, p.x, p.y, MAO_PC.w, MAO_PC.h);
        continue;
      }
      // Da posição pequena (na faixa) para a posição de leitura: x, y, largura e altura mudam JUNTOS e na mesma
      // proporção de pedra (26 × 54 → 64 × 132), então a pedra cresce sem deformar.
      const g = MaoComputador.posicaoRevelada(i, this.n);
      const x = p.x + (g.x - p.x) * k;
      const y = p.y + (g.y - p.y) * k;
      const w = MAO_PC.w + (REVELADA.w - MAO_PC.w) * k;
      const h = MAO_PC.h + (REVELADA.h - MAO_PC.h) * k;
      // A face de baixo aparece quando a pedra passa de lado (t = 0,5), como uma peça virando na mesa.
      const t = Math.max(0, Math.min(1, this.revelarAnim));
      const escala = Math.max(0.02, Math.abs(Math.cos(Math.PI * t)));
      const deCostas = t < 0.5;
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(escala, 1);
      if (deCostas) desenharPedraVirada(ctx, -w / 2, -h / 2, w, h, { sombra: true });
      else desenharPedra(ctx, -w / 2, -h / 2, w, h, pedra.h[0], pedra.h[1], { porValor: this.porValor, sombra: true });
      ctx.restore();
    }
  }
}

/** As estrelas das rodadas e o placar de pedras, no alto à esquerda. */
class Placar extends Node {
  constructor() {
    super();
    this.rodadas = 3;
    this.rodada = 1;
    this.resultados = [];
    this.c = 0;
    this.p = 0;
    this.vez = null;
  }

  desenhar(ctx) {
    const n = Math.max(this.rodadas, this.rodada);
    let x = ESTRELAS.x;
    for (let i = 0; i < n; i++) {
      const r = this.resultados[i];
      const estado = r === 'c' ? 'sua' : r === 'p' ? 'dele' : r === 'e' ? 'empate' : i === this.rodada - 1 ? 'atual' : 'vem';
      desenharEstrela(ctx, x, ESTRELAS.y, ESTRELAS.r, estado);
      x += ESTRELAS.passo;
    }
    // De quem é a vez. As pedras de cada um aparecem nas mãos (a do computador, viradas no alto): o número não se
    // repete em texto, para a faixa do alto não encostar na mão do computador.
    if (this.vez) escrever(ctx, this.vez === 'c' ? 'SUA VEZ' : 'VEZ DO COMPUTADOR', x - 6, ESTRELAS.y, 21, this.vez === 'c' ? CORES.ouro : CORES.computador, 'left');
  }
}

/** O retorno: uma etiqueta curta sobre o topo da mesa (neutro, bom ou erro). */
class Etiqueta extends Node {
  constructor() {
    super();
    this.texto = '';
    this.tipo = 'neutro';
    this.desce = false;
  }

  mostrar(texto, tipo = 'neutro') {
    this.texto = String(texto || '').toUpperCase();
    this.tipo = tipo;
  }

  desenhar(ctx) {
    if (!this.texto) return;
    ctx.font = `800 19px ${FONTE}`;
    const linhas = quebrarLinhas(ctx, this.texto, MESA.w - 160);
    const w = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 40;
    const h = 14 + linhas.length * 24;
    const cx = MESA.x + MESA.w / 2;
    const y = MESA.y + (this.desce ? 22 : 8);
    ctx.save();
    ctx.fillStyle = this.tipo === 'erro' ? CORES.erroFundo : this.tipo === 'bom' ? CORES.okFundo : CORES.etiqueta;
    ctx.strokeStyle = this.tipo === 'erro' ? 'rgba(239, 68, 68, 0.6)' : this.tipo === 'bom' ? 'rgba(34, 197, 94, 0.55)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    linhas.forEach((l, i) => escrever(ctx, l, cx, y + 19 + i * 24, 19, CORES.tinta));
  }
}

/** A barra de tempo do Difícil, no ALTO da mesa (pedido do humano, 03/12/2026). Anda devagar, sem piscar. */
class Relogio extends Node {
  constructor() {
    super();
    this.total = 30;
    this.resta = 30;
  }

  desenhar(ctx) {
    const x = MESA.x + 18;
    const w = MESA.w - 36;
    const y = MESA.y + 8;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, 8, 4);
    ctx.fill();
    ctx.fillStyle = CORES.ouro;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w * (this.resta / this.total)), 8, 4);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * O quadro sobre a mesa: quem começa a rodada (a comparação das carroças) ou o resultado da rodada. Cobre a tela
 * (absorve os toques, menos o HUD, que fica por cima) e tem um botão.
 */
/**
 * Só a pedra de cada ponta (a que vai receber a próxima) fica nítida; as de trás esmaecem. Antes eram as duas
 * mais próximas de cada ponta, e a vizinha da ponta ainda competia com ela (pedido do humano, 21/12/2026).
 */
const PEDRAS_EM_FOCO = 1;
const OPACIDADE_ANTIGA = 0.4;
/** Quanto tempo uma pedra que deixou de ser a da ponta continua nítida antes de esmaecer, em segundos. */
const ATRASO_ESMAECER = 2.5;

/**
 * A festa de quando a criança bate (14/12/2026): confete que sai de dois canhões embaixo e chove do alto.
 * Só canvas (retângulos que giram), sem imagem nem áudio; não pega toque; some sozinho. A `forca` (1 = rodada,
 * 2 = partida) muda a quantidade e a duração.
 */
class Confete extends Node {
  constructor(largura, altura) {
    super({ largura, altura });
    this.L = largura;
    this.A = altura;
    this.grao = [];
    this.chuva = 0;
    this.tempo = 0;
  }

  get ativo() {
    return this.grao.length > 0 || this.chuva > 0;
  }

  disparar(forca = 1) {
    const cores = [...PALETA_VALOR, CORES.ouro, '#FFFFFF'];
    const novo = (x, y, vx, vy, vida) => this.grao.push({
      x, y, vx, vy, vida, t: 0,
      cor: cores[Math.floor(Math.random() * cores.length)],
      w: 12 + Math.random() * 11,
      h: 7 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 9,
      fase: Math.random() * Math.PI * 2,
      vfase: 4 + Math.random() * 6,
    });
    const rajada = 70 * forca;
    for (let i = 0; i < rajada; i++) {
      // dois canhões nos cantos de baixo, apontando para o meio e para cima
      const esq = i % 2 === 0;
      const ang = (-90 + (esq ? 1 : -1) * (8 + Math.random() * 34)) * (Math.PI / 180);
      const v = 620 + Math.random() * 520;
      novo(esq ? 40 : this.L - 40, this.A - 20, Math.cos(ang) * v, Math.sin(ang) * v, 2.4 + Math.random() * 1.4);
    }
    this.chuva = 1.4 + 0.8 * (forca - 1);
    this.chuvaPorSeg = 80 * forca;
    this._resto = 0;
    this._novo = novo;
  }

  parar() {
    this.grao.length = 0;
    this.chuva = 0;
  }

  atualizar(dt) {
    super.atualizar(dt);
    if (this.chuva > 0) {
      this.chuva -= dt;
      this._resto += dt * this.chuvaPorSeg;
      while (this._resto >= 1) {
        this._resto -= 1;
        this._novo(Math.random() * this.L, -20, (Math.random() - 0.5) * 120, 60 + Math.random() * 120, 2.6 + Math.random() * 1.2);
      }
    }
    for (const g of this.grao) {
      g.t += dt;
      g.vy += 520 * dt; // gravidade
      g.vx *= Math.max(0, 1 - 1.4 * dt); // o ar freia o lado
      g.vy = Math.min(g.vy, 260 + (g.t < 0.6 ? 900 : 0)); // cai devagar, como papel
      g.x += (g.vx + Math.sin(g.t * 3 + g.fase) * 40) * dt;
      g.y += g.vy * dt;
      g.rot += g.vrot * dt;
    }
    this.grao = this.grao.filter((g) => g.t < g.vida && g.y < this.A + 30);
  }

  desenhar(ctx) {
    if (!this.grao.length) return;
    ctx.save();
    for (const g of this.grao) {
      const resto = g.vida - g.t;
      ctx.globalAlpha = Math.min(1, resto / 0.6);
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.rot);
      ctx.scale(1, Math.cos(g.t * g.vfase + g.fase)); // o papel vira no ar
      ctx.fillStyle = g.cor;
      ctx.fillRect(-g.w / 2, -g.h / 2, g.w, g.h);
      ctx.restore();
    }
    ctx.restore();
  }
}

class Quadro extends Node {
  constructor(cena) {
    super({ largura: 1280, altura: 720, interativo: true });
    this.visible = false;
    this.titulo = '';
    this.texto = '';
    this.tipo = 'neutro';
    /** A comparação de quem começa: { pc, pp, quem, sinal, soUm, porValor } (só no quadro do começo). */
    this.comparacao = null;
    this.botao = new Button({
      rotulo: 'COMEÇAR', variante: 'primario', largura: 300, altura: 76, tamanhoTexto: 28,
      cor: CORES.ouro, corTexto: CORES.ouroTexto, corBorda: '#B8860B', x: 640 - 150, y: 0,
      audio: cena.audio, somToque: cena.config.audio?.clique, aoTocar: () => this.aoTocar?.(),
    });
    this.adicionar(this.botao);
  }

  mostrar({ titulo, texto, tipo = 'neutro', comparacao = null, botao, aoTocar }) {
    this.titulo = String(titulo).toUpperCase();
    this.texto = String(texto).toUpperCase();
    this.tipo = tipo;
    this.comparacao = comparacao;
    this.botao.rotulo = String(botao).toUpperCase();
    this.aoTocar = () => { this.fechar(); aoTocar(); };
    this.visible = true;
    this.interativo = true;
    this.botao.definirHabilitado?.(true);
    this._medir = true;
  }

  fechar() {
    this.visible = false;
    this.interativo = false;
  }

  desenhar(ctx) {
    // o véu sobre a mesa
    ctx.save();
    ctx.fillStyle = 'rgba(4, 16, 12, 0.55)';
    ctx.beginPath();
    ctx.roundRect(MESA.x, MESA.y, MESA.w, MESA.h, 14);
    ctx.fill();
    ctx.restore();
    ctx.font = `700 21px ${FONTE}`;
    const linhas = quebrarLinhas(ctx, this.texto, 640);
    const temComp = !!this.comparacao;
    // título (84) + comparação (150) + texto + folga + botão (76) + margem de baixo
    const h = 84 + (temComp ? 150 : 0) + linhas.length * 30 + 36 + 76 + 28;
    const w = 760;
    const x = 640 - w / 2;
    const y = MESA.y + MESA.h / 2 - h / 2;
    ctx.save();
    ctx.fillStyle = CORES.painel;
    ctx.strokeStyle = this.tipo === 'bom' ? 'rgba(34, 197, 94, 0.7)' : this.tipo === 'ruim' ? 'rgba(124, 147, 184, 0.8)' : CORES.painelBorda;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    let cy = y + 44;
    escrever(ctx, this.titulo, 640, cy, 34, CORES.tinta);
    cy += 40;
    if (temComp) {
      const c = this.comparacao;
      const s = 56;
      const fig = (pedra, cx, ganha, nome, vazia) => {
        ctx.save();
        if (!ganha) ctx.globalAlpha *= 0.55;
        if (vazia) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx - s, cy, s * 2, s * 1.04, 10);
          ctx.stroke();
          ctx.setLineDash([]);
          escrever(ctx, 'SEM CARROÇA', cx, cy + s * 0.52, 15, CORES.tintaSuave);
        } else {
          desenharPedra(ctx, cx - s, cy, s * 2, s * 1.04, pedra.h[0], pedra.h[1], { porValor: c.porValor, destaque: ganha ? CORES.serve : null });
        }
        ctx.restore();
        escrever(ctx, nome, cx, cy + s * 1.04 + 22, 17, ganha ? CORES.tinta : CORES.tintaSuave);
      };
      fig(c.pc, 640 - 170, c.quem === 'c', 'VOCÊ', c.soUm && c.quem !== 'c');
      fig(c.pp, 640 + 170, c.quem === 'p', 'COMPUTADOR', c.soUm && c.quem !== 'p');
      if (c.sinal) escrever(ctx, c.sinal, 640, cy + s * 0.52, 48, CORES.tinta);
      cy += 150;
    }
    linhas.forEach((l, i) => escrever(ctx, l, 640, cy + 6 + i * 30, 21, CORES.tintaSuave, 'center', 700));
    cy += linhas.length * 30 + 36;
    // o botão (o Button do motor tem o canto em x - largura/2, y)
    this.botao.y = cy;
  }
}

// ---------------------------------------------------------------------------
// A cena
// ---------------------------------------------------------------------------

/**
 * A partida: 3 rodadas (até 2 extras no empate). Em cada rodada as pedras são distribuídas (7 para cada um, as
 * outras 14 ficam fora: SEM compra), alguém começa (Fácil: a criança; Médio e Difícil: a carroça de maior valor),
 * e cada um, na sua vez, põe uma pedra que tenha o valor de uma ponta, num espaço livre dela (a criança escolhe a
 * direção), ou passa. A rodada acaba quando alguém bate ou quando os dois passam seguidos (tranca); vence a rodada
 * quem tiver menos pedras na mão.
 *
 * **Erro** = soltar uma pedra num espaço de uma ponta cujo valor ela não tem (volta tremendo; a ponta fica vermelha
 * por um instante). **Acerto** = pedra encaixada. **A nota** (RE-02, `notaDaPartida`): sobre a meta de 7 pedras por
 * rodada combinada; vitória = pedras − erros; derrota = pedras.
 *
 * Todo o tempo passa por Tween (o `relogio`, nenhum setTimeout): pausa e ajuda congelam tudo; o relógio do Difícil
 * anda pelo `dt` da cena.
 */
export class GameScene extends Scene {
  aoEntrar() {
    this.estado = ESTADOS.JOGANDO;
    const { largura: L, config } = this;
    this.nivel = this.game.dados.nivel ?? config.niveis[0];
    this.regras = { rodadas: 3, maxExtras: 2, porMao: 7, cpuPensaMs: 1000, vooMs: 520, distribuirMs: 150, vooDistribuirMs: 420, ...config.regras };
    this.conjunto = CONJUNTOS[this.nivel.conjunto] ?? CONJUNTOS.facil;
    this.porValor = !!this.nivel.porValor;
    /** Giro manual: a criança vira a peça escolhida; as outras ficam esmaecidas. */
    this.girarManual = !!this.nivel.girarManual;
    this.giro = new Map();
    this.tempoVez = Number(this.nivel.tempo) || 0;
    this.meta = this.regras.porMao * this.regras.rodadas;
    this.placar = new ScoreSystem({ total: this.meta, nivel: this.nivel.id ?? 1, vidas: 0 });

    this.rodada = 0;
    this.resultados = [];
    this.erros = 0;
    this.stats = { pedras: 0, errosValor: 0, passes: 0, temposEsgotados: 0, dicas: 0, ampliou: 0, moveuCamera: 0, computadorComecou: 0 };
    this.fase = 'inicio';
    this.r = null;
    this._fimResolvido = false;
    this._arrasto = null;
    this.sel = null;
    this._pendente = null;
    this.tempoResta = 0;
    this.tempoAtivo = false;
    /** Ganchos de teste: as pedras da próxima rodada (lista de 28) e quem começa ('c' | 'p'). */
    this.pedrasDeTeste = null;

    this.adicionar(new Background({ largura: L, altura: this.altura, tema: config.tema ?? 'feltro', mostrarDecoracoes: false }));

    this.mesa = new Mesa();
    this.mesa.porValor = this.porValor;
    this.mesa.on('toque', (p) => this._tocarMesa(p));
    this.maoNo = new Node();
    // o fundo da mão, como no protótipo: uma faixa clara e discreta sobre o feltro
    const fundoMao = new Node();
    fundoMao.desenhar = (ctx) => {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(MAO.x, MAO.y, MAO.w, MAO.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    this.adicionar(fundoMao);
    this.maoPc = new MaoComputador();
    this.placarNo = new Placar();
    this.placarNo.rodadas = this.regras.rodadas;
    this.etiqueta = new Etiqueta();
    this.relogioNo = new Relogio();
    this.relogioNo.visible = false;
    this.relogioNo.total = this.tempoVez || 1;
    // (a mão do computador é adicionada depois do quadro, abaixo: ao crescer ela passa sobre a mesa e o véu do quadro)
    this.adicionar(this.mesa, this.placarNo, this.maoNo, this.relogioNo, this.etiqueta);

    const clique = config.audio?.clique;
    this.botaoPassar = new Button({
      rotulo: 'PASSAR', variante: 'primario', cor: CORES.ouro, corTexto: CORES.ouroTexto, corBorda: '#B8860B', largura: PASSAR.w, altura: PASSAR.h, tamanhoTexto: 28,
      x: PASSAR.x, y: PASSAR.y, audio: this.audio, somToque: clique, aoTocar: () => this._passarCrianca(),
    });
    // Visível só enquanto habilitado (nenhuma pedra encaixa): todos os `definirHabilitado` da cena passam por aqui.
    const habilitarPassar = this.botaoPassar.definirHabilitado.bind(this.botaoPassar);
    this.botaoPassar.definirHabilitado = (valor) => {
      habilitarPassar(valor);
      this.botaoPassar.visible = !!valor;
      return this.botaoPassar;
    };
    this.botaoPassar.definirHabilitado(false);
    this.adicionar(this.botaoPassar);

    // A câmera da mesa: − + e ⤢ (voltar ao enquadramento automático), no canto de baixo da mesa.
    const zb = (rotulo, i, aoTocar) => {
      const b = new Button({
        rotulo, variante: 'suave', largura: 60, altura: 60, tamanhoTexto: 30,
        x: MESA.x + MESA.w - 14 - (3 - i) * 68, y: MESA.y + MESA.h - 74,
        audio: this.audio, somToque: clique, aoTocar,
      });
      this.adicionar(b);
      return b;
    };
    zb('−', 0, () => { this.mesa.zoomEm(1 / 1.3, MESA.w / 2, MESA.h / 2); this.stats.ampliou++; });
    zb('+', 1, () => { this.mesa.zoomEm(1.3, MESA.w / 2, MESA.h / 2); this.stats.ampliou++; });
    this.botaoEnquadrar = zb('⤢', 2, () => this.mesa.enquadrar());

    /** As pedras no ar (arrasto, distribuição, jogada do computador) por cima da mesa e da mão. */
    this.camadaAr = new Node();
    this.adicionar(this.camadaAr);
    this.quadro = new Quadro(this);
    this.adicionar(this.quadro);
    /** A festa de quando a criança bate: por cima do quadro e do véu dele. */
    this.confete = new Confete(L, this.altura);
    this.adicionar(this.confete);
    // Por cima do quadro (e do véu dele), mas abaixo do HUD, da pausa e da ajuda.
    this.adicionar(this.maoPc);

    // ------------------------------------------------------------------- HUD
    this.adicionar(
      new IconButton({ icone: 'pausa', x: L - 272, y: 14, audio: this.audio, somToque: clique, corContorno: 'transparent', aoTocar: () => this.pausar() }),
      new IconButton({ icone: 'tutorial', x: L - 184, y: 14, audio: this.audio, somToque: clique, corContorno: 'transparent', aoTocar: () => this.pedirAjuda() }),
      new SoundToggle({ audio: this.audio, x: L - 96, y: 14, somToque: clique }),
    );

    // ----------------------------------------------------------- pausa/ajuda
    this.pausa = new PauseScreen({
      largura: L, altura: this.altura, audio: this.audio, config, mostrarSom: false,
      aoContinuar: () => { this.pausada = false; Tween.retomarTodos(); },
      aoReiniciar: () => this.irPara('jogando', { nivel: this.nivel }),
      aoSair: () => this.irPara('menu'),
    });
    this.adicionar(this.pausa);
    this.ajuda = new HelpScreen({ cena: this, aoFechar: () => { this.pausada = false; Tween.retomarTodos(); } });
    this.adicionar(this.ajuda);

    // -------------------------------------------------------------- arrasto
    this.aoDesmontar(this.input.on('arrastar', (p) => this._arrastar(p)));
    this.aoDesmontar(this.input.on('soltar', (p) => this._soltar(p)));
    this.aoDesmontar(this.input.on('cancelar', () => this._devolverArrasto()));

    this._ligarCamera();

    // --------------------------------------------------------------- guarda
    this.relogio = new Node();
    this.adicionar(this.relogio);
    this.guarda = new Watchdog({
      nome: 'jogada do dominó',
      ocupado: () => this.fase === 'cpu' && !this.pausada && !this._fimResolvido,
      vivo: () => Tween.temAtivo(this.relogio) || this.camadaAr.filhos.length > 0,
      graca: 0.6,
      limite: 14,
      aoTravar: () => this._destravar(),
    });

    this._proximaRodada();
  }

  // ----------------------------------------------------------------- narração

  _falar(id, texto) {
    this.audio?.calar();
    this.audio?.falar(id, { texto });
  }

  _efeito(chave) {
    const id = this.config.audio?.[chave];
    if (id) this.audio?.efeito(id);
  }

  // -------------------------------------------------------------------- tempo

  /** Espera `ms` no `relogio` e chama `fn`. Guarda o passo pendente para o cão de guarda. */
  _depois(ms, fn) {
    const passo = () => {
      if (this._pendente !== passo) return;
      this._pendente = null;
      fn();
    };
    this._pendente = passo;
    Tween.de(this.relogio).esperar(ms).chamar(passo);
  }

  _destravar() {
    const p = this._pendente;
    if (p) { Tween.removerDe(this.relogio); p(); }
  }

  // -------------------------------------------------------------- a câmera

  /**
   * Ampliar e mover a mesa (pedido do humano, 03/12/2026). No computador: a roda do mouse amplia no ponto do
   * cursor e arrastar o fundo da mesa move. No celular: pinça com dois dedos e um dedo no fundo da mesa move.
   * Os gestos vêm direto dos eventos do canvas (como o hover da Roleta): o Input do motor é de um dedo por vez, e
   * a pinça precisa dos dois. O arrasto de PEDRA continua no Input do motor (começa na mão, nunca na mesa).
   */
  _ligarCamera() {
    const canvas = this.stage?.canvas;
    if (!canvas) return;
    const toques = new Map();
    let gesto = null;
    this._moveuCamera = false;
    const logico = (e) => this.stage.telaParaLogico(e.clientX, e.clientY);
    const local = (p) => ({ x: p.x - MESA.x, y: p.y - MESA.y });
    const iniciar = () => {
      const pts = [...toques.values()];
      if (pts.length === 1) {
        gesto = { tipo: 'mover', x0: pts[0].x, y0: pts[0].y, cx: this.mesa.cam.x, cy: this.mesa.cam.y };
      } else if (pts.length >= 2) {
        const a = local(pts[0]);
        const b = local(pts[1]);
        const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const cam = this.mesa.cam;
        this.mesa.cancelarCamera();
        gesto = { tipo: 'pinca', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: cam.z, wx: (meio.x - cam.x) / cam.z, wy: (meio.y - cam.y) / cam.z };
        this._moveuCamera = true;
      }
    };
    const livre = () => !this.pausada && !this.quadro.visible && !this._arrasto;
    const aoApertar = (e) => {
      const p = logico(e);
      if (!livre() || !dentro(p, MESA)) return;
      if (toques.size === 0) this._moveuCamera = false;
      toques.set(e.pointerId, p);
      iniciar();
    };
    const aoMover = (e) => {
      if (!toques.has(e.pointerId)) return;
      const p = logico(e);
      toques.set(e.pointerId, p);
      if (!gesto || this._arrasto) return;
      if (gesto.tipo === 'mover') {
        const dx = p.x - gesto.x0;
        const dy = p.y - gesto.y0;
        if (!this._moveuCamera && Math.hypot(dx, dy) > LIMIAR_CAMERA) { this._moveuCamera = true; this.stats.moveuCamera++; this.mesa.cancelarCamera(); }
        if (this._moveuCamera) this.mesa.cam = { ...this.mesa.cam, x: gesto.cx + dx, y: gesto.cy + dy };
      } else {
        const pts = [...toques.values()];
        const a = local(pts[0]);
        const b = local(pts[1]);
        const meio = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const z = Math.max(Z_MIN, Math.min(Z_MAX, gesto.z0 * Math.hypot(a.x - b.x, a.y - b.y) / gesto.d0));
        this.mesa.cam = { z, x: meio.x - gesto.wx * z, y: meio.y - gesto.wy * z };
      }
    };
    const aoSoltar = (e) => {
      if (!toques.has(e.pointerId)) return;
      toques.delete(e.pointerId);
      if (toques.size) iniciar(); else gesto = null;
    };
    const aoRodar = (e) => {
      const p = logico(e);
      if (!livre() || !dentro(p, MESA)) return;
      e.preventDefault();
      const l = local(p);
      this.mesa.zoomEm(Math.exp(-e.deltaY * 0.0015), l.x, l.y);
      this.stats.ampliou++;
    };
    canvas.addEventListener('pointerdown', aoApertar);
    window.addEventListener('pointermove', aoMover);
    window.addEventListener('pointerup', aoSoltar);
    window.addEventListener('pointercancel', aoSoltar);
    canvas.addEventListener('wheel', aoRodar, { passive: false });
    this.aoDesmontar(() => {
      canvas.removeEventListener('pointerdown', aoApertar);
      window.removeEventListener('pointermove', aoMover);
      window.removeEventListener('pointerup', aoSoltar);
      window.removeEventListener('pointercancel', aoSoltar);
      canvas.removeEventListener('wheel', aoRodar);
    });
  }

  // ------------------------------------------------------------------ a mão

  /**
   * As posições das pedras da mão, numa fileira só, centradas. Deitadas (MAO_DEITADA): 2:1, o tamanho é o de 7 pedras
   * na faixa e não muda enquanto a mão esvazia. Em pé: cada uma cabe na altura da faixa.
   */
  _posicoesMao(n) {
    const vao = 10;
    if (MAO_DEITADA) {
      const nRef = Math.max(n, this.regras.porMao);
      const w = (MAO.w - 30 - vao * (nRef - 1)) / nRef;
      const h = (w / 2) * 1.07; // cada metade é um quadrado de lado w/2, mais a espessura escura embaixo
      const largura = n * w + (n - 1) * vao;
      const x0 = MAO.x + MAO.w / 2 - largura / 2;
      const y = MAO.y + (MAO.h - h) / 2 + 6; // um pouco abaixo do meio: a pedra escolhida sobe 14 px
      return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + vao), y, w, h }));
    }
    const altoUtil = MAO.h - 22;
    const w = Math.min(altoUtil / 2.06, (MAO.w - 30 - vao * (n - 1)) / n);
    const h = w * 2.06;
    const largura = n * w + (n - 1) * vao;
    const x0 = MAO.x + MAO.w / 2 - largura / 2;
    const y = MAO.y + (MAO.h - h) / 2 + 4;
    return Array.from({ length: n }, (_, i) => ({ x: x0 + i * (w + vao), y, w, h }));
  }

  /** Remonta a mão da criança (depois de toda mudança nela). */
  _montarMao() {
    const r = this.r;
    this.maoNo.removerTodos();
    if (!r) return;
    const n = Math.max(r.mao.length, this.fase === 'distribuindo' ? this.regras.porMao : 1);
    const pos = this._posicoesMao(n);
    // A dica do Fácil (3 tentativas): UMA combinação, a pedra levantada e o espaço dela em destaque.
    const jogaveis = r.dica ? new Set([r.dica.s]) : null;
    this.mesa.dicaAlvo = r.dica ? { lado: r.dica.lado, dir: r.dica.dir } : null;
    r.mao.forEach((s, i) => {
      const { x, y, w, h } = pos[i];
      const no = new PedraMao(s, x, y, w, h, this.porValor, {
        girado: this._girado(s),
        opacidade: this.sel && this.sel !== s ? 0.45 : 1,
        girarManual: this.girarManual,
      });
      no.selecionada = this.sel === s;
      no.dica = !!jogaveis?.has(s);
      no.on('apertar', (p) => this._pegar(no, p));
      this.maoNo.adicionar(no);
    });
    this.maoNo.filhos.sort((a, b) => (a.selecionada ? 1 : 0) - (b.selecionada ? 1 : 0));
  }

  /** O giro manual da pedra `s` (0 = h[0] à esquerda, 1 = h[1] à esquerda). Fora do modo manual, é sempre 0. */
  _girado(s) {
    return this.girarManual && this.giro.get(s.id) === 1;
  }

  /** Atualiza foco/seleção/opacidade/giro das pedras já montadas, sem recriar a mão (preserva as animações). */
  _atualizarFoco() {
    this.maoNo.filhos.forEach((n) => {
      n.selecionada = n.s === this.sel;
      n.opacidade = this.sel && this.sel !== n.s ? 0.45 : 1;
      // A peça que está girando troca a metade desenhada no meio do giro (quando está de lado), não agora.
      if (!n.girando) n.girado = this._girado(n.s);
    });
    // a escolhida é desenhada por último: ao crescer, fica por cima das vizinhas
    this.maoNo.filhos.sort((a, b) => (a.selecionada ? 1 : 0) - (b.selecionada ? 1 : 0));
  }

  /** Vira a pedra escolhida 360° (a metade de cima passa a ser a de baixo). */
  _girar(s) {
    if (!this.girarManual) return;
    const no = this._noDaPedra(s);
    if (!no || no.girando) return;
    Tween.removerDe(no);
    // O estado lógico vale já: a criança pode tocar num espaço durante o giro e a metade escolhida é a nova.
    this.giro.set(s.id, this._girado(s) ? 0 : 1);
    no.giroAnim = 0;
    no.girando = true;
    // A pedra roda 180° no sentido horário (a troca desenhada acontece no fim, quando a posição coincide).
    Tween.de(no)
      .entao({ giroAnim: 90 }, 170, Easing.suaveEntrada)
      .entao({ giroAnim: 180 }, 170, Easing.suaveSaida)
      .chamar(() => {
        no.giroAnim = 0;
        no.girando = false;
        if (this.maoNo && no.pai === this.maoNo) no.girado = this._girado(s);
      });
    this.etiqueta.mostrar('Peça virada. Toque num espaço para encaixar.');
  }

  /** A pedra `s` serve na ponta `lado`? Basta uma das metades ter o valor da ponta (o giro é preferência). */
  _serveNaPonta(s, lado) {
    if (!this.r.cadeia.length) return true;
    return serveNaPonta(s, this.r.cadeia, lado);
  }

  /**
   * A pedra cai no espaço como está na mão: a 1ª metade (esquerda; em cima se vertical) fica no começo do desenho.
   * Devolve o índice da metade que fica do lado da ponta (a que a criança está oferecendo).
   */
  _indiceQueEncosta(s, lado, dir) {
    const g = this._girado(s) ? 1 : 0;
    if (!this.r.cadeia.length) return g;
    const f = this._layout.fins?.[lado];
    if (!f) return g;
    return pecaNaDirecao(f.cx, f.cy, dir).primeiraInterna ? g : 1 - g;
  }

  /** A metade que fica do lado da ponta tem o valor dela? (mesa vazia: sempre) */
  _encostaCerto(s, lado, dir) {
    const cadeia = this.r.cadeia;
    if (!cadeia.length) return true;
    if (!this.girarManual) return serveNaPonta(s, cadeia, lado);
    const ponta = lado === 'D' ? pontaDir(cadeia) : pontaEsq(cadeia);
    return indiceDaMetadeQueServe(s, ponta, this._indiceQueEncosta(s, lado, dir)) >= 0;
  }

  /**
   * Mais uma tentativa errada. No Fácil, na 3ª seguida (dicaApos) o jogo mostra UMA combinação que serve: a pedra
   * levantada e o espaço dela em destaque. Devolve true quando a dica acabou de aparecer.
   */
  _contarTentativa() {
    const r = this.r;
    r.errosSeg += 1;
    if (!(this.nivel.dicaApos > 0 && r.errosSeg >= this.nivel.dicaApos && !r.dica)) return false;
    const jogadas = lances(r.mao, r.cadeia, this._layout);
    if (!jogadas.length) return false;
    const j = jogadas[0];
    const ponta = j.lado === 'D' ? pontaDir(r.cadeia) : pontaEsq(r.cadeia);
    r.dica = { s: j.s, lado: j.lado, dir: j.dirs.includes(j.reto) ? j.reto : j.dirs[0], ponta };
    this.stats.dicas += 1;
    return true;
  }

  _textoDaDica() {
    const d = this.r.dica;
    return `Esta pedra encaixa neste espaço: a metade ${rotulo(d.ponta)} fica junto da ponta. Vire a pedra se precisar.`;
  }

  _noDaPedra(s) {
    return this.maoNo.filhos.find((n) => n.s === s);
  }

  // ------------------------------------------------------------------ rodada

  get _layout() {
    return this.mesa.layout;
  }

  _atualizarMesa(imediato = false) {
    const r = this.r;
    this.mesa.definirLayout(layoutMesa(r.cadeia, r.esq), imediato, r.cadeia);
    this.mesa.pontas = r.cadeia.length ? { E: pontaEsq(r.cadeia), D: pontaDir(r.cadeia) } : null;
    this.mesa.voltarCamera();
  }

  _atualizarPlacar() {
    this.placarNo.rodada = this.rodada;
    this.placarNo.resultados = this.resultados.slice();
    this.placarNo.c = this.r?.mao.length ?? 0;
    this.placarNo.p = this.r?.maoP.length ?? 0;
    this.placarNo.vez = this.r?.fim ? null : this.r?.vez ?? null;
    this.maoPc.n = this.r?.maoP.length ?? 0;
    this.maoPc.pedras = this.r?.maoP ?? [];
    this.maoPc.porValor = this.porValor;
  }

  /** Uma rodada nova: a mesa vazia, as pedras embaralhadas e distribuídas uma a uma. */
  _proximaRodada() {
    this.confete?.parar();
    if (this._fimResolvido) return;
    this.rodada += 1;
    this.mesa.enquadrar();
    this.sel = null;
    this.giro.clear();
    this.maoPc.esconder();
    const pedras = this.pedrasDeTeste?.shift?.() ?? criarPedras(this.conjunto);
    this.r = { cadeia: [], esq: 0, mao: [], maoP: [], vez: null, passes: 0, fim: false, errosSeg: 0, dica: false };
    this.fase = 'distribuindo';
    this.mesa.mostrarAlvos = false;
    this.mesa.monte = true;
    this._atualizarMesa(true);
    this._ligarRelogio(false);
    this.botaoPassar.definirHabilitado(false);
    const extra = this.rodada > this.regras.rodadas;
    this.etiqueta.mostrar(`${extra ? 'Rodada extra' : `Rodada ${this.rodada}`}: distribuindo 7 pedras para cada um…`);
    this._atualizarPlacar();
    this._montarMao();
    this._distribuir(pedras.slice(0, this.regras.porMao * 2), 0);
  }

  /** A distribuição: cada pedra sai do monte, voa até o lugar dela e, na mão da criança, vira de face para cima. */
  _distribuir(fila, i) {
    if (this._fimResolvido) return;
    const r = this.r;
    if (i >= fila.length) {
      this._depois(this.regras.vooDistribuirMs + 120, () => {
        this.mesa.monte = false;
        this._decidirQuemComeca();
      });
      return;
    }
    const s = fila[i];
    const paraMim = i % 2 === 0;
    const hMonte = MONTE.w * 2.06;
    // A pedra do monte está em pé; se vai para uma mão deitada, gira 90° no ar até pousar (o tamanho muda por igual).
    const giraNoAr = paraMim && MAO_DEITADA;
    const voa = new PedraVoando(MONTE.x + MONTE.w / 2, MESA.y + MESA.h / 2, hMonte, giraNoAr, giraNoAr ? 90 : 0);
    this.camadaAr.adicionar(voa);
    // as posições de destino seguem a ordem de chegada: a k-ésima pedra de cada um vai para o k-ésimo lugar
    const k = Math.floor(i / 2);
    let destino;
    if (paraMim) destino = this._posicoesMao(this.regras.porMao)[k];
    else {
      const p = MaoComputador.posicao(k, this.regras.porMao);
      destino = { x: p.x, y: p.y, w: MAO_PC.w, h: MAO_PC.h };
    }
    Tween.de(voa).entao({ cx: destino.x + destino.w / 2, cy: destino.y + destino.h / 2, comp: giraNoAr ? destino.w : destino.h, rot: 0 }, this.regras.vooDistribuirMs, Easing.suaveSaida).chamar(() => {
      voa.removerDoPai();
      if (this._fimResolvido || this.r !== r) return;
      if (paraMim) {
        r.mao.push(s);
        this._montarMao();
        // a pedra "vira" ao chegar: estreita até quase sumir e volta de face para cima
        const no = this._noDaPedra(s);
        if (no) { no.scaleX = 0.05; Tween.para(no, { scaleX: 1 }, 200, Easing.suaveSaida); }
      } else {
        r.maoP.push(s);
      }
      this._efeito('pouso');
      this._atualizarPlacar();
    });
    Tween.de(this.relogio).esperar(this.regras.distribuirMs).chamar(() => this._distribuir(fila, i + 1));
  }

  /** Quem começa: no Fácil, a criança; no Médio e no Difícil, a carroça de maior valor, com a comparação na tela. */
  _decidirQuemComeca() {
    if (this._fimResolvido) return;
    const r = this.r;
    this.fase = 'quadro';
    this._montarMao();
    const q = quemComeca(r.mao, r.maoP, { sempreCrianca: !this.nivel.comecaPorComparacao });
    if (q.motivo === 'facil') { this._comecar('c', null); return; }
    let titulo;
    let texto;
    let sinal = '';
    if (q.quem === 'c') {
      // Quem começa abre com a pedra que decidiu a comparação, mas o jogo NÃO diz qual é: achar a maior carroça (ou a
      // maior fração) da própria mão é a atividade (pedido do humano, 21/12/2026). A comparação com a pedra do
      // computador só aparece quando é ele quem começa.
      const semCarroca = q.motivo === 'maiorFracao';
      titulo = q.motivo === 'soUmTem' ? 'Quem tem carroça começa'
        : semCarroca ? 'Ninguém tem carroça: a maior fração começa' : 'A maior carroça começa';
      texto = q.motivo === 'soUmTem' ? 'Só você tem carroça: você começa. Comece com a sua maior carroça.'
        : q.empate ? 'As duas valem o mesmo: você começa. Comece com a pedra de maior fração da sua mão.'
          : semCarroca ? 'A maior fração está com você: você começa. Procure-a na sua mão.'
            : 'A maior carroça está com você: você começa. Procure-a na sua mão.';
      this.etiqueta.mostrar('');
      this.quadro.mostrar({ titulo, texto, botao: 'Começar', aoTocar: () => this._comecar('c', null, true) });
      return;
    }
    if (q.motivo === 'soUmTem') {
      titulo = 'Quem tem carroça começa';
      texto = q.quem === 'c' ? `Só você tem carroça (${rotulo(q.mc)}): você começa.` : `Só o computador tem carroça (${rotulo(q.mp)}): ele começa.`;
    } else {
      titulo = q.motivo === 'maiorCarroca' ? 'A maior carroça começa' : 'Ninguém tem carroça: a maior fração começa';
      const maior = q.quem === 'c' ? q.mc : q.mp;
      const menor = q.quem === 'c' ? q.mp : q.mc;
      texto = q.empate ? 'As duas valem o mesmo: você começa.' : `${rotulo(maior)} é maior que ${rotulo(menor)}: ${q.quem === 'c' ? 'você começa.' : 'o computador começa.'}`;
      sinal = q.empate ? '=' : q.quem === 'c' ? '>' : '<';
    }
    this.etiqueta.mostrar('');
    this.quadro.mostrar({
      titulo, texto, botao: 'Começar',
      comparacao: { pc: q.pc.s, pp: q.pp.s, quem: q.quem, sinal, soUm: q.motivo === 'soUmTem', porValor: this.porValor },
      aoTocar: () => this._comecar(q.quem, q.quem === 'p' ? q.pp.s : null),
    });
  }

  /** `obrigatoria`: a criança começa por comparação e a 1ª pedra tem de ser a da comparação (`abreCerto`). */
  _comecar(quem, abertura, obrigatoria = false) {
    if (this._fimResolvido) return;
    this.aberturaObrigatoria = obrigatoria;
    if (quem === 'c') { this._vezCrianca(); return; }
    this.stats.computadorComecou++;
    this.r.vez = 'p';
    this.fase = 'cpu';
    this._atualizarPlacar();
    this.etiqueta.mostrar('O computador começa…');
    this._depois(this.regras.cpuPensaMs, () => this._jogarComputador(abertura, 'D', undefined));
  }

  // ----------------------------------------------------------- vez da criança

  _vezCrianca() {
    if (this._fimResolvido || this.r.fim) return;
    const r = this.r;
    r.vez = 'c';
    this.fase = 'crianca';
    this.mesa.mostrarAlvos = true;
    this._atualizarPlacar();
    this._montarMao();
    const temJogada = lances(r.mao, r.cadeia, this._layout).length > 0;
    this.botaoPassar.definirHabilitado(!temJogada);
    if (!r.cadeia.length) {
      this.etiqueta.mostrar(this.girarManual ? 'Sua vez: toque numa pedra e vire-a para encaixar no meio da mesa.' : 'Sua vez: arraste uma pedra para o meio da mesa.');
    } else if (!temJogada) {
      this.etiqueta.mostrar('Nenhuma pedra encaixa nas pontas. Toque em PASSAR.');
    } else {
      this.etiqueta.mostrar(this.girarManual ? 'Sua vez: toque numa pedra, vire-a e toque num espaço da ponta.' : 'Sua vez: arraste uma pedra até um espaço de uma ponta.');
    }
    this._falar('suaVez', 'Sua vez!');
    this._ligarRelogio(true);
  }

  _ligarRelogio(ligar) {
    this.tempoAtivo = ligar && this.tempoVez > 0;
    this.relogioNo.visible = this.tempoAtivo;
    this.etiqueta.desce = this.tempoAtivo;
    if (this.tempoAtivo) {
      this.tempoResta = this.tempoVez;
      this.relogioNo.resta = this.tempoResta;
    }
  }

  _podeJogar() {
    return !this.pausada && this.fase === 'crianca' && !this._fimResolvido && !this.r.fim;
  }

  /** Tocar na mesa: com uma pedra escolhida na mão, um espaço recebe a pedra (a alternativa ao arrasto). */
  _tocarMesa(p) {
    if (this._moveuCamera || !this._podeJogar()) return;
    const alvo = this.mesa.alvoSob(p.x, p.y);
    if (!alvo) return;
    if (!this.sel) { this.etiqueta.mostrar('Primeiro escolha uma pedra da sua mão.'); return; }
    this._tentar(this.sel, alvo.lado, alvo.dir);
  }

  /**
   * A criança soltou a pedra `s` no espaço (lado, dir). Só encaixa se ela tiver uma metade com o valor da ponta;
   * aí o jogo a põe na direção do espaço, com a metade escolhida (no giro manual) encostada.
   */
  _tentar(s, lado, dir) {
    if (!this._podeJogar()) return;
    const r = this.r;
    if (!r.cadeia.length && this.aberturaObrigatoria && !abreCerto(r.mao, s)) {
      // A abertura é da pedra da comparação. Não conta erro, e o jogo não diz qual é: a criança procura.
      const temCarroca = pedraDeAbertura(r.mao).carroca;
      this.sel = null;
      this._efeito('erro');
      this._montarMao();
      this._noDaPedra(s)?.tremer();
      this.etiqueta.mostrar(
        temCarroca ? 'Essa não é a maior carroça da sua mão. Procure a carroça de maior valor.'
          : 'Essa não tem a maior fração da sua mão. Procure a pedra de maior fração.',
        'erro',
      );
      return;
    }
    if (r.cadeia.length && !this._serveNaPonta(s, lado)) {
      const ponta = lado === 'D' ? pontaDir(r.cadeia) : pontaEsq(r.cadeia);
      this.erros += 1;
      this.stats.errosValor += 1;
      this.sel = null;
      this.mesa.erroPonta = { lado, t: 0.9 };
      this._efeito('erro');
      const dicaAgora = this._contarTentativa();
      this._montarMao();
      this._noDaPedra(s)?.tremer();
      this.etiqueta.mostrar(
        dicaAgora ? this._textoDaDica()
          : `A ponta vale ${rotulo(ponta)} e essa pedra não tem esse valor.${this.conjunto.equiv ? ' Lembre: 1/2, 2/4 e 3/6 valem o mesmo.' : ''}`,
        'erro',
      );
      return;
    }
    if (r.cadeia.length && !direcoesLivres(this._layout, lado).includes(dir)) return;
    if (!this._encostaCerto(s, lado, dir)) {
      // tem o valor, mas a metade que encosta é a outra: quem vira a pedra é a criança
      this.mesa.erroPonta = { lado, t: 0.9 };
      this._efeito('erro');
      const dicaAgora = this._contarTentativa();
      if (dicaAgora) this._montarMao();
      this._noDaPedra(s)?.tremer();
      this.etiqueta.mostrar(dicaAgora ? this._textoDaDica() : 'A metade que encosta não vale o mesmo da ponta. Vire a pedra (toque nela) e tente de novo.', 'erro');
      return;
    }
    const escolha = this.girarManual ? this._indiceQueEncosta(s, lado, dir) : undefined;
    const res = colocar(r.cadeia, r.esq, s, lado, r.cadeia.length ? dir : undefined, escolha);
    r.cadeia = res.cadeia;
    r.esq = res.esq;
    r.mao = r.mao.filter((x) => x !== s);
    r.passes = 0;
    r.errosSeg = 0;
    r.dica = false;
    this.sel = null;
    this.stats.pedras += 1;
    this.placar.acertar?.();
    this._efeito('pouso');
    this._ligarRelogio(false);
    this.botaoPassar.definirHabilitado(false);
    this._atualizarMesa();
    this._montarMao();
    this._atualizarPlacar();
    if (!r.mao.length) { this._fimDaRodada('c', 'Você bateu!'); return; }
    this.etiqueta.mostrar('Boa! Vez do computador…', 'bom');
    this._vezComputador();
  }

  _passarCrianca() {
    if (!this._podeJogar()) return;
    if (lances(this.r.mao, this.r.cadeia, this._layout).length) return; // só passa quem não tem jogada
    this.stats.passes += 1;
    this._passar('c', 'Você passou.');
  }

  /** Quem passou: se o outro também tinha passado, a rodada tranca. */
  _passar(quem, texto) {
    const r = this.r;
    r.passes += 1;
    this._ligarRelogio(false);
    this.botaoPassar.definirHabilitado(false);
    this.sel = null;
    this.mesa.voltarCamera();
    this._montarMao();
    if (r.passes >= 2) { this._trancou(); return; }
    this.etiqueta.mostrar(texto);
    if (quem === 'c') this._vezComputador();
    else this._depois(900, () => this._vezCrianca());
  }

  // ------------------------------------------------------------------ arrasto

  _pegar(no, p) {
    if (!this._podeJogar() || this._arrasto || no.girando) return;
    this._arrasto = { no, x0: p.x, y0: p.y, peca: null };
  }

  _arrastar(p) {
    const a = this._arrasto;
    if (!a || this.pausada) return;
    if (!a.peca) {
      if (Math.hypot(p.x - a.x0, p.y - a.y0) < LIMIAR_ARRASTO) return;
      a.peca = new PedraNoAr(a.no.s, a.no.w, a.no.h, this.porValor, this._girado(a.no.s));
      a.no.levantada = true;
      this.sel = null;
      this.maoNo.filhos.forEach((n) => { n.selecionada = false; });
      this.camadaAr.adicionar(a.peca);
      this._deslizarParaPedra(a.no.s);
    }
    a.peca.x = p.x;
    a.peca.y = p.y - 30;
    const mira = this.mesa.alvoSob(a.peca.x, a.peca.y) ?? this.mesa.alvoSob(p.x, p.y);
    this.mesa.mira = mira;
    this.mesa.previa = mira
      ? {
        s: a.no.s,
        ok: this._encostaCerto(a.no.s, mira.lado, mira.dir),
        girado: this.girarManual ? (this._girado(a.no.s) ? 1 : 0) : undefined,
      }
      : null;
  }

  _soltar() {
    const a = this._arrasto;
    if (!a) return;
    this._arrasto = null;
    const mira = this.mesa.mira;
    this.mesa.mira = null;
    this.mesa.previa = null;
    if (!a.peca) {
      // sem arrasto, é um toque: escolhe a pedra; no giro manual, tocar de novo na escolhida a vira
      a.no.levantada = false;
      if (!this._podeJogar()) return;
      if (this.girarManual && this.sel === a.no.s) { this._girar(a.no.s); return; }
      this.sel = this.sel === a.no.s ? null : a.no.s;
      this._atualizarFoco();
      if (this.sel) this._deslizarParaPedra(this.sel);
      else this.mesa.voltarCamera();
      if (this.sel && this.girarManual) this.etiqueta.mostrar('Peça escolhida. Toque nela para virar ou num espaço para encaixar.');
      else if (this.sel && this.r.cadeia.length) this.etiqueta.mostrar('Agora toque num espaço de uma ponta.');
      return;
    }
    a.peca.removerDoPai();
    a.no.levantada = false;
    if (!mira || !this._podeJogar()) return; // soltou fora dos espaços: volta, sem erro
    this._tentar(a.no.s, mira.lado, mira.dir);
  }

  _devolverArrasto() {
    const a = this._arrasto;
    if (!a) return;
    this._arrasto = null;
    this.mesa.mira = null;
    this.mesa.previa = null;
    a.peca?.removerDoPai();
    a.no.levantada = false;
    this.mesa.voltarCamera();
  }

  /** Desliza a câmera para mostrar os espaços onde a pedra `s` encaixa (os de curva podem estar fora da vista). */
  _deslizarParaPedra(s) {
    const r = this.r;
    if (!r || !r.cadeia.length) return;
    const layout = this._layout;
    const grupos = { E: [], D: [] };
    for (const l of lances(r.mao, r.cadeia, layout)) {
      if (l.s !== s) continue;
      for (const a of layout.alvos) if (a.lado === l.lado && l.dirs.includes(a.dir)) grupos[l.lado].push(a.rect);
    }
    this.mesa.mostrarEspacos([grupos.E, grupos.D]);
  }

  // --------------------------------------------------------- vez do computador

  _vezComputador() {
    if (this._fimResolvido || this.r.fim) return;
    const r = this.r;
    r.vez = 'p';
    this.fase = 'cpu';
    this.mesa.mostrarAlvos = false;
    this._atualizarPlacar();
    this._depois(500, () => this._falar('vezDoComputador', 'Vez do computador.'));
    this._depois(this.regras.cpuPensaMs, () => {
      const ls = lances(r.maoP, r.cadeia, this._layout);
      if (!ls.length) {
        this._passar('p', 'O computador não tem pedra que encaixa e passou.');
        return;
      }
      // Mesa vazia (a criança perdeu o tempo da abertura): o computador abre com a pedra da comparação, não com uma
      // qualquer.
      const l = !r.cadeia.length && this.nivel.comecaPorComparacao
        ? ls.find((x) => x.s === pedraDeAbertura(r.maoP).s) ?? sortear(ls)
        : sortear(ls);
      this._jogarComputador(l.s, l.lado, direcaoDoComputador(l));
    });
  }

  /** A pedra do computador voa da mão dele até o espaço e pousa. */
  _jogarComputador(s, lado, dir) {
    if (this._fimResolvido) return;
    const r = this.r;
    const i = r.maoP.indexOf(s);
    const origem = MaoComputador.posicao(Math.max(0, i), r.maoP.length);
    r.maoP = r.maoP.filter((x) => x !== s);
    this._atualizarPlacar();
    // onde ela vai ficar, na tela
    let destino;
    let a = s.h[0];
    let b = s.h[1];
    if (r.cadeia.length) {
      const f = this._layout.fins[lado];
      const p = pecaNaDirecao(f.cx, f.cy, dir);
      destino = this.mesa.rectTela(p.rect);
      const ponta = lado === 'D' ? pontaDir(r.cadeia) : pontaEsq(r.cadeia);
      const toca = s.h.find((h) => h.cls === ponta.cls);
      const outra = toca === s.h[0] ? s.h[1] : s.h[0];
      a = p.primeiraInterna ? toca : outra;
      b = p.primeiraInterna ? outra : toca;
    } else {
      destino = this.mesa.rectTela({ x: -1, y: -0.5, w: 2, h: 1 });
    }
    // Sai em pé da mão dele e pousa na posição do espaço: deitada, gira 90° no ar; o tamanho muda por igual.
    const deitada = destino.w > destino.h;
    const voa = new PedraVoando(origem.x + MAO_PC.w / 2, origem.y + MAO_PC.h / 2, MAO_PC.h, deitada, deitada ? 90 : 0);
    this.camadaAr.adicionar(voa);
    Tween.de(voa).entao({
      cx: MESA.x + destino.x + destino.w / 2,
      cy: MESA.y + destino.y + destino.h / 2,
      comp: Math.max(destino.w, destino.h),
      rot: 0,
    }, this.regras.vooMs, Easing.suaveSaida);
    // no meio do voo, ela vira de face para cima
    this._depois(this.regras.vooMs * 0.45, () => {
      voa.face = { a, b, porValor: this.porValor };
      this._depois(this.regras.vooMs * 0.55 + 40, () => {
        voa.removerDoPai();
        const res = colocar(r.cadeia, r.esq, s, lado, r.cadeia.length ? dir : undefined);
        r.cadeia = res.cadeia;
        r.esq = res.esq;
        r.passes = 0;
        this._efeito('pouso');
        this._atualizarMesa();
        this._atualizarPlacar();
        if (!r.maoP.length) { this._fimDaRodada('p', 'O computador bateu.'); return; }
        this.etiqueta.mostrar('O computador jogou. Sua vez.');
        this._vezCrianca();
      });
    });
  }

  // -------------------------------------------------------------- fim da rodada

  _trancou() {
    const r = this.r;
    // A rodada trancou: as pedras que sobraram para o computador se viram, para a criança contar.
    this.maoPc.revelarPedras(r.maoP, this.porValor);
    const v = vencedorDaRodada(r.mao.length, r.maoP.length);
    this._fimDaRodada(v, `Trancou: você ficou com ${r.mao.length} ${r.mao.length === 1 ? 'pedra' : 'pedras'} e o computador com ${r.maoP.length}.`);
  }

  /** A rodada acabou (`v` = 'c' | 'p' | 'e'): o quadro diz quem levou e o que vem depois. */
  _fimDaRodada(v, como) {
    if (this._fimResolvido) return;
    const r = this.r;
    r.fim = true;
    this.fase = 'quadro';
    this.mesa.mostrarAlvos = false;
    this._ligarRelogio(false);
    this.botaoPassar.definirHabilitado(false);
    this._devolverArrasto();
    this.resultados.push(v);
    this._atualizarPlacar();
    this.etiqueta.mostrar('');
    const nome = this.rodada > this.regras.rodadas ? 'a rodada extra' : `a rodada ${this.rodada}`;
    const quem = v === 'c' ? `${nome[0].toUpperCase()}${nome.slice(1)} é sua!` : v === 'p' ? `${nome[0].toUpperCase()}${nome.slice(1)} é do computador.` : `Empate: ${nome} não é de ninguém.`;
    const d = depoisDaRodada(this.resultados, { rodadas: this.regras.rodadas, maxExtras: this.regras.maxExtras });
    const p = placarDeRodadas(this.resultados);
    if (v === 'c') {
      this._efeito('acerto');
      this._falar('muitoBem', 'Muito bem!');
      this.confete.disparar(d.fim === 'c' ? 2 : 1);
    }
    if (d.fim) {
      const titulo = d.fim === 'c' ? 'Você venceu a partida!' : d.fim === 'p' ? 'O computador venceu a partida' : 'A partida empatou';
      this.quadro.mostrar({
        titulo, tipo: d.fim === 'c' ? 'bom' : d.fim === 'p' ? 'ruim' : 'neutro',
        texto: `${como} ${quem} Rodadas: você ${p.c}, computador ${p.p}.`,
        botao: 'Ver o resultado', aoTocar: () => this._terminar(d.fim),
      });
      return;
    }
    const titulo = v === 'c' ? 'Rodada sua!' : v === 'p' ? 'Rodada do computador' : 'Rodada empatada';
    this.quadro.mostrar({
      titulo, tipo: v === 'c' ? 'bom' : v === 'p' ? 'ruim' : 'neutro',
      texto: `${como} ${quem}${d.extra ? ` Rodadas empatadas em ${p.c} a ${p.p}: vem uma rodada extra.` : ''}`,
      botao: d.extra ? 'Rodada extra' : 'Próxima rodada', aoTocar: () => this._proximaRodada(),
    });
  }

  // ---------------------------------------------------------------------- fim

  /**
   * Vai ao resultado. A nota é a da RE-02 (`notaDaPartida`), sobre a meta de 7 pedras por rodada combinada:
   * vitória = pedras − erros; derrota = pedras. Empatada depois das extras, a partida fica com a criança (como na
   * Roleta, "empatado no teto, a criança leva").
   */
  _terminar(vencedor) {
    this.confete?.parar();
    if (this._fimResolvido) return;
    this._fimResolvido = true;
    this.fase = 'fim';
    const vitoria = vencedor !== 'p';
    const p = placarDeRodadas(this.resultados);
    this.placar.acertos = notaDaPartida({ vitoria, pedras: this.stats.pedras, erros: this.erros, meta: this.meta });
    this.placar.erros = this.erros;
    const resultado = this.placar.paraAva(vitoria, {
      rodadasCrianca: p.c,
      rodadasComputador: p.p,
      rodadasEmpatadas: this.resultados.filter((x) => x === 'e').length,
      rodadas: this.resultados.length,
      rodadasExtras: Math.max(0, this.resultados.length - this.regras.rodadas),
      empateNoTeto: vencedor === 'e',
      pedrasEncaixadas: this.stats.pedras,
      errosDeValor: this.stats.errosValor,
      passes: this.stats.passes,
      temposEsgotados: this.stats.temposEsgotados,
      dicas: this.stats.dicas,
      computadorComecou: this.stats.computadorComecou,
      usouCamera: this.stats.ampliou + this.stats.moveuCamera,
      tempoPorVez: this.tempoVez,
    });
    this.resultadoFinal = resultado;
    Tween.removerDe(this.relogio);
    this._pendente = null;
    Tween.de(this.relogio).esperar(300).chamar(() => this.irPara('resultado', { nivel: this.nivel, resultado }));
  }

  // ------------------------------------------------------------ pausa e ajuda

  pausar() {
    if (this._fimResolvido || this.pausada) return;
    this._devolverArrasto();
    Tween.pausarTodos();
    this.pausada = true;
    this.pausa.abrir();
  }

  /** Ajuda: o tutorial por cima da partida, sem perdê-la (RE-05). O relógio do Difícil para junto. */
  pedirAjuda() {
    if (this._fimResolvido || this.pausada) return;
    this._devolverArrasto();
    Tween.pausarTodos();
    this.pausada = true;
    this.ajuda.abrir();
  }

  atualizar(dt) {
    if (this.pausada) {
      this.pausa.atualizar(dt);
      this.ajuda.atualizar(dt);
      return;
    }
    super.atualizar(dt);
    this.guarda.atualizar(dt);
    this.botaoEnquadrar.definirHabilitado(!this.mesa.cameraLivre);
    if (this.tempoAtivo && this.fase === 'crianca' && !this._arrasto) {
      this.tempoResta = Math.max(0, this.tempoResta - dt);
      this.relogioNo.resta = this.tempoResta;
      if (this.tempoResta <= 0) {
        this.tempoAtivo = false;
        this.stats.temposEsgotados += 1;
        this._passar('c', 'O tempo acabou: a vez passou para o computador.');
      }
    }
  }

  aoSair() {
    Tween.removerTodos();
  }
}
