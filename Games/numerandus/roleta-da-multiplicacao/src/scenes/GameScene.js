import {
  Scene, Node, ScoreSystem, Button, IconButton, SoundToggle, PauseScreen, HelpScreen,
  Background, Tween, Easing, ESTADOS, Watchdog,
} from '../../engine/index.js';
import {
  CASAS, FATIA_GRAUS, mod, sortearRoleta, contaDoFuro, fichasDaBandeja, fichaDoComputador, sortearGiro,
  furosLivres, contarFichas, situacaoDaPartida, notaDaPartida,
} from '../regras.js';
import {
  CORES, PALETAS_FICHA, FONTE, escrever, quebrarLinhas, desenharRoleta, desenharFicha, desenharFracao,
  desenharVezes, desenharIgual, furoSob, centroDoFuro, desenharEstrela, desenharSetaCurva,
} from '../desenho.js';

// ---------------------------------------------------------------------------
// Layout (1280 × 720). A roleta à esquerda, grande; à direita, de cima para
// baixo: a rodada e o placar, o relógio (só no Difícil), a conta em destaque,
// o aviso, e a bandeja de fichas (ou os botões da conferência). Medidas
// conferidas no protótipo (artifact "Roleta da Multiplicação", 18/11/2026).
// ---------------------------------------------------------------------------
const RODA = { cx: 352, cy: 368, R: 316 };
/**
 * As setas que giram a roleta: duas setas curvas na borda dela, no canto de cima à direita, em volta do ângulo
 * "centro" (graus do canvas; -90 é o topo), com os rabos "vao" graus afastados e as pontas para fora.
 *   raio         o raio do eixo da seta (38 px além da borda da roleta: a ponta de dentro da cabeça fica a 18 px dela)
 *   comprimento  quanto a seta dá da volta, em graus; cabecaGraus o comprimento da cabeça
 *   meia         a meia-largura do corpo (22 px de espessura); cabeca a meia-largura da cabeça (40 px)
 *                (diminuídas ~20% a pedido do humano, 01/12/2026; a faixa de toque, abaixo, não diminuiu)
 *   hitMin, hitMax  a faixa de toque, em raio: de colada na borda da roleta até 56 px além do eixo (~90 px de
 *                   largura, bem acima dos 44 px que um dedo precisa no celular: a 844×390 o jogo é reduzido
 *                   a ~0,54, e 90 px viram ~49)
 * Maiores que a 1ª versão (corpo de 18 px, toque de 68 px), que ficava pequena no celular (pedido do humano,
 * 01/12/2026). As posições foram conferidas por conta contra a borda da tela, o disco e o painel.
 */
const SETAS = {
  raio: RODA.R + 38, centro: -46, vao: 4, comprimento: 19, cabecaGraus: 7, meia: 11, cabeca: 20,
  hitMin: RODA.R + 2, hitMax: RODA.R + 38 + 56,
};
const PAINEL = { x0: 700, x1: 1244, cx: 972 };
const PLACAR_Y = 138;
/**
 * As estrelas das rodadas: no canto superior esquerdo da tela (pedido do humano, 01/12/2026), longe do painel.
 * "x" é a margem esquerda da primeira estrela e "y" o centro delas. Conferido por conta: mesmo com 3 estrelas e a
 * atual no pico do pulinho, sobram 14 px até a roleta, a borda esquerda e o topo.
 */
const ESTRELAS = { x: 32, y: 46 };
const RELOGIO_Y = 206;
const CONTA = { cy: 306, l: 544, a: 136 };
const AVISO_Y = 424;
const BANDEJA = { lado: 104, gap: 26, y1: 552, yA: 528, yB: 652 };
const BOTOES_Y = 556;
/** Quanto a ficha pode passar da borda da roleta e ainda valer o furo (o dedo cobre a ficha). */
const FOLGA_SOLTAR = 40;
/** O arrasto só começa depois de o dedo andar isto (antes, é um toque na ficha). */
const LIMIAR_ARRASTO = 10;
/** O compasso do pulso da ficha marcada pela ajuda: uma onda a cada 1,2 s (bem abaixo de piscar). */
const PULSO_S = 1.2;

// ---------------------------------------------------------------------------
// Nós de desenho
// ---------------------------------------------------------------------------

/** A roleta. Tocar numa fatia escolhe o furo dela. */
class Roda extends Node {
  constructor(roleta) {
    super({ x: RODA.cx - RODA.R, y: RODA.cy - RODA.R, largura: RODA.R * 2, altura: RODA.R * 2, interativo: true });
    this.est = { roleta, angMeio: 0, angDentro: 0, fichas: Array(CASAS).fill(null), sel: -1, esperando: false, sobre: false, coresConta: null, vista: 0, sentidoVista: -1, hover: -1, retorno: null };
  }

  /** O retorno visual (anel e balanço) no furo "i": tipo 'certo' (verde) ou 'errado' (coral). Dura 0,9 s. */
  retornar(tipo, i) {
    this.est.retorno = { tipo, i, t: 0, dur: 0.9 };
  }

  atualizar(dt) {
    super.atualizar(dt);
    const r = this.est.retorno;
    if (r) {
      r.t += dt;
      if (r.t >= r.dur) this.est.retorno = null;
    }
  }

  /** Só a parte redonda conta como toque. */
  contemPontoLocal(x, y) {
    return Math.hypot(x - RODA.R, y - RODA.R) <= RODA.R;
  }

  desenhar(ctx) {
    ctx.save();
    ctx.translate(RODA.R, RODA.R);
    desenharRoleta(ctx, RODA.R, this.est);
    ctx.restore();
  }
}

/**
 * Seta curva que gira a roleta inteira, uma fatia (30°) por toque. Acompanha a borda da roleta, no canto de cima
 * à direita (como no desenho do humano, 01/12/2026): uma aponta no sentido anti-horário (para a esquerda) e a
 * outra no horário (para baixo), com as pontas para fora e os rabos juntos. Parada: cinza-ardósia, 100% opaca e
 * com contorno branco grosso (alto contraste sobre a toalha clara, visível mesmo reduzida no celular), sem cor;
 * no hover do mouse, azul vivo; ao clicar, azul cheio, como a fatia selecionada.
 *
 * O nó fica no centro da roleta (0,0 é o centro dela). O toque vale numa faixa de ~90 px de largura em volta da
 * seta (ver SETAS), só na altura dela.
 */
class SetaGiro extends Node {
  constructor(sentido, aoTocar) {
    super({ x: RODA.cx, y: RODA.cy, interativo: true });
    /** +1 horário, -1 anti-horário. */
    this.sentido = sentido;
    this.aoTocar = aoTocar;
    this.habilitado = true;
    this.sob = false;
    this.apertado = false;
    /** O ângulo (graus, do canvas) do rabo e da ponta. */
    this.rabo = SETAS.centro + sentido * SETAS.vao;
    this.ponta = this.rabo + sentido * SETAS.comprimento;
    /** Segundos que a seta continua COLORIDA depois do clique (a cor não some no instante em que o dedo solta). */
    this.realce = 0;
    this.on('apertar', () => { this.apertado = true; });
    this.on('toque', () => {
      if (!this.habilitado) return;
      this.realce = 0.45;
      this.aoTocar?.();
    });
  }

