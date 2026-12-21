/**
 * config.js — o "formulário" do Dominó das Frações.
 *
 * Baseado no vídeo de instrução do dominó das frações (1 min 22 s, narrado — transcrição em
 * docs/REGRAS-DOMINO-DAS-FRACOES.md) e na foto das pedras do dominó físico: é o dominó de sempre, mas cada pedra
 * tem uma fração em NÚMERO numa metade e uma em DESENHO na outra; encaixa quando as metades que se tocam valem o
 * mesmo. No vídeo, de 2 a 4 jogadores com 7 pedras cada e compra do monte.
 *
 * Aqui a criança joga contra o computador, em 3 rodadas, SEM compra (quem não tem pedra que sirva passa); a
 * rodada termina quando alguém bate ou quando tranca, e vence quem tiver menos pedras na mão. No Médio e no
 * Difícil, quem começa é quem tem a carroça de maior valor e abre com ela (a criança acha qual é).
 *
 * Público: 5º e 6º ano (frações: representação, equivalência e comparação).
 *
 * Especificação: docs/REGRAS-DOMINO-DAS-FRACOES.md. Regras, layout e retorno conferidos antes num protótipo
 * jogável (artifact "Dominó das Frações", 03/12/2026), mobile primeiro, em paisagem.
 */
import { CORES, escrever, desenharPedra, desenharPedraVirada, desenharEspaco, desenharEstrela, desenharDedo, desenharGirar, APONTA } from './desenho.js';

