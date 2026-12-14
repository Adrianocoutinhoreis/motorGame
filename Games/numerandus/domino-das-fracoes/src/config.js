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
 * Difícil, quem começa é quem tem a carroça de maior valor (a tela mostra a comparação).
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
   *   `dicaApos`  depois de tantos erros seguidos, as pedras que servem se levantam na mão (0 = nunca)
   *   `comecaPorComparacao`  quem começa a rodada é a carroça de maior valor (no Fácil, a criança sempre)
   *   `tempo`     segundos por vez (0 = sem relógio). Só o Difícil; ao acabar, a vez passa (como PASSAR)
   *   `girarManual`  a criança vira a peça (toque de novo na peça escolhida) em vez de o jogo orientar sozinho.
   *               Aprovado no Fácil (04/12/2026) e estendido aos três níveis.
   * `meta`: as pedras que a criança tem para pôr (7 por rodada × 3), a base da nota (RE-02).
   */
  niveis: [
    { id: 1, nome: 'Fácil', descricao: 'Mesmo valor', amostra: 'Uma cor por valor', cor: '#16A34A', meta: 21, vidas: 0, conjunto: 'facil', porValor: true, dicaApos: 2, comecaPorComparacao: false, tempo: 0, girarManual: true },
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

/** Passo 3 — a ponta com três espaços (→ ↑ ↓); o dedinho leva uma pedra até o de baixo, onde ela fica em pé (ciclo de 5 s). */
function desenharPassoEspaco(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  // Medido pela altura da área: o espaço de cima e o de baixo vão 2,5 meias pedras acima e abaixo do centro
  // (u = 16% da altura deixa 10% de margem em cima e embaixo); antes eles saíam do quadro.
  const u = Math.min(a * 0.16, 46);
  const cx = l * 0.42;
  const cy = a * 0.5;
  // a fila: duas pedras deitadas terminando na ponta 1/4
  desenharPedra(ctx, cx - u * 4, cy - u / 2, u * 2, u * 1.04, H(0, 1, 6, 'desenho'), H(3, 1, 2, 'num'), { porValor: true });
  desenharPedra(ctx, cx - u * 2, cy - u / 2, u * 2, u * 1.04, H(3, 1, 2, 'desenho'), H(1, 1, 4, 'num'), { porValor: true });
  const chegou = tc > 3.0;
  const mira = tc > 2.2 && !chegou;
  desenharEspaco(ctx, cx, cy - u / 2, u * 2, u, 'E', { reto: true });
  desenharEspaco(ctx, cx - u, cy - u * 2.5, u, u * 2, 'N', { reto: false });
  if (!chegou) desenharEspaco(ctx, cx - u, cy + u / 2, u, u * 2, 'S', { reto: false, mira });
  // A pedra da mão, DEITADA como na partida (2:1), sai do lado direito e vai até o espaço de baixo, onde pousa em
  // pé. Medida pelo centro: o centro da pedra deitada vai até o centro do espaço (1 × 2 meias pedras).
  const k = suave(trecho(tc, 1.0, 2.8));
  const sx = l * 0.74 + u; const sy = cy - u * 0.5;
  const ex = cx - u + u / 2; const ey = cy + u / 2 + u;
  if (chegou) {
    desenharPedra(ctx, cx - u, cy + u / 2, u, u * 2.04, H(1, 1, 4, 'num'), H(4, 2, 3, 'desenho'), { porValor: true });
  } else {
    const px = sx + (ex - sx) * k;
    const py = sy + (ey - sy) * k;
    desenharPedra(ctx, px - u, py - u * 0.52, u * 2, u * 1.04, H(1, 1, 4, 'num'), H(4, 2, 3, 'desenho'), { porValor: true, sombra: true, destaque: mira ? CORES.serve : null });
    // o dedinho à direita da pedra, apontando para ela (a mão fica no espaço livre, dentro do quadro)
    if (tc > 0.6) desenharDedo(ctx, px + u + 6, py, Math.min(a * 0.2, u * 1.4), suave(trecho(tc, 0.6, 0.9)), APONTA.esquerda);
    // O selo de girar, o mesmo da peça escolhida na partida (canto de cima, à direita): ensina o toque que vira a pedra.
    if (tc < 1.0) {
      ctx.save();
      ctx.globalAlpha *= suave(trecho(tc, 0.3, 0.6));
      desenharGirar(ctx, px + u - 7, py - u * 0.52 + 7, Math.min(13, Math.max(9, u * 0.24)));
      ctx.restore();
    }
  }
  const legenda = chegou ? 'ENCAIXOU!' : tc < 1.0 ? 'VIRE A PEÇA SE PRECISAR' : 'ESCOLHA O ESPAÇO';
  escrever(ctx, legenda, l * 0.8, a * 0.16, Math.round(a * 0.075), chegou ? CORES.serve : CORES.tinta);
}

/** Passo 4 — nenhuma pedra serve na ponta 5/6: o dedinho toca PASSAR (ciclo de 4,4 s). */
function desenharPassoPassar(ctx, l, a, t) {
  const d = 4.4;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const u = Math.min(a * 0.2, 52);
  const y = a * 0.3;
  desenharPedra(ctx, l * 0.2, y, u * 2, u * 1.04, H(1, 1, 4, 'num'), H(6, 5, 6, 'desenho'), { porValor: true });
  escrever(ctx, 'A PONTA É 5/6', l * 0.2 + u, y + u * 1.6, Math.round(a * 0.07), CORES.tinta);
  // a mão sem 5/6
  const mao = [[H(0, 1, 6, 'num'), H(2, 1, 3, 'desenho')], [H(3, 1, 2, 'desenho'), H(5, 3, 4, 'num')], [H(1, 1, 4, 'desenho'), H(4, 2, 3, 'num')]];
  // a mão, deitada como na partida (2:1), numa fileira
  mao.forEach(([p, q], i) => desenharPedra(ctx, l * 0.4 + i * u * 2.3, a * 0.22, u * 2, u * 1.04, p, q, { porValor: true }));
  const bw = Math.min(l * 0.16, 170);
  const bh = Math.min(a * 0.22, 60);
  const bx = l * 0.78 - bw / 2;
  const by = a * 0.55;
  const apertado = tc > 1.6 && tc < 1.9;
  ctx.save();
  ctx.fillStyle = apertado ? CORES.ouro : 'rgba(255,255,255,0.12)';
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, bh / 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  escrever(ctx, 'PASSAR', bx + bw / 2, by + bh / 2, Math.round(bh * 0.4), apertado ? CORES.ouroTexto : CORES.tinta);
  const alfa = Math.min(trecho(tc, 0.6, 0.9), 1 - trecho(tc, 2.2, 2.5));
  if (alfa > 0) desenharDedo(ctx, bx + bw + 8 - (apertado ? 6 : 0), by + bh / 2, a * 0.2, alfa, APONTA.esquerda);
  if (tc > 2.0) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 2.0, 2.4));
    escrever(ctx, 'A VEZ VAI PARA O COMPUTADOR', l * 0.62, a * 0.86, Math.round(a * 0.07), CORES.tintaSuave);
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