  /** Desativada (rodas girando, arrasto, pausa): fica ainda mais esmaecida e não recebe toque. */
  definirHabilitado(valor) {
    this.habilitado = !!valor;
    this.interativo = this.habilitado;
    return this;
  }

  /** O ponto (relativo ao centro da roleta) está na faixa de toque desta seta? */
  contemPontoLocal(x, y) {
    const r = Math.hypot(x, y);
    if (r < SETAS.hitMin || r > SETAS.hitMax) return false;
    const g = (Math.atan2(y, x) * 180) / Math.PI;
    const lo = Math.min(this.rabo, this.ponta) - 1.5;
    const hi = Math.max(this.rabo, this.ponta) + 1.5;
    return g >= lo && g <= hi;
  }

  atualizar(dt) {
    super.atualizar(dt);
    // Soltou o dedo ou o mouse em qualquer lugar: a seta deixa de parecer apertada.
    if (this.apertado && !this.pai?.input?.pressionado) this.apertado = false;
    if (this.realce > 0) this.realce = Math.max(0, this.realce - dt);
  }

  desenhar(ctx) {
    // Sem cor quando parada (cinza-ardósia, mas 100% opaca e forte: 5,6:1 sobre a toalha) e COLORIDA ao clicar
    // (azul cheio, também por um instante depois do clique); no hover, no meio do caminho. Desativada, esmaecida.
    // O contorno branco grosso separa a seta do azul da roleta e da toalha (pedido do humano, 01/12/2026).
    const colorida = this.habilitado && (this.apertado || this.realce > 0);
    const hover = this.habilitado && this.sob;
    desenharSetaCurva(ctx, {
      raio: SETAS.raio, meia: SETAS.meia, cabeca: SETAS.cabeca, rabo: this.rabo, ponta: this.ponta,
      cabecaGraus: SETAS.cabecaGraus, sentido: this.sentido,
      cor: colorida ? CORES.azul : hover ? '#4A5FE0' : CORES.tintaSuave,
      linha: 4.5, sombra: colorida ? 14 : 10, sombraY: colorida ? 5 : 4, alfa: this.habilitado ? 1 : 0.35,
    });
  }
}

/** A rodada e o placar: um cartão para cada um, o de quem joga com contorno azul. */
class Placar extends Node {
  constructor() {
    super();
    this.rodada = 1;
    this.rodadas = 2;
    this.extra = false;
    this.c = 0;
    this.p = 0;
    this.vez = null;
    /** Quanto falta (s) do pulso do número de cada um, quando ele sobe. */
    this.pulso = { c: 0, p: 0 };
    /** Quanto falta (s) do pulinho da estrela da rodada que começou. */
    this.pulsoRodada = 0;
  }

  pulsar(quem) {
    this.pulso[quem] = 0.5;
  }

  atualizar(dt) {
    super.atualizar(dt);
    for (const q of ['c', 'p']) if (this.pulso[q] > 0) this.pulso[q] = Math.max(0, this.pulso[q] - dt);
    if (this.pulsoRodada > 0) this.pulsoRodada = Math.max(0, this.pulsoRodada - dt);
  }

  /**
   * As rodadas, em estrelas (em vez do texto "RODADA 1 DE 2"): uma por rodada combinada. As que já foram são
   * cheias e douradas; a atual é cheia, com brilho e um pulinho quando começa; as que ainda virão, só o
   * contorno. Na rodada extra aparece uma 3ª estrela, laranja, para ela não se confundir com as combinadas.
   */
  _estrelasDaRodada(ctx) {
    const total = this.rodadas + (this.extra ? 1 : 0);
    const r = 21;
    const passo = 54;
    for (let i = 0; i < total; i++) {
      const numero = i + 1;
      const cx = ESTRELAS.x + r + i * passo;
      const atual = numero === this.rodada;
      const futura = numero > this.rodada;
      const ehExtra = numero > this.rodadas;
      const pulo = atual && this.pulsoRodada > 0 ? 1 + 0.35 * Math.sin(Math.PI * (1 - this.pulsoRodada / 0.6)) : 1;
      desenharEstrela(ctx, cx, ESTRELAS.y, r * (atual ? 1.12 : 1) * pulo, {
        cheia: !futura,
        cor: ehExtra ? '#FF8A3D' : '#F5B301',
        borda: ehExtra ? '#B8501A' : '#B97F00',
        brilho: atual,
      });
    }
  }