export default {
  // ------------------------------------------------------------- identidade
  /** Slug ESTÁVEL. Vai no campo `jogo` da mensagem do AVA — não mude depois de publicar. */
  slug: 'domino-das-fracoes',
  titulo: 'Dominó das Frações',
  subtitulo: 'Encaixe as frações que valem o mesmo',

  objetivo: 'Frações: reconhecer a mesma fração em número e em desenho, frações equivalentes (1/2 = 2/4) e '
    + 'comparar frações (quem começa a rodada).',
  faixaEtaria: '10 a 12 anos (5º e 6º ano)',

  // -------------------------------------------------------------- exibição
  largura: 1280,
  altura: 720,
  corLetterbox: '#0B1F1A',

  /** O feltro verde do Subtraindo o Dominó: as pedras brancas da foto sumiriam sobre branco. */
  tema: 'feltro',

  /** Regra RE-01: todo texto exibido em CAIXA ALTA. */
  textoEmCaixaAlta: true,

  unidadePlacar: { singular: 'pedra', plural: 'pedras' },

  /** Como na Roleta: a tela final mostra o título e as estrelas; a nota vai ao AVA em `acertos`. */
  mostrarPlacarTexto: false,

  /** Vitória: 5 estrelas; derrota e empate pela regra comum (RE-04). A nota que vai ao AVA não muda. */
  estrelas: (resultado, padrao) => (resultado.vitoria ? 5 : padrao),

  // ----------------------------------------------------------------- níveis
  /**
   * Os três níveis têm o mesmo gesto (arrastar a pedra até um espaço da ponta) e as mesmas 3 rodadas. Muda:
   *   `conjunto`  os valores das pedras (src/regras.js, CONJUNTOS): Fácil e Médio 1/6 a 5/6; Difícil, oitavos.
   *               No Médio e no Difícil as metades vêm em formas EQUIVALENTES (2/4 no lugar de 1/2).
   *   `porValor`  cada valor sempre na mesma cor (só o Fácil: ajuda a ligar desenho e número)
   *   `dicaApos`  depois de tantas tentativas erradas seguidas, o jogo mostra uma combinação (pedra levantada + espaço em destaque) (0 = nunca)
   *   `comecaPorComparacao`  quem começa a rodada é a carroça de maior valor (no Fácil, a criança sempre)
   *   `tempo`     segundos por vez (0 = sem relógio). Só o Difícil; ao acabar, a vez passa (como PASSAR)
   *   `girarManual`  a criança vira a peça (toque de novo na peça escolhida) para escolher a metade que prefere
   *               encostar. Se a metade virada não servir e a outra servir, o jogo usa a outra e gira sozinho.
   *               Aprovado no Fácil (04/12/2026) e estendido aos três níveis.
   * `meta`: as pedras que a criança tem para pôr (7 por rodada × 3), a base da nota (RE-02).
   */
  niveis: [
    { id: 1, nome: 'Fácil', descricao: 'Mesmo valor', amostra: 'Uma cor por valor', cor: '#16A34A', meta: 21, vidas: 0, conjunto: 'facil', porValor: true, dicaApos: 3, comecaPorComparacao: false, tempo: 0, girarManual: true },
    { id: 2, nome: 'Médio', descricao: 'Equivalentes', amostra: '1/2 = 2/4', cor: '#F59E0B', meta: 21, vidas: 0, conjunto: 'medio', porValor: false, dicaApos: 0, comecaPorComparacao: true, tempo: 0, girarManual: true },
    { id: 3, nome: 'Difícil', descricao: 'Oitavos e relógio', amostra: '30 s por vez', cor: '#DC2626', meta: 21, vidas: 0, conjunto: 'dificil', porValor: false, dicaApos: 0, comecaPorComparacao: true, tempo: 30, girarManual: true },
  ],

  /**
   * Regras ajustáveis (docs/REGRAS-DOMINO-DAS-FRACOES.md).
   *   rodadas, maxExtras   3 rodadas; empatado nelas, até 2 extras (empatado nelas, a partida empata)
   *   porMao               pedras de cada um (7, como no vídeo); as outras 14 ficam fora (sem compra)
   *   cpuPensaMs           quanto o computador "pensa" antes de jogar; vooMs o voo da pedra dele até a mesa
   *   distribuirMs         o intervalo entre uma pedra e a próxima na distribuição; vooDistribuirMs o voo
   */
  regras: { rodadas: 3, maxExtras: 2, porMao: 7, cpuPensaMs: 1000, vooMs: 520, distribuirMs: 150, vooDistribuirMs: 420 },

  // --------------------------------------------------------------- tutorial
  /**
   * 5 passos, servindo ao "COMO JOGAR" do menu e à AJUDA dentro da partida (regra RE-05). O motor fala
   * `titulo + '. ' + texto` de cada passo pelo id `tutorialTela1..5`. Gravados os 5 (14/12/2026, ver `assets`
   * abaixo). Se um texto mudar, a narração precisa ser regravada: o passo 3 mudou em 04/12 e a gravação é a nova.
   */
  tutorial: [
    {
      titulo: 'A pedra',
      fala: 'tutorialTela1',
      texto: 'Cada pedra tem uma fração em número e outra em desenho. No desenho, vale a parte pintada.',
      desenho: (ctx, l, a, t) => desenharPassoPedra(ctx, l, a, t),
    },
    {
      titulo: 'Encaixe o mesmo valor',
      fala: 'tutorialTela2',
      texto: 'A metade que encosta na ponta tem de valer o mesmo: o número 3/4 com o desenho de 3/4.',
      desenho: (ctx, l, a, t) => desenharPassoEncaixe(ctx, l, a, t),
    },
    {
      titulo: 'Escolha o espaço',
      fala: 'tutorialTela3',
      texto: 'Toque na pedra para escolher e de novo para virar. Arraste até um espaço da ponta: reto, para cima ou para baixo.',
      desenho: (ctx, l, a, t) => desenharPassoEspaco(ctx, l, a, t),
    },
    {
      titulo: 'Sem pedra? Passe a vez',
      fala: 'tutorialTela4',
      texto: 'Se nenhuma pedra encaixa nas pontas, toque em PASSAR.',
      desenho: (ctx, l, a, t) => desenharPassoPassar(ctx, l, a, t),
    },
    {
      titulo: 'Menos pedras vence',
      fala: 'tutorialTela5',
      texto: 'A rodada acaba quando alguém bate ou ninguém joga. Quem levar mais estrelas vence!',
      desenho: (ctx, l, a, t) => desenharPassoRodadas(ctx, l, a, t),
    },
  ],

  // ------------------------------------------------------------------ áudio
  /**
   * Reaproveitados da coleção (os mesmos arquivos da Roleta e do Cubra Nove, fichas em assets/audio-transcricao/):
   * os efeitos e as falas "muito bem", "sua vez" e "vez do computador". O resto (tutorial, rodadas, retorno) ainda
   * não foi gravado: a cena já pede cada id (lista no README) e, sem o arquivo, fica muda nesse ponto.
   */
  assets: [
    { id: 'acertoSOS', src: './assets/audio/acertoSOS.wav' },
    { id: 'erroSOS', src: './assets/audio/erroSOS.wav' },
    { id: 'somErro', src: './assets/audio/error.MP3' },
    { id: 'somProgresso', src: './assets/audio/progresso.mp3' },
    { id: 'somConta', src: './assets/audio/soltar_peca.mp3' },
    { id: 'muitoBem', src: './assets/audio/falas/muitoBem.wav' },
    { id: 'suaVez', src: './assets/audio/falas/suaVez.wav' },
    { id: 'vezDoComputador', src: './assets/audio/falas/vezDoComputador.wav' },
    // A narração do tutorial (gravada em 14/12/2026): os arquivos 01 a 05 seguem a ordem dos passos.
    { id: 'tutorialTela1', src: './assets/audio/tutorial/01.wav' },
    { id: 'tutorialTela2', src: './assets/audio/tutorial/02.wav' },
    { id: 'tutorialTela3', src: './assets/audio/tutorial/03.wav' },
    { id: 'tutorialTela4', src: './assets/audio/tutorial/04.wav' },
    { id: 'tutorialTela5', src: './assets/audio/tutorial/05.wav' },
  ],

  /** Sem mascote: as pedras são os personagens. */
  mascote: { telas: [] },

  audio: {
    musica: null,
    clique: null,
    acerto: 'somProgresso',
    erro: 'somErro',
    vitoria: 'acertoSOS',
    derrota: 'erroSOS',
    /** A pedra pousando na mesa. */
    pouso: 'somConta',
    abertura: null,
  },

  // -------------------------------------------------------------------- AVA
  /** Levar mais rodadas que o computador vence; menos é derrota (registrada). */
  registrarDerrota: true,
};

// ---------------------------------------------------------------------------
// Desenho do tutorial — as mesmas pedras da partida, sobre o mesmo feltro. A área é larga e baixa (~980 × 270).
// O tutorial também é a AJUDA durante a partida.
// ---------------------------------------------------------------------------

const H = (cls, num, den, rep) => ({ cls, num, den, rep });
const limitar = (x) => Math.max(0, Math.min(1, x));
const trecho = (t, ini, fim) => limitar((t - ini) / (fim - ini));
const suave = (k) => k * k * (3 - 2 * k);
const ciclo = (t, c) => ((t % c) + c) % c;

/** O fundo do passo: o feltro, com o conteúdo sumindo no fim do ciclo. */
function fundo(ctx, l, a, tc, duracao) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, l, a);
  g.addColorStop(0, CORES.feltro);
  g.addColorStop(1, CORES.feltroClaro);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(4, 4, l - 8, a - 8, 20);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha *= 1 - trecho(tc, duracao - 0.35, duracao);
}

/** Passo 1 — uma pedra grande: o desenho de 3/4 e o número 1/2, com as legendas (ciclo de 4 s). */
function desenharPassoPedra(ctx, l, a, t) {
  const d = 4;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const s = Math.min(a * 0.62, 170);
  const x = l * 0.3 - s;
  const y = a / 2 - s / 2;
  desenharPedra(ctx, x, y, s * 2, s * 1.04, H(5, 3, 4, 'desenho'), H(3, 1, 2, 'num'), { porValor: true, sombra: true });
  const k1 = suave(trecho(tc, 0.4, 0.9));
  const k2 = suave(trecho(tc, 1.4, 1.9));
  ctx.save();
  ctx.globalAlpha *= k1;
  escrever(ctx, 'DESENHO: 3 DE 4 PARTES PINTADAS', l * 0.7, a * 0.36, Math.round(a * 0.075), CORES.tinta);
  escrever(ctx, '= 3/4', l * 0.7, a * 0.5, Math.round(a * 0.1), CORES.ouro);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha *= k2;
  escrever(ctx, 'NÚMERO: 1/2', l * 0.7, a * 0.68, Math.round(a * 0.075), CORES.tinta);
  ctx.restore();
}