  desenhar(ctx) {
    this._estrelasDaRodada(ctx);
    const w = (PAINEL.x1 - PAINEL.x0 - 20) / 2;
    const cartao = (x, quem, rotulo, n) => {
      const ativo = this.vez === quem;
      ctx.save();
      ctx.shadowColor = 'rgba(20, 28, 60, 0.18)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fillStyle = CORES.painel;
      ctx.beginPath();
      ctx.roundRect(x, PLACAR_Y - 36, w, 72, 18);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = ativo ? CORES.azul : CORES.painelBorda;
      ctx.lineWidth = ativo ? 5 : 2;
      ctx.beginPath();
      ctx.roundRect(x, PLACAR_Y - 36, w, 72, 18);
      ctx.stroke();
      // A ficha redonda da cor de quem joga, com a espessura do EVA.
      const fx = x + 34;
      ctx.fillStyle = quem === 'c' ? CORES.criancaBorda : CORES.computadorBorda;
      ctx.beginPath();
      ctx.arc(fx, PLACAR_Y + 3, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = quem === 'c' ? CORES.crianca : CORES.computador;
      ctx.beginPath();
      ctx.arc(fx, PLACAR_Y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      escrever(ctx, rotulo, x + 60, PLACAR_Y, 19, CORES.tinta, 'left');
      // O número cresce 30% e volta (0,5 s) quando sobe: o retorno também no placar, sem piscar.
      const k = this.pulso[quem] > 0 ? 1 + 0.3 * Math.sin(Math.PI * (1 - this.pulso[quem] / 0.5)) : 1;
      ctx.save();
      ctx.translate(x + w - 22, PLACAR_Y + 1);
      ctx.scale(k, k);
      escrever(ctx, String(n), 0, 0, 40, quem === 'c' ? CORES.criancaBorda : CORES.computadorBorda, 'right');
      ctx.restore();
    };
    cartao(PAINEL.x0, 'c', 'VOCÊ', this.c);
    cartao(PAINEL.x0 + w + 20, 'p', 'COMPUTADOR', this.p);
  }
}

/** O relógio do Difícil: uma barra que esvazia devagar e fica âmbar nos últimos 15 s. Sem piscar, sem tique-taque. */
class Relogio extends Node {
  constructor() {
    super();
    this.visible = false;
    this.resta = 0;
    this.total = 1;
  }

  desenhar(ctx) {
    const x = PAINEL.x0;
    const l = PAINEL.x1 - PAINEL.x0 - 70;
    const k = Math.max(0, Math.min(1, this.resta / this.total));
    ctx.save();
    ctx.fillStyle = 'rgba(29, 35, 64, 0.12)';
    ctx.beginPath();
    ctx.roundRect(x, RELOGIO_Y - 8, l, 16, 8);
    ctx.fill();
    if (k > 0) {
      ctx.fillStyle = this.resta < 15 ? CORES.dica : CORES.azul;
      ctx.beginPath();
      ctx.roundRect(x, RELOGIO_Y - 8, Math.max(16, l * k), 16, 8);
      ctx.fill();
    }
    ctx.restore();
    escrever(ctx, `${Math.ceil(this.resta)} S`, PAINEL.x1, RELOGIO_Y + 1, 22, CORES.tintaSuave, 'right');
  }
}

/**
 * A conta em destaque: "a × b = ?" num cartão branco. `resultado` mostra a ficha posta (a cor diz de
 * quem: verde a da criança ou a certa, laranja a do computador). `cores` pinta os numeradores de verde e
 * os denominadores de roxo (1º degrau da ajuda).
 */
class ContaPainel extends Node {
  constructor() {
    super();
    this.conta = null;
    this.resultado = null;
    this.corResultado = CORES.tinta;
    this.cores = false;
    this.k = 1;
  }

  mostrar(conta) {
    this.conta = conta;
    this.resultado = null;
    this.cores = false;
    this.k = 0;
    Tween.removerDe(this);
    Tween.para(this, { k: 1 }, 240, Easing.suaveSaida);
  }

  limpar() {
    this.conta = null;
    this.resultado = null;
    this.cores = false;
  }

  desenhar(ctx) {
    if (!this.conta) return;
    const { a, b } = this.conta;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, this.k * 1.4);
    ctx.translate(PAINEL.cx, CONTA.cy + (1 - this.k) * 8);
    ctx.save();
    ctx.shadowColor = 'rgba(20, 28, 60, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = CORES.painel;
    ctx.beginPath();
    ctx.roundRect(-CONTA.l / 2, -CONTA.a / 2, CONTA.l, CONTA.a, 22);
    ctx.fill();
    ctx.restore();
    const tam = 46;
    const g = 96;
    const cores = this.cores ? { n: CORES.verde, d: CORES.roxo } : null;
    desenharFracao(ctx, -2 * g, 0, a, tam, CORES.verde, cores);
    desenharVezes(ctx, -g, 0, 10, CORES.tinta, 5);
    desenharFracao(ctx, 0, 0, b, tam, CORES.roxo, cores);
    desenharIgual(ctx, g, 0, 13, 13, CORES.tinta, 5);
    if (this.resultado) desenharFracao(ctx, 2 * g, 0, this.resultado, tam, this.corResultado);
    else escrever(ctx, '?', 2 * g, 2, 60, CORES.tintaSuave);
    ctx.restore();
  }
}

/**
 * O aviso do painel, a frase que a voz também diz. Tipos: 'neutro' (a vez), 'rodada' (grande, azul),
 * 'elogio' (grande, verde), 'dica' (âmbar, a ajuda em degraus), 'ok' e 'erro' (a conferência). Entra uma
 * vez com um leve deslize ou um pulinho; nada pisca.
 */
class Aviso extends Node {
  constructor() {
    super({ x: PAINEL.cx, y: AVISO_Y });
    this.tipo = null;
    this.texto = '';
    this.k = 1;
  }

  mostrar(tipo, texto) {
    this.tipo = tipo;
    this.texto = texto;
    this.k = 0;
    Tween.removerDe(this);
    const pulo = tipo === 'rodada' || tipo === 'elogio';
    Tween.para(this, { k: 1 }, pulo ? 420 : 260, pulo ? Easing.costasSaida : Easing.suaveSaida);
  }

  limpar() {
    this.tipo = null;
  }

  desenhar(ctx) {
    if (!this.tipo) return;
    const pulo = this.tipo === 'rodada' || this.tipo === 'elogio';
    const tam = this.tipo === 'rodada' ? 52 : this.tipo === 'elogio' ? 46 : 24;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, this.k * 1.5);
    if (pulo) ctx.scale(0.6 + 0.4 * this.k, 0.6 + 0.4 * this.k);
    else ctx.translate(0, (1 - this.k) * 6);
    ctx.font = `800 ${tam}px ${FONTE}`;
    const linhas = quebrarLinhas(ctx, this.texto, PAINEL.x1 - PAINEL.x0 - 40);
    const alto = linhas.length * tam * 1.2;
    const fundo = { elogio: CORES.okFundo, ok: CORES.okFundo, erro: CORES.erroFundo, dica: CORES.dicaFundo }[this.tipo];
    if (fundo) {
      const largura = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 40;
      ctx.fillStyle = fundo;
      ctx.beginPath();
      ctx.roundRect(-largura / 2, -alto / 2 - 12, largura, alto + 24, 16);
      ctx.fill();
    }
    const cor = { rodada: CORES.azul, elogio: CORES.okTexto, ok: CORES.okTexto, erro: CORES.erroTexto, dica: CORES.dicaTexto, neutro: CORES.tinta }[this.tipo];
    linhas.forEach((l, i) => escrever(ctx, l, 0, -alto / 2 + tam * 0.6 + i * tam * 1.2, tam, cor));
    ctx.restore();
  }
}

/**
 * Uma ficha da bandeja. `x`, `y` é o canto de cima-esquerdo (o hit-test do motor é retangular).
 *   levantada  está na mão da criança: no lugar fica só a marca na mesa
 *   apagada    já tentada e errada: não se pega mais
 *   marcada    a ajuda do Fácil mostra que é esta
 */
class FichaBandeja extends Node {
  constructor(ficha, paleta, x, y) {
    super({ x, y, largura: BANDEJA.lado, altura: BANDEJA.lado + 10, interativo: true });
    this.ficha = ficha;
    this.paleta = paleta;
    this.levantada = false;
    this.apagada = false;
    this.marcada = false;
    this.t = 0;
    this.treme = 0;
  }

  get centro() {
    return { x: this.x + BANDEJA.lado / 2, y: this.y + BANDEJA.lado / 2 };
  }

  atualizar(dt) {
    super.atualizar(dt);
    this.t += dt;
    if (this.treme > 0) this.treme = Math.max(0, this.treme - dt);
  }

  desenhar(ctx) {
    const c = BANDEJA.lado / 2;
    if (this.levantada) {
      ctx.save();
      ctx.strokeStyle = 'rgba(29, 35, 64, 0.22)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.roundRect(0, 0, BANDEJA.lado, BANDEJA.lado, BANDEJA.lado * 0.22);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const dx = this.treme > 0 ? Math.sin((1 - this.treme / 0.4) * Math.PI * 4) * 7 : 0;
    const pulso = this.marcada ? 0.5 - 0.5 * Math.cos((this.t / PULSO_S) * Math.PI * 2) : 0;
    desenharFicha(ctx, c + dx, c, BANDEJA.lado, this.ficha, this.paleta, { apagada: this.apagada, marcada: this.marcada, pulso });
  }
}

/** Uma ficha no ar: a que a criança arrasta e a que o computador leva até o furo. `x`, `y` é o centro. */
class FichaNoAr extends Node {
  constructor(ficha, paleta, x, y) {
    super({ x, y });
    this.ficha = ficha;
    this.paleta = paleta;
  }