/** Passo 2 — a pedra 3/4 desliza e encosta no desenho de 3/4 da ponta (ciclo de 4,4 s). */
function desenharPassoEncaixe(ctx, l, a, t) {
  const d = 4.4;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const s = Math.min(a * 0.42, 110);
  const y = a / 2 - s / 2;
  const x0 = l / 2 - s * 2;
  desenharPedra(ctx, x0, y, s * 2, s * 1.04, H(0, 1, 6, 'num'), H(5, 3, 4, 'desenho'), { porValor: true });
  const k = suave(trecho(tc, 0.6, 1.8));
  const xIni = l - s * 2.6;
  const xFim = x0 + s * 2;
  const xm = xIni + (xFim - xIni) * k;
  desenharPedra(ctx, xm, y - (1 - k) * 18, s * 2, s * 1.04, H(5, 3, 4, 'num'), H(2, 1, 3, 'desenho'), { porValor: true, sombra: k < 1 });
  if (tc > 1.9) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 1.9, 2.3));
    escrever(ctx, '3/4 COM 3/4: ENCAIXA!', l / 2, a * 0.16, Math.round(a * 0.085), CORES.serve);
    ctx.restore();
  }
}

/**
 * A faixa da mão e o PASSAR, na MESMA disposição da partida: a mesa em cima, a mão numa faixa embaixo (pedras
 * deitadas, numa fileira, na largura toda) e o PASSAR grande no meio de baixo da mesa, só quando acende (a posição que
 * a criança vai encontrar no jogo; com jogada na mão, ele nem aparece).
 *   pedras       as pedras da mão, [[metade a, metade b], …]
 *   escondida    o índice da pedra que está sendo arrastada (fica esmaecida na mão, como na partida)
 *   sobe         o índice da pedra escolhida (sobe e ganha o contorno branco)
 *   passar       'apagado' (há jogada) | 'aceso' | 'apertado'
 * Devolve onde cada coisa ficou, para o passo desenhar o resto por cima.
 */
function faixaDaMao(ctx, l, a, pedras, { escondida = -1, sobe = -1, passar = 'apagado' } = {}) {
  const fx = l * 0.05;
  const fy = a * 0.7;
  const fw = l * 0.9;
  const fh = a * 0.27;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  const alt = fh * 0.7;
  const larg = (alt / 1.07) * 2;
  const vao = 10;
  const total = pedras.length * larg + Math.max(0, pedras.length - 1) * vao;
  const x0 = fx + fw / 2 - total / 2;
  const y0 = fy + (fh - alt) / 2 + fh * 0.07;
  const slots = pedras.map((_, i) => ({ x: x0 + i * (larg + vao), y: y0, w: larg, h: alt }));
  pedras.forEach(([p, q], i) => {
    const s = slots[i];
    ctx.save();
    if (i === escondida) ctx.globalAlpha *= 0.25;
    const dy = i === sobe ? -fh * 0.1 : 0;
    desenharPedra(ctx, s.x, s.y + dy, s.w, s.h, p, q, { porValor: true, sombra: i === sobe, destaque: i === sobe ? 'rgba(255, 255, 255, 0.95)' : null });
    ctx.restore();
  });
  if (passar === 'apagado') return { slots, faixa: { x: fx, y: fy, w: fw, h: fh }, passar: null };
  const bw = l * 0.2;
  const bh = fh * 0.82;
  const bx = l / 2 - bw / 2;
  const by = fy - bh - a * 0.03;
  ctx.save();
  ctx.fillStyle = CORES.ouro;
  ctx.strokeStyle = '#B8860B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by + (passar === 'apertado' ? 3 : 0), bw, bh, bh * 0.3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  escrever(ctx, 'PASSAR', bx + bw / 2, by + bh / 2 + (passar === 'apertado' ? 3 : 0), Math.round(bh * 0.36), CORES.ouroTexto);
  ctx.restore();
  return { slots, faixa: { x: fx, y: fy, w: fw, h: fh }, passar: { x: bx, y: by, w: bw, h: bh } };
}

/**
 * Passo 3 — a ponta com três espaços (→ ↑ ↓). A pedra da MÃO (na faixa de baixo, como na partida) é escolhida (sobe e
 * mostra o selo de girar) e o dedinho a leva até o espaço de baixo, onde ela pousa em pé (ciclo de 5 s).
 */
function desenharPassoEspaco(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  // A mesa fica na parte de cima (até 66% da altura) e a mão na faixa de baixo; os espaços de cima e de baixo vão
  // 2,5 meias pedras do centro (u = 12,5% da altura deixa margem dos dois lados).
  const u = Math.min(a * 0.125, 36);
  const cx = l * 0.45;
  const cy = a * 0.355; // o espaço de cima (2,5 meias pedras acima) fica a ~12 px da borda do quadro
  desenharPedra(ctx, cx - u * 4, cy - u / 2, u * 2, u * 1.04, H(0, 1, 6, 'desenho'), H(3, 1, 2, 'num'), { porValor: true });
  desenharPedra(ctx, cx - u * 2, cy - u / 2, u * 2, u * 1.04, H(3, 1, 2, 'desenho'), H(1, 1, 4, 'num'), { porValor: true });
  const chegou = tc > 3.0;
  const arrastando = tc >= 1.0 && !chegou;
  const mira = tc > 2.2 && !chegou;
  const escolhendo = tc >= 0.4 && tc < 1.0;
  desenharEspaco(ctx, cx, cy - u / 2, u * 2, u, 'E', { reto: true });
  desenharEspaco(ctx, cx - u, cy - u * 2.5, u, u * 2, 'N', { reto: false });
  if (!chegou) desenharEspaco(ctx, cx - u, cy + u / 2, u, u * 2, 'S', { reto: false, mira });
  const escolhida = [H(1, 1, 4, 'num'), H(4, 2, 3, 'desenho')];
  const mao = [
    [H(0, 1, 6, 'num'), H(2, 1, 3, 'desenho')],
    [H(3, 1, 2, 'desenho'), H(5, 3, 4, 'num')],
    escolhida,
    [H(4, 2, 3, 'desenho'), H(0, 1, 6, 'num')],
    [H(5, 3, 4, 'desenho'), H(1, 1, 4, 'num')],
  ];
  const faixa = faixaDaMao(ctx, l, a, chegou ? mao.filter((p) => p !== escolhida) : mao, {
    escondida: arrastando ? 2 : -1, sobe: escolhendo ? 2 : -1,
  });
  const s = faixa.slots[2];
  if (chegou) {
    desenharPedra(ctx, cx - u, cy + u / 2, u, u * 2.04, escolhida[0], escolhida[1], { porValor: true });
  } else if (!arrastando) {
    // escolhida, na mão: o dedinho toca nela e aparece o selo de girar
    if (tc > 0.2) desenharDedo(ctx, s.x + s.w + 6, s.y + s.h * 0.78, Math.min(a * 0.2, 54), suave(trecho(tc, 0.2, 0.5)), APONTA.esquerda);
    if (escolhendo) {
      ctx.save();
      ctx.globalAlpha *= suave(trecho(tc, 0.4, 0.7));
      desenharGirar(ctx, s.x + s.w - 7, s.y - faixa.faixa.h * 0.1 + 7, Math.min(13, Math.max(9, u * 0.36)));
      ctx.restore();
    }
  } else {
    // arrastando: a pedra sobe da mão até o centro do espaço de baixo, sempre deitada (como na mão)
    const k = suave(trecho(tc, 1.0, 2.8));
    const sx = s.x + s.w / 2;
    const sy = s.y + s.h / 2;
    const ex = cx - u / 2;
    const ey = cy + u * 1.5;
    const px = sx + (ex - sx) * k;
    const py = sy + (ey - sy) * k;
    desenharPedra(ctx, px - s.w / 2, py - s.h / 2, s.w, s.h, escolhida[0], escolhida[1], { porValor: true, sombra: true, destaque: mira ? CORES.serve : null });
    desenharDedo(ctx, px + s.w / 2 + 6, py, Math.min(a * 0.2, 54), 1, APONTA.esquerda);
  }
  const legenda = chegou ? 'ENCAIXOU!' : tc < 1.0 ? 'VIRE A PEÇA SE PRECISAR' : 'ESCOLHA O ESPAÇO';
  escrever(ctx, legenda, l * 0.8, a * 0.16, Math.round(a * 0.075), chegou ? CORES.serve : CORES.tinta);
}