  desenhar(ctx) {
    desenharFicha(ctx, 0, 0, BANDEJA.lado, this.ficha, this.paleta, { erguida: true });
  }
}

const ELOGIOS = [['MUITO BEM!', 'muitoBem', 'Muito bem!'], ['ISSO AÍ!', 'issoAi', 'Isso aí!'], ['MANDOU BEM!', 'mandouBem', 'Mandou bem!']];

/**
 * GameScene — a partida da Roleta da Multiplicação.
 *
 * Fases (`this.fase`):
 *   'girando'    as duas rodas giram (a menor, depois a maior no sentido contrário) e formam as contas
 *   'escolher'   a vez da criança: ela toca numa fatia com o furo vazio
 *   'responder'  a conta escolhida aparece e a bandeja mostra as fichas; ela arrasta (ou toca) a certa
 *   'fimVez'     o elogio, ou a vez que passou (3 erros, ou o tempo no Difícil), antes do computador
 *   'cpu'        o computador escolhe um furo e põe uma ficha (1 vez em 4, errada)
 *   'conferir'   a criança confere: CERTO ou ERRADO
 *   'retorno'    o retorno da conferência
 *   'fim'        alguém venceu; vai ao resultado
 *
 * **As regras** (docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md): numerador com numerador, denominador com
 * denominador, sem simplificar. Uma rodada = um giro e os 12 furos cobertos; duas rodadas; vence quem
 * juntou mais fichas; empate, rodada extra (até `regras.maxExtras`, e no teto a criança leva). A ficha
 * errada do computador sai e o furo fica livre.
 *
 * **A nota** (`_terminar`, RE-02): sobre a meta de 6 fichas por rodada; vitória = fichas − erros;
 * derrota = fichas. Erro = ficha errada levada ao furo. O tempo esgotado não é erro: a vez já passou.
 *
 * Todo o tempo passa por Tween no `relogio` (nenhum setTimeout): pausa e ajuda congelam tudo. O relógio
 * do Difícil anda pelo `dt` da cena, então também para na pausa e na ajuda.
 */
export class GameScene extends Scene {
  aoEntrar() {
    this.estado = ESTADOS.JOGANDO;
    const { largura: L, altura: A, config } = this;

    this.nivel = this.game.dados.nivel ?? config.niveis[0];
    this.regras = {
      rodadas: 2, maxExtras: 1, computadorErra: 0.25, giroMenorMs: 1800, giroMaiorMs: 1600, cpuEsperaMs: 900, cpuPensaMs: 1100,
      vooMs: 600, errosParaPassar: 3, esperaFimVezMs: 1700, esperaPerdeuMs: 2800, esperaRetornoMs: 2800, esperaRodadaMs: 1100,
      ...config.regras,
    };
    this.passaVez = this.nivel.passaVez !== false;
    this.tempoVez = Number(this.nivel.tempo) || 0;
    /** A meta: as fichas que cabem à criança quando todo mundo acerta (metade dos furos de cada rodada). */
    this.meta = this.regras.rodadas * (CASAS / 2);

    this.placar = new ScoreSystem({ total: this.meta, nivel: this.nivel.id ?? 1, vidas: 0 });
    this.roleta = sortearRoleta(this.nivel.max ?? 9);
    this.kMeio = 0;
    this.kDentro = 0;
    this.rodada = 1;
    this.extras = 0;
    this.erros = 0;
    this.acumulado = { c: 0, p: 0 };
    this.fase = 'girando';
    this.vez = null;
    this.stats = {
      fichasErradas: 0, porTipo: { cruzada: 0, soma: 0, invertida: 0, quase: 0 }, dicas: 0, vezesPerdidas: 0,
      temposEsgotados: 0, girosDaVista: 0, fichasMarcadas: 0, conferencias: 0, conferenciasCertas: 0, errosDoComputador: 0, errosPegos: 0,
    };
    /** Ganchos de teste: os próximos giros (`[[menor, maior], …]`) e a próxima ficha do computador (`null` sorteia, `true` certa, `false` errada). */
    this.girosDeTeste = [];
    this.computadorAcertaDeTeste = null;
    this._fimResolvido = false;
    this._voando = false;
    this._arrasto = null;
    this._vistaGirando = false;
    this._pendente = null;
    this.tempoResta = 0;
    this.tempoAtivo = false;

    this.adicionar(new Background({ largura: L, altura: A, tema: config.tema ?? 'roleta', mostrarDecoracoes: false }));

    this.roda = new Roda(this.roleta);
    this.roda.on('toque', (p) => this._tocarRoda(p));
    this.placarNo = new Placar();
    this.placarNo.rodadas = this.regras.rodadas;
    this.relogioNo = new Relogio();
    this.relogioNo.total = this.tempoVez || 1;
    this.contaNo = new ContaPainel();
    this.aviso = new Aviso();
    this.bandeja = new Node();
    this.adicionar(this.roda, this.placarNo, this.relogioNo, this.contaNo, this.aviso, this.bandeja);

    const clique = config.audio?.clique;
    const botao = (rotulo, variante, aoTocar, x) => {
      const b = new Button({
        rotulo, variante, largura: 250, altura: 88, tamanhoTexto: 32,
        // Texto escuro no verde (6,5:1), como no Cubra Nove: o branco dá 2,3:1.
        corTexto: variante === 'sucesso' ? '#052E16' : undefined,
        x: x - 125, y: BOTOES_Y - 44,
        audio: this.audio, somToque: clique, aoTocar,
      });
      b.visible = false;
      b.definirHabilitado(false);
      this.adicionar(b);
      return b;
    };
    this.botaoCerto = botao('CERTO', 'sucesso', () => this._conferir(true), PAINEL.cx - 140);
    this.botaoErrado = botao('ERRADO', 'perigo', () => this._conferir(false), PAINEL.cx + 140);

    // As setas curvas que giram a roleta inteira (uma fatia por toque), na borda dela, no canto de cima à direita.
    this.botoesGiro = [
      new SetaGiro(-1, () => this._girarVista(-1)),
      new SetaGiro(1, () => this._girarVista(1)),
    ];
    this.adicionar(...this.botoesGiro);

    /** As fichas no ar ficam numa camada por cima de tudo. */
    this.camadaPecas = new Node();
    this.adicionar(this.camadaPecas);

    // ------------------------------------------------------------------- HUD
    this.adicionar(
      new IconButton({ icone: 'pausa', x: L - 272, y: 20, audio: this.audio, somToque: clique, corContorno: 'transparent', aoTocar: () => this.pausar() }),
      new IconButton({ icone: 'tutorial', x: L - 184, y: 20, audio: this.audio, somToque: clique, corContorno: 'transparent', aoTocar: () => this.pedirAjuda() }),
      new SoundToggle({ audio: this.audio, x: L - 96, y: 20, somToque: clique }),
    );

    // ----------------------------------------------------------- pausa/ajuda
    this.pausa = new PauseScreen({
      largura: L,
      altura: A,
      audio: this.audio,
      config,
      mostrarSom: false,
      aoContinuar: () => { this.pausada = false; Tween.retomarTodos(); },
      aoReiniciar: () => this.irPara('jogando', { nivel: this.nivel }),
      aoSair: () => this.irPara('menu'),
    });
    this.adicionar(this.pausa);
    this.ajuda = new HelpScreen({
      cena: this,
      aoFechar: () => { this.pausada = false; Tween.retomarTodos(); },
    });
    this.adicionar(this.ajuda);

    // -------------------------------------------------------------- arrasto
    this.aoDesmontar(this.input.on('arrastar', (p) => this._arrastar(p)));
    this.aoDesmontar(this.input.on('soltar', (p) => this._soltar(p)));
    this.aoDesmontar(this.input.on('cancelar', () => this._devolverArrasto()));

    // O mouse: a fatia vazia sob ele ganha um azul-claro (hover). Só mouse: no toque não há "passar por cima".
    this._mouse = null;
    this._cursorMao = false;
    const canvas = this.stage?.canvas;
    if (canvas) {
      const aoMover = (e) => { this._mouse = e.pointerType === 'mouse' ? this.stage.telaParaLogico(e.clientX, e.clientY) : null; };
      const aoSair = () => { this._mouse = null; };
      canvas.addEventListener('pointermove', aoMover, { passive: true });
      canvas.addEventListener('pointerleave', aoSair);
      this.aoDesmontar(() => {
        canvas.removeEventListener('pointermove', aoMover);
        canvas.removeEventListener('pointerleave', aoSair);
        canvas.style.cursor = '';
      });
    }

    // --------------------------------------------------------------- guarda
    // Toda espera e todo voo passam pelo `relogio` (`_depois`). Se uma exceção engolida cortar a cadeia, a
    // partida não pode ficar presa: o cão de guarda roda o passo que estava pendente.
    this.relogio = new Node();
    this.adicionar(this.relogio);
    this.guarda = new Watchdog({
      nome: 'jogada da roleta',
      ocupado: () => (['girando', 'fimVez', 'cpu', 'retorno'].includes(this.fase) || this._voando) && !this.pausada && !this._fimResolvido,
      vivo: () => Tween.temAtivo(this.relogio),
      graca: 0.6,
      limite: 14,
      aoTravar: () => this._destravar(),
    });

    this._atualizarPlacar();
    this._comecarRodada();
  }