/**
 * Passo 4 — nenhuma pedra da mão serve na ponta 5/6: o PASSAR acende, no canto de baixo à direita como na partida,
 * e o dedinho o toca (ciclo de 4,4 s).
 */
function desenharPassoPassar(ctx, l, a, t) {
  const d = 4.4;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const u = Math.min(a * 0.125, 36);
  const cx = l * 0.45;
  const cy = a * 0.24;
  // a ponta na mesa (em cima)
  desenharPedra(ctx, cx - u, cy - u / 2, u * 2, u * 1.04, H(1, 1, 4, 'num'), H(6, 5, 6, 'desenho'), { porValor: true });
  // ao lado da pedra (embaixo ela ficaria colada no PASSAR, que agora aparece no meio de baixo da mesa)
  escrever(ctx, 'A PONTA É 5/6', cx - u - 10, cy + u * 0.52, Math.round(a * 0.07), CORES.tinta, 'right');
  // a mão (embaixo), sem nenhuma pedra com 5/6
  const mao = [
    [H(0, 1, 6, 'num'), H(2, 1, 3, 'desenho')],
    [H(3, 1, 2, 'desenho'), H(5, 3, 4, 'num')],
    [H(1, 1, 4, 'desenho'), H(4, 2, 3, 'num')],
  ];
  const apertado = tc > 1.6 && tc < 1.9;
  const faixa = faixaDaMao(ctx, l, a, mao, { passar: apertado ? 'apertado' : 'aceso' });
  const b = faixa.passar;
  const alfa = Math.min(trecho(tc, 0.6, 0.9), 1 - trecho(tc, 2.2, 2.5));
  if (alfa > 0) desenharDedo(ctx, b.x + b.w + 8 - (apertado ? 6 : 0), b.y + b.h / 2, Math.min(a * 0.2, 54), alfa, APONTA.esquerda);
  if (tc > 2.0) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 2.0, 2.4));
    escrever(ctx, 'A VEZ VAI PARA O COMPUTADOR', l * 0.72, a * 0.3, Math.round(a * 0.07), CORES.tintaSuave);
    ctx.restore();
  }
}

/** Passo 5 — trancou: você com 1 pedra, o computador com 3; a estrela da rodada acende (ciclo de 5 s). */
function desenharPassoRodadas(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const u = Math.min(a * 0.18, 46);
  escrever(ctx, 'VOCÊ', l * 0.25, a * 0.2, Math.round(a * 0.075), CORES.tinta);
  desenharPedra(ctx, l * 0.25 - u, a * 0.34, u * 2, u * 1.04, H(0, 1, 6, 'num'), H(3, 1, 2, 'desenho'), { porValor: true });
  escrever(ctx, 'COMPUTADOR', l * 0.5, a * 0.2, Math.round(a * 0.075), CORES.tinta);
  for (let i = 0; i < 3; i++) desenharPedraVirada(ctx, l * 0.5 - u * 1.8 + i * u * 1.25, a * 0.3, u, u * 2.04);
  const r = Math.min(a * 0.09, 24);
  const acende = tc > 1.6;
  for (let i = 0; i < 3; i++) desenharEstrela(ctx, l * 0.78 + (i - 1) * r * 2.6, a * 0.4, r, i === 0 && acende ? 'sua' : i === 0 ? 'atual' : 'vem');
  if (acende) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 1.6, 2.0));
    escrever(ctx, 'MENOS PEDRAS: A RODADA É SUA!', l / 2, a * 0.84, Math.round(a * 0.085), CORES.ouro);
    ctx.restore();
  }
}