  // ----------------------------------------------------------------- narração

  _falar(id, texto, interromper = true) {
    if (interromper) this.audio?.calar();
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

  // ------------------------------------------------------------------ placar

  get fichas() {
    return this.roda.est.fichas;
  }

  _atualizarPlacar() {
    if (this.rodada !== this.placarNo.rodada) this.placarNo.pulsoRodada = 0.6;
    this.placarNo.rodada = this.rodada;
    this.placarNo.extra = this.rodada > this.regras.rodadas;
    const c = this.acumulado.c + contarFichas(this.fichas, 'c');
    const p = this.acumulado.p + contarFichas(this.fichas, 'p');
    if (c > this.placarNo.c) this.placarNo.pulsar('c');
    if (p > this.placarNo.p) this.placarNo.pulsar('p');
    this.placarNo.c = c;
    this.placarNo.p = p;
  }

  _mostrarBotoes(ligar) {
    for (const b of [this.botaoCerto, this.botaoErrado]) {
      b.visible = ligar;
      b.definirHabilitado(ligar);
    }
  }

  _ligarRelogio(ligar) {
    this.tempoAtivo = ligar && this.tempoVez > 0;
    this.relogioNo.visible = this.tempoAtivo;
    if (this.tempoAtivo) {
      this.tempoResta = this.tempoVez;
      this.relogioNo.resta = this.tempoResta;
    }
  }

  // ------------------------------------------------------------------- rodada

  /** Uma rodada nova: os furos vazios e as duas rodas girando, a menor primeiro. */
  _comecarRodada() {
    if (this._fimResolvido) return;
    this.fase = 'girando';
    this.vez = null;
    this.roda.est.fichas = Array(CASAS).fill(null);
    this.roda.est.sel = -1;
    this.roda.est.esperando = false;
    this.roda.est.coresConta = null;
    this.placarNo.vez = null;
    this._limparBandeja();
    this.contaNo.limpar();
    this._mostrarBotoes(false);
    this._ligarRelogio(false);
    this._atualizarPlacar();
    const extra = this.rodada > this.regras.rodadas;
    this.aviso.mostrar('rodada', extra ? 'RODADA EXTRA!' : `RODADA ${this.rodada}`);
    this._falar(extra ? 'rodadaExtra' : `rodada${this.rodada}`, extra ? 'Rodada extra!' : `Rodada ${this.rodada}!`);
    const [p1, p2] = this.girosDeTeste.shift() ?? [sortearGiro(), sortearGiro()];
    const est = this.roda.est;
    // A roda menor anda `p1` fatias no sentido horário (mais duas voltas); a maior, `p2` no anti-horário (mais uma).
    const alvoDentro = est.angDentro + (p1 + CASAS * 2) * FATIA_GRAUS;
    const alvoMeio = est.angMeio - (p2 + CASAS) * FATIA_GRAUS;
    this._depois(this.regras.esperaRodadaMs, () => {
      Tween.para(est, { angDentro: alvoDentro }, this.regras.giroMenorMs, Easing.cubicaSaida);
      this._depois(this.regras.giroMenorMs + 60, () => {
        this.kDentro = mod(this.kDentro + p1);
        est.angDentro = this.kDentro * FATIA_GRAUS;
        this._efeito('pouso');
        Tween.para(est, { angMeio: alvoMeio }, this.regras.giroMaiorMs, Easing.cubicaSaida);
        this._depois(this.regras.giroMaiorMs + 60, () => {
          this.kMeio = mod(this.kMeio - p2);
          est.angMeio = this.kMeio * FATIA_GRAUS;
          this._efeito('pouso');
          this._vezCrianca();
        });
      });
    });
  }

  _conta(i) {
    return contaDoFuro(this.roleta, this.kMeio, this.kDentro, i);
  }

  /** Depois da vez de `quem`: a rodada acaba quando os 12 furos estão cobertos; senão, a vez do outro. */
  _depoisDaVez(quem) {
    if (this._fimResolvido) return;
    this.roda.est.sel = -1;
    this.roda.est.esperando = false;
    this.roda.est.coresConta = null;
    if (!furosLivres(this.fichas).length) { this._fimDaRodada(); return; }
    if (quem === 'c') this._vezComputador();
    else this._vezCrianca();
  }

  _fimDaRodada() {
    if (this._fimResolvido) return;
    this.acumulado.c += contarFichas(this.fichas, 'c');
    this.acumulado.p += contarFichas(this.fichas, 'p');
    const sit = situacaoDaPartida({
      c: this.acumulado.c, p: this.acumulado.p,
      rodada: this.rodada, rodadas: this.regras.rodadas, extras: this.extras, maxExtras: this.regras.maxExtras,
    });
    if (sit === 'continua' || sit === 'extra') {
      if (sit === 'extra') this.extras += 1;
      this.rodada += 1;
      this._comecarRodada();
      return;
    }
    this._terminar(sit);
  }

  // ---------------------------------------------------------- vez da criança

  _vezCrianca() {
    if (this._fimResolvido) return;
    this.fase = 'escolher';
    this.vez = { quem: 'c', sel: -1, errosVez: 0, conta: null };
    this.placarNo.vez = 'c';
    this.contaNo.limpar();
    this._limparBandeja();
    this._mostrarBotoes(false);
    this.aviso.mostrar('neutro', 'SUA VEZ: TOQUE NUMA CASA VAZIA.');
    this.audio?.falar('suaVez', { texto: 'Sua vez!' });
    this._ligarRelogio(true);
  }

  /** A fatia vazia sob o mouse, para o hover: só quando dá para escolher (e não a já selecionada). */
  _furoDoMouse() {
    const m = this._mouse;
    if (!m || !this._podeEscolher()) return -1;
    const i = furoSob(m.x - RODA.cx, m.y - RODA.cy, RODA.R, 0, this.roda.est.vista);
    return i >= 0 && !this.fichas[i] && i !== this.vez?.sel ? i : -1;
  }

  /** O cursor vira mão sobre uma fatia que dá para escolher. */
  _cursor(mao) {
    if (mao === this._cursorMao) return;
    this._cursorMao = mao;
    if (this.stage?.canvas) this.stage.canvas.style.cursor = mao ? 'pointer' : '';
  }

  /** As setas da roleta podem ser usadas agora? Não durante o giro das rodas, um arrasto, um voo de ficha ou outro giro. */
  _vistaLivre() {
    return !this.pausada && !this._fimResolvido && this.fase !== 'girando' && !this._voando && !this._arrasto && !this._vistaGirando;
  }

  /**
   * Gira a roleta INTEIRA uma fatia (30°) para o lado de sentido (+1 horário, -1 anti-horário), só na tela: os
   * furos, as contas e a nota não mudam. É para quem se incomoda com a posição dos números (pedido do humano,
   * 01/12/2026). O estado fica na cena: vale nas duas rodadas; a próxima partida recomeça na posição normal.
   */
  _girarVista(sentido) {
    if (!this._vistaLivre()) return;
    const est = this.roda.est;
    const alvo = est.vista + sentido * FATIA_GRAUS;
    // O sentido do giro escolhe onde as frações do topo e do fundo viram: no começo do giro, nos dois sentidos.
    est.sentidoVista = sentido;
    this._vistaGirando = true;
    this.stats.girosDaVista += 1;
    Tween.para(est, { vista: alvo }, 320, Easing.suaveSaida).chamar(() => {
      est.vista = mod(alvo, 360);
      this._vistaGirando = false;
    });
  }

  _podeEscolher() {
    return !this.pausada && (this.fase === 'escolher' || this.fase === 'responder') && !this._voando && !this._arrasto && !this._vistaGirando && !this._fimResolvido;
  }

  /** Tocar na roleta: escolhe a fatia (o furo) sob o dedo, se o furo estiver vazio. */
  _tocarRoda(p) {
    if (!this._podeEscolher()) return;
    const i = furoSob(p.x - RODA.cx, p.y - RODA.cy, RODA.R, 0, this.roda.est.vista);
    if (i < 0 || this.fichas[i]) return;
    this._escolher(i);
  }

  /** Escolhe o furo `i`: a conta aparece e a bandeja traz as fichas. Trocar de furo não zera os erros da vez. */
  _escolher(i) {
    if (this.vez.sel === i) return;
    const conta = this._conta(i);
    this.vez.sel = i;
    this.vez.conta = conta;
    this.vez.marcou = false;
    this.fase = 'responder';
    this.roda.est.sel = i;
    this.roda.est.esperando = true;
    this.roda.est.coresConta = null;
    this.contaNo.mostrar(conta);
    this._montarBandeja(fichasDaBandeja(conta, { opcoes: this.nivel.opcoes ?? 4, falsas: this.nivel.falsas ?? ['cruzada', 'soma', 'invertida'] }));
    this.aviso.mostrar('neutro', 'ARRASTE A FICHA CERTA ATÉ O FURO.');
  }

  _limparBandeja() {
    this.bandeja.removerTodos();
    this.fichasBandeja = [];
  }

  /** As fichas da bandeja: uma fileira (3 ou 4) ou duas fileiras de 3 (as 6 do Difícil). */
  _montarBandeja(lista) {
    this._limparBandeja();
    const { lado, gap } = BANDEJA;
    const porFileira = lista.length > 4 ? 3 : lista.length;
    const fileiras = Math.ceil(lista.length / porFileira);
    lista.forEach((f, idx) => {
      const lin = Math.floor(idx / porFileira);
      const col = idx % porFileira;
      const naFileira = Math.min(porFileira, lista.length - lin * porFileira);
      const largura = naFileira * lado + (naFileira - 1) * gap;
      const x = PAINEL.cx - largura / 2 + col * (lado + gap);
      const cy = fileiras === 1 ? BANDEJA.y1 : lin === 0 ? BANDEJA.yA : BANDEJA.yB;
      const no = new FichaBandeja(f, PALETAS_FICHA[idx % PALETAS_FICHA.length], x, cy - lado / 2);
      no.on('apertar', (p) => this._pegar(no, p));
      this.bandeja.adicionar(no);
      this.fichasBandeja.push(no);
    });
  }

  // ------------------------------------------------------------------ arrasto

  _pegar(no, p) {
    if (this.pausada || this.fase !== 'responder' || no.apagada || this._arrasto || this._voando || this._fimResolvido) return;
    this._arrasto = { no, x0: p.x, y0: p.y, peca: null };
  }

  _arrastar(p) {
    const a = this._arrasto;
    if (!a || this.pausada) return;
    if (!a.peca) {
      if (Math.hypot(p.x - a.x0, p.y - a.y0) < LIMIAR_ARRASTO) return;
      a.peca = new FichaNoAr(a.no.ficha, a.no.paleta, p.x, p.y);
      a.no.levantada = true;
      this.camadaPecas.adicionar(a.peca);
    }
    // A ficha fica um pouco acima do dedo, para o dedo não a esconder.
    a.peca.x = p.x;
    a.peca.y = p.y - 26;
    this.roda.est.sobre = furoSob(a.peca.x - RODA.cx, a.peca.y - RODA.cy, RODA.R, FOLGA_SOLTAR, this.roda.est.vista) === this.vez?.sel;
  }

  _soltar() {
    const a = this._arrasto;
    if (!a) return;
    this._arrasto = null;
    const sobre = this.roda.est.sobre;
    this.roda.est.sobre = false;
    if (this.pausada || this.fase !== 'responder') { this._devolver(a); return; }
    // Sem arrasto, é um toque na ficha: vale como levá-la ao furo escolhido.
    if (!a.peca) { this._responder(a.no); return; }
    if (!sobre) { this._devolver(a); return; } // soltou fora do furo: volta, sem erro
    if (a.no.ficha.certa) {
      // Encaixa: a ficha encolhe até o furo.
      const alvo = centroDoFuro(this.vez.sel, RODA.R, this.roda.est.vista);
      this._voando = true;
      Tween.para(a.peca, { x: RODA.cx + alvo.x, y: RODA.cy + alvo.y, scaleX: 0.42, scaleY: 0.42 }, 150, Easing.suaveSaida);
      this._depois(160, () => {
        a.peca.removerDoPai();
        this._voando = false;
        this._responder(a.no);
      });
      return;
    }
    // Ficha errada não encaixa: volta à bandeja e conta o erro.
    this._devolver(a, () => this._responder(a.no));
  }

  /** A ficha no ar volta ao lugar dela na bandeja. */
  _devolver(a, fn = null) {
    if (!a.peca) { a.no.levantada = false; fn?.(); return; }
    const c = a.no.centro;
    Tween.removerDe(a.peca);
    Tween.de(a.peca).entao({ x: c.x, y: c.y }, 220, Easing.suaveSaida).chamar(() => {
      a.peca.removerDoPai();
      a.no.levantada = false;
      fn?.();
    });
  }

  _devolverArrasto() {
    const a = this._arrasto;
    if (!a) return;
    this._arrasto = null;
    this.roda.est.sobre = false;
    this._devolver(a);
  }

  // ----------------------------------------------------------------- resposta

  /**
   * A criança levou a ficha `no` ao furo escolhido.
   *   certa   a ficha fica no furo (verde), som de acerto, elogio, e a vez acaba;
   *   errada  1 erro, a ficha fica apagada na bandeja, e a ajuda em degraus (sem perder a partida):
   *     1º  a regra, com os numeradores em verde e os denominadores em roxo na conta e na roleta;
   *     2º  as duas contas soltas, sem o resultado ("9 × 7 = ?  E  3 × 6 = ?");
   *     3º  Médio e Difícil: a vez passa (a conta aparece resolvida, o furo fica livre).
   *         Fácil: a vez NÃO passa; a ficha certa fica marcada e a criança a leva até o furo.
   */
  _responder(no) {
    if (this._fimResolvido || this.fase !== 'responder') return;
    const f = no.ficha;
    const v = this.vez;
    if (f.certa) {
      this.fichas[v.sel] = { dono: 'c', n: f.n, d: f.d };
      this.roda.est.esperando = false;
      this.contaNo.resultado = { n: f.n, d: f.d };
      this.contaNo.corResultado = CORES.okTexto;
      this.contaNo.cores = false;
      this.roda.est.coresConta = null;
      this._efeito('acerto');
      this.roda.retornar('certo', v.sel);
      this._atualizarPlacar();
      this._ligarRelogio(false);
      this._limparBandeja();
      this.fase = 'fimVez';
      const [texto, id, fala] = v.errosVez ? ['CONSEGUIU!', 'conseguiu', 'Conseguiu!'] : ELOGIOS[Math.floor(Math.random() * ELOGIOS.length)];
      this.aviso.mostrar('elogio', texto);
      this._falar(id, fala);
      this._depois(this.regras.esperaFimVezMs, () => this._depoisDaVez('c'));
      return;
    }
    this.erros += 1;
    v.errosVez += 1;
    this.stats.fichasErradas += 1;
    this.stats.porTipo[f.tipo] = (this.stats.porTipo[f.tipo] ?? 0) + 1;
    no.apagada = true;
    no.treme = 0.4;
    this._efeito('erro');
    this.roda.retornar('errado', v.sel);
    const { a, b } = v.conta;
    if (v.errosVez >= this.regras.errosParaPassar) {
      if (this.passaVez) { this._perdeuAVez('erros'); return; }
      // Fácil: marca a ficha certa e a criança a leva (uma vez por conta; os erros seguem contando).
      const certa = this.fichasBandeja.find((x) => x.ficha.certa);
      if (certa && !certa.marcada) { certa.marcada = true; this.stats.fichasMarcadas += 1; }
      this.aviso.mostrar('dica', 'OLHE A FICHA MARCADA. LEVE ATÉ O FURO.');
      this._falar('olheAFichaMarcada', 'Olhe a ficha marcada.');
      return;
    }
    this.stats.dicas += 1;
    if (v.errosVez === 1) {
      this.contaNo.cores = true;
      this.roda.est.coresConta = { n: CORES.verde, d: CORES.roxo };
      this.aviso.mostrar('dica', 'NUMERADOR COM NUMERADOR, DENOMINADOR COM DENOMINADOR.');
      this._falar('numeradorComNumerador', 'Numerador com numerador, denominador com denominador.');
    } else {
      this.aviso.mostrar('dica', `FAÇA AS DUAS CONTAS: ${a.n} × ${b.n} = ? E ${a.d} × ${b.d} = ?`);
      this._falar('facaAsDuasContas', 'Faça as duas contas.');
    }
  }

  /**
   * A vez passa sem ficha: 3 erros (Médio, Difícil) ou o tempo do Difícil acabou. A conta aparece
   * resolvida e o furo fica livre para quem vier.
   */
  _perdeuAVez(motivo) {
    if (this._fimResolvido) return;
    this._devolverArrasto();
    this.fase = 'fimVez';
    this._ligarRelogio(false);
    this._limparBandeja();
    this.roda.est.esperando = false;
    this.roda.est.coresConta = null;
    this.stats.vezesPerdidas += 1;
    if (motivo === 'tempo') this.stats.temposEsgotados += 1;
    const c = this.vez.conta;
    if (c) {
      this.contaNo.cores = false;
      this.contaNo.resultado = { n: c.n, d: c.d };
      this.contaNo.corResultado = CORES.okTexto;
    }
    if (motivo === 'tempo') {
      this.aviso.mostrar('erro', 'O TEMPO ACABOU: A VEZ PASSA.');
      this._falar('tempoAcabou', 'O tempo acabou. A vez passa.');
    } else {
      this.aviso.mostrar('erro', 'TRÊS ERROS: A VEZ PASSA.');
      this._falar('aVezPassa', 'Três erros. A vez passa.');
    }
    this._depois(this.regras.esperaPerdeuMs, () => this._depoisDaVez('c'));
  }

  // --------------------------------------------------------------- computador

  _vezComputador() {
    if (this._fimResolvido) return;
    this.fase = 'cpu';
    this.vez = { quem: 'p', sel: -1, conta: null, ficha: null };
    this.placarNo.vez = 'p';
    this.contaNo.limpar();
    this._limparBandeja();
    this.aviso.mostrar('neutro', 'VEZ DO COMPUTADOR.');
    this._falar('vezDoComputador', 'Vez do computador!');
    this._depois(this.regras.cpuEsperaMs, () => {
      const livres = furosLivres(this.fichas);
      const i = livres[Math.floor(Math.random() * livres.length)];
      const conta = this._conta(i);
      this.vez.sel = i;
      this.vez.conta = conta;
      this.roda.est.sel = i;
      this.contaNo.mostrar(conta);
      this._depois(this.regras.cpuPensaMs, () => {
        const forcado = this.computadorAcertaDeTeste;
        this.computadorAcertaDeTeste = null;
        const tipos = this.nivel.falsas ?? ['cruzada', 'soma', 'invertida'];
        const chance = forcado === true ? 0 : forcado === false ? 1 : this.regras.computadorErra;
        const ficha = fichaDoComputador(conta, tipos, chance);
        this.vez.ficha = ficha;
        if (!ficha.certa) this.stats.errosDoComputador += 1;
        this._voarFichaDoComputador(i, ficha, () => {
          this.fichas[i] = { dono: 'p', n: ficha.n, d: ficha.d };
          this._efeito('pouso');
          this._atualizarPlacar();
          this.contaNo.resultado = { n: ficha.n, d: ficha.d };
          this.contaNo.corResultado = CORES.computadorBorda;
          this.fase = 'conferir';
          this.aviso.mostrar('neutro', 'O COMPUTADOR ACERTOU?');
          this._mostrarBotoes(true);
        });
      });
    });
  }

  /** A ficha laranja sai do meio da bandeja e encolhe até o furo `i`. */
  _voarFichaDoComputador(i, ficha, fn) {
    const peca = new FichaNoAr(ficha, [CORES.computador, CORES.computadorBorda], PAINEL.cx, BANDEJA.y1);
    this.camadaPecas.adicionar(peca);
    this._voando = true;
    const alvo = centroDoFuro(i, RODA.R, this.roda.est.vista);
    Tween.para(peca, { x: RODA.cx + alvo.x, y: RODA.cy + alvo.y, scaleX: 0.42, scaleY: 0.42 }, this.regras.vooMs, Easing.suave);
    this._depois(this.regras.vooMs + 10, () => {
      peca.removerDoPai();
      this._voando = false;
      fn();
    });
  }

  /**
   * A criança conferiu. A ficha errada do computador SAI (o furo fica livre), seja qual for a resposta: a
   * criança não ganha nada calando o erro. Conferir mal não é erro na nota: é treino, no relatório.
   */
  _conferir(disseCerto) {
    if (this.pausada || this.fase !== 'conferir') return;
    this.fase = 'retorno';
    this._mostrarBotoes(false);
    const { conta: c, ficha: f, sel: i } = this.vez;
    const bem = disseCerto === f.certa;
    this.stats.conferencias += 1;
    if (bem) this.stats.conferenciasCertas += 1;
    if (!f.certa && bem) this.stats.errosPegos += 1;
    this._efeito(bem ? 'acerto' : 'erro');
    this.roda.retornar(bem ? 'certo' : 'errado', i);
    const contas = `${c.a.n} × ${c.b.n} = ${c.n} E ${c.a.d} × ${c.b.d} = ${c.d}`;
    let texto;
    if (f.certa) {
      texto = bem ? 'ISSO! ELE ACERTOU.' : `OLHE DE NOVO: ${contas}. ESTÁ CERTO.`;
    } else {
      texto = `${bem ? 'BEM VISTO!' : 'OLHE DE NOVO:'} O CERTO É ${c.n}/${c.d}. A FICHA SAI.`;
      this.contaNo.resultado = { n: c.n, d: c.d };
      this.contaNo.corResultado = CORES.okTexto;
      const ficha = this.fichas[i];
      ficha.alfa = 1;
      Tween.para(ficha, { alfa: 0 }, 600, Easing.suave);
      this._depois(650, () => {
        this.fichas[i] = null;
        this._atualizarPlacar();
        this._depois(this.regras.esperaRetornoMs - 650, () => this._depoisDaVez('p'));
      });
    }
    this.aviso.mostrar(bem ? 'ok' : 'erro', texto);
    this._falar(bem ? (f.certa ? 'isso' : 'bemVisto') : 'olheDeNovo', bem ? (f.certa ? 'Isso!' : 'Bem visto!') : 'Olhe de novo!');
    if (f.certa) this._depois(this.regras.esperaRetornoMs, () => this._depoisDaVez('p'));
  }

  // ---------------------------------------------------------------------- fim

  /**
   * Vai ao resultado. A nota é a da RE-02 (`notaDaPartida`), sobre a meta de 6 fichas por rodada: vitória
   * = fichas − erros; derrota = fichas. Vai pronta em `acertos`. Não passa `estrelas`: a tela deriva a
   * fileira (RE-04), com o gancho `config.estrelas`.
   */
  _terminar(vencedor) {
    if (this._fimResolvido) return;
    this._fimResolvido = true;
    this.fase = 'fim';
    this._devolverArrasto();
    this._mostrarBotoes(false);
    this._ligarRelogio(false);
    this._limparBandeja();
    this.placarNo.vez = null;
    this.placarNo.c = this.acumulado.c;
    this.placarNo.p = this.acumulado.p;
    const vitoria = vencedor === 'crianca';
    const { c, p } = this.acumulado;
    const empateNoTeto = vitoria && c === p;
    this.aviso.mostrar(vitoria ? 'elogio' : 'neutro', vitoria ? 'VOCÊ VENCEU!' : 'O COMPUTADOR VENCEU.');
    this.placar.acertos = notaDaPartida({ vitoria, fichas: c, erros: this.erros, meta: this.meta });
    this.placar.erros = this.erros;
    const resultado = this.placar.paraAva(vitoria, {
      fichasCrianca: c,
      fichasComputador: p,
      fichasErradas: this.stats.fichasErradas,
      errosPorTipo: { ...this.stats.porTipo },
      dicas: this.stats.dicas,
      fichasMarcadas: this.stats.fichasMarcadas,
      vezesPerdidas: this.stats.vezesPerdidas,
      temposEsgotados: this.stats.temposEsgotados,
      girosDaVista: this.stats.girosDaVista,
      conferencias: this.stats.conferencias,
      conferenciasCertas: this.stats.conferenciasCertas,
      errosDoComputador: this.stats.errosDoComputador,
      errosPegos: this.stats.errosPegos,
      rodadas: this.rodada,
      rodadasExtras: this.extras,
      empateNoTeto,
      tempoPorVez: this.tempoVez,
    });
    this.resultadoFinal = resultado;
    Tween.removerDe(this.relogio);
    this._pendente = null;
    Tween.de(this.relogio).esperar(1600).chamar(() => this.irPara('resultado', { nivel: this.nivel, resultado }));
  }

  // ------------------------------------------------------------ pausa e ajuda

  pausar() {
    if (this._fimResolvido || this.pausada) return;
    this._devolverArrasto();
    Tween.pausarTodos();
    this.pausada = true;
    this.roda.est.hover = -1;
    this._cursor(false);
    this.pausa.abrir();
  }

  /** Ajuda: o tutorial por cima da partida, sem perdê-la (RE-05). O relógio do Difícil para junto. */
  pedirAjuda() {
    if (this._fimResolvido || this.pausada) return;
    this._devolverArrasto();
    Tween.pausarTodos();
    this.pausada = true;
    this.roda.est.hover = -1;
    this._cursor(false);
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
    const livre = this._vistaLivre();
    for (const b of this.botoesGiro) if (b.habilitado !== livre) b.definirHabilitado(livre);
    const hover = this._furoDoMouse();
    this.roda.est.hover = hover;
    let sobSeta = false;
    for (const b of this.botoesGiro) {
      b.sob = !!this._mouse && b.habilitado && b.contemPontoLocal(this._mouse.x - RODA.cx, this._mouse.y - RODA.cy);
      sobSeta = sobSeta || b.sob;
    }
    this._cursor(hover >= 0 || sobSeta);
    if (this.tempoAtivo && (this.fase === 'escolher' || this.fase === 'responder') && !this._voando) {
      this.tempoResta = Math.max(0, this.tempoResta - dt);
      this.relogioNo.resta = this.tempoResta;
      if (this.tempoResta <= 0) {
        this.tempoAtivo = false;
        this._perdeuAVez('tempo');
      }
    }
  }

  aoSair() {
    Tween.removerTodos();
  }
}
