/**
 * config.js — o "formulário" da Roleta da Multiplicação.
 *
 * Baseado no vídeo de instrução "ROLETA DA MULTIPLICAÇÃO DE FRAÇÕES" (43 s, narrado — transcrição em
 * docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md): uma roleta com dois anéis de frações que giram (o menor com
 * "×") e um anel azul com 12 furos; em cada furo entra a ficha com o resultado da conta da frente, sem
 * simplificar. "Numerador com numerador, denominador com denominador."
 *
 * A criança joga contra o computador (no vídeo, dupla contra dupla): as duas rodas giram, cada um põe a
 * sua ficha num furo por vez, e a criança confere a do computador, que erra de propósito 1 vez em 4.
 * Vence quem juntar mais fichas em duas rodadas. No Difícil, 60 s por vez (o cronômetro do vídeo).
 *
 * Público: 5º e 6º ano — a primeira faixa da coleção acima dos 8 anos (ver o README do jogo).
 *
 * Especificação: docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md. Regras, layout e retorno conferidos antes num
 * protótipo jogável (artifact "Roleta da Multiplicação", 18/11/2026).
 *
 * Leia junto: docs/METODO-JOGOS-NUMERANDUS.md, docs/CONTRATO-AVA.md e docs/REGRAS-EDUCACIONAIS.md
 */
import {
  CORES, PALETAS_FICHA, escrever, desenharRoleta, desenharFicha, desenharFracao, desenharVezes, desenharIgual,
  desenharDedo, desenharOndaToque, desenharBotaoMini, centroDoFuro, desenharSetaCurva, desenharEstrela, APONTA,
} from './desenho.js';

export default {
  // ------------------------------------------------------------- identidade
  /** Slug ESTÁVEL. Vai no campo `jogo` da mensagem do AVA — não mude depois de publicar. */
  slug: 'roleta-da-multiplicacao',
  titulo: 'Roleta da Multiplicação',
  subtitulo: 'Multiplicação de frações',

  objetivo: 'Multiplicação de frações: numerador com numerador, denominador com denominador, e '
    + 'reconhecer os erros mais comuns (multiplicar em cruz, somar, inverter).',
  faixaEtaria: '10 a 12 anos (5º e 6º ano)',

  // -------------------------------------------------------------- exibição
  largura: 1280,
  altura: 720,
  corLetterbox: '#E3E7EF',

  /** Tema próprio ('roleta', ver `engine/ui/Background.js`): a toalha branca da mesa do vídeo. */
  tema: 'roleta',

  /** Regra RE-01: todo texto exibido em CAIXA ALTA. */
  textoEmCaixaAlta: true,

  unidadePlacar: { singular: 'ficha', plural: 'fichas' },

  /** Como no Cubra Nove: a tela final mostra o título e as estrelas; a nota vai ao AVA em `acertos`. */
  mostrarPlacarTexto: false,

  /**
   * As estrelas da tela final (gancho `config.estrelas`, motor 1.4.1). Vence quem junta MAIS fichas, e a
   * nota da vitória desconta os erros (RE-02): vitória 5 estrelas; derrota e empate no teto pela regra
   * comum. A nota que vai ao AVA não muda.
   */
  estrelas: (resultado, padrao) => (resultado.vitoria && !resultado.extras?.empateNoTeto ? 5 : padrao),

  // ----------------------------------------------------------------- níveis
  /**
   * Os três níveis têm as mesmas duas rodadas e o mesmo gesto (arrastar a ficha até o furo). Muda:
   *   `max`       o maior número nas frações da roleta (Fácil 1 a 5; Médio e Difícil 1 a 9, como no vídeo)
   *   `opcoes`    quantas fichas a bandeja oferece para a conta (a certa e as falsas)
   *   `falsas`    os erros que viram fichas falsas, em ordem (ver `fichasFalsas` em regras.js); o que
   *               faltar é completado com fichas "quase certas"
   *   `tempo`     segundos por vez (0 = sem relógio). Só o Difícil: exceção registrada à regra "nunca use
   *               cronômetro" (pedido do humano, 18/11/2026), com barra calma e a vez passando ao acabar
   *   `passaVez`  com 3 erros na vez, a vez passa (Médio, Difícil). No Fácil a vez NÃO passa: o jogo marca a
   *               ficha certa e a criança a leva até o furo (a mesma decisão do Cubra Nove)
   * `amostra` cabe numa linha da faixa colorida do cartão: ~14 letras no máximo.
   */
  niveis: [
    { id: 1, nome: 'Fácil', descricao: 'Números até 5', amostra: '3 fichas', cor: '#16A34A', meta: 12, vidas: 0, max: 5, opcoes: 3, falsas: ['soma', 'cruzada'], tempo: 0, passaVez: false },
    { id: 2, nome: 'Médio', descricao: 'Números até 9', amostra: '4 fichas', cor: '#F59E0B', meta: 12, vidas: 0, max: 9, opcoes: 4, falsas: ['cruzada', 'soma', 'invertida'], tempo: 0, passaVez: true },
    { id: 3, nome: 'Difícil', descricao: 'Contra o relógio', amostra: '6 fichas, 60 s', cor: '#DC2626', meta: 12, vidas: 0, max: 9, opcoes: 6, falsas: ['cruzada', 'soma', 'invertida'], tempo: 60, passaVez: true },
  ],

  /**
   * Regras ajustáveis (docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md).
   *   rodadas          as rodadas combinadas: cada uma é um giro e os 12 furos cobertos
   *   maxExtras        o teto de rodadas extras no empate; empatado no teto, a criança leva
   *   computadorErra   a chance de o computador pôr uma ficha errada (a criança confere)
   *   giroMenorMs      quanto a roda menor (a de dentro) gira; depois gira a maior, no sentido contrário
   *   giroMaiorMs      quanto a roda maior (a do meio) gira
   *   cpuEsperaMs      a pausa antes de o computador escolher o furo
   *   cpuPensaMs       quanto ele "pensa" com a conta na tela antes de pôr a ficha
   *   vooMs            quanto a ficha do computador leva da bandeja até o furo
   *   errosParaPassar  erros na mesma vez que fazem a vez passar (nos níveis com `passaVez`)
   */
  regras: { rodadas: 2, maxExtras: 1, computadorErra: 0.25, giroMenorMs: 1800, giroMaiorMs: 1600, cpuEsperaMs: 900, cpuPensaMs: 1100, vooMs: 600, errosParaPassar: 3 },

  // --------------------------------------------------------------- tutorial
  /**
   * 6 passos, servindo ao "COMO JOGAR" do menu e à AJUDA dentro da partida (regra RE-05). O motor fala
   * `titulo + '. ' + texto` de cada passo pelo id `tutorialTela1..6`. Gravados os passos 2 a 6 (03/12/2026,
   * ver `assets` abaixo); falta o 1: sem o arquivo, esse passo fica em silêncio e o console avisa.
   */
  tutorial: [
    {
      titulo: 'A roleta gira',
      fala: 'tutorialTela1',
      texto: 'As duas rodas giram e formam 12 contas, uma na frente de cada furo.',
      desenho: (ctx, l, a, t) => desenharPasso1(ctx, l, a, t),
    },
    {
      titulo: 'Gire a roleta',
      fala: 'tutorialTela2',
      texto: 'Os números estão de lado? Toque nas setas para girar a roleta inteira.',
      desenho: (ctx, l, a, t) => desenharPassoSetas(ctx, l, a, t),
    },
    {
      titulo: 'Escolha uma conta',
      fala: 'tutorialTela3',
      texto: 'Toque numa casa vazia para ver a conta.',
      desenho: (ctx, l, a, t) => desenharPasso2(ctx, l, a, t),
    },
    {
      titulo: 'Arraste a ficha certa',
      fala: 'tutorialTela4',
      texto: 'Numerador com numerador, denominador com denominador. Leve a ficha até o furo.',
      desenho: (ctx, l, a, t) => desenharPasso3(ctx, l, a, t),
    },
    {
      titulo: 'Confira o computador',
      fala: 'tutorialTela5',
      texto: 'Ele acertou? Toque em CERTO ou em ERRADO.',
      desenho: (ctx, l, a, t) => desenharPasso4(ctx, l, a, t),
    },
    {
      titulo: 'Quem juntar mais fichas vence',
      fala: 'tutorialTela6',
      texto: 'Em duas rodadas, quem tiver mais fichas ganha! As estrelas mostram a rodada.',
      desenho: (ctx, l, a, t) => desenharPasso5(ctx, l, a, t),
    },
  ],

  // ------------------------------------------------------------------ áudio
  /**
   * Reaproveitados da coleção (os mesmos arquivos do Cubra Nove, fichas em assets/audio-transcricao/): os
   * efeitos e as falas "muito bem", "sua vez" e "vez do computador"; e a narração do tutorial (passos 2 a 6,
   * própria do jogo). O resto (rodada, elogios, ajuda e conferência) ainda não foi gravado: a cena já pede cada
   * id definitivo (lista no README) e, sem o arquivo, fica muda nesse ponto.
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
    // A narração do tutorial (gravada em 03/12/2026). ATENÇÃO: os nomes dos arquivos NÃO seguem os passos
    // (tutorial-01 é o passo 2, 02 o 3, 03 o 4, 04 o 5 e 06 o 6); o vínculo é pelo CONTEÚDO de cada um. Falta a
    // do passo 1 ("A roleta gira"): sem o arquivo, esse passo fica em silêncio e o console avisa.
    { id: 'tutorialTela2', src: './assets/audio/tutorial/tutorial-01.wav' },
    { id: 'tutorialTela3', src: './assets/audio/tutorial/tutorial-02.wav' },
    { id: 'tutorialTela4', src: './assets/audio/tutorial/tutorial-03.wav' },
    { id: 'tutorialTela5', src: './assets/audio/tutorial/tutorial-04.wav' },
    { id: 'tutorialTela6', src: './assets/audio/tutorial/tutorial-06.wav' },
  ],

  /** Sem mascote: a roleta e as fichas são os personagens. */
  mascote: { telas: [] },

  audio: {
    musica: null,
    clique: null,
    acerto: 'somProgresso',
    erro: 'somErro',
    vitoria: 'acertoSOS',
    derrota: 'erroSOS',
    /** A ficha pousando no furo e a roleta parando. */
    pouso: 'somConta',
    abertura: null,
  },

  // -------------------------------------------------------------------- AVA
  /** Juntar mais fichas que o computador vence; menos é derrota (registrada). */
  registrarDerrota: true,
};

// ---------------------------------------------------------------------------
// Desenho do tutorial — a mesma roleta e as mesmas fichas da partida, em
// miniatura. A área é larga e baixa (~980 × 270). Não importa a cena: o
// tutorial também é a AJUDA durante a partida.
// ---------------------------------------------------------------------------

/** Uma roleta fixa para o tutorial: o furo 6 (embaixo) tem a conta do vídeo, 9/3 × 7/6 = 63/18. */
const F = (n, d) => ({ n, d });
const ROLETA_TUTO = {
  meio: [F(2, 6), F(1, 8), F(7, 8), F(3, 9), F(8, 5), F(5, 4), F(9, 3), F(6, 2), F(5, 2), F(7, 4), F(2, 4), F(3, 5)],
  dentro: [F(4, 2), F(3, 5), F(2, 9), F(1, 8), F(7, 8), F(5, 3), F(7, 6), F(5, 8), F(5, 6), F(2, 6), F(4, 5), F(2, 5)],
};
const FURO = 6;
const CONTA = { a: F(9, 3), b: F(7, 6), n: 63, d: 18 };

const limitar = (x) => Math.max(0, Math.min(1, x));
const trecho = (t, ini, fim) => limitar((t - ini) / (fim - ini));
const suave = (k) => k * k * (3 - 2 * k);
const ciclo = (t, c) => ((t % c) + c) % c;
const vazio = () => Array(12).fill(null);

/** O fundo do passo: a toalha clara; o conteúdo some no fim do ciclo. */
function fundo(ctx, l, a, tc, duracao) {
  ctx.save();
  ctx.fillStyle = '#F3F5F9';
  ctx.strokeStyle = '#D6D9E4';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(4, 4, l - 8, a - 8, 20);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha *= 1 - trecho(tc, duracao - 0.35, duracao);
}

/** A roleta em miniatura, à esquerda da área. Devolve o centro e o raio. */
function miniRoleta(ctx, l, a, est, fator = 1, alturaRel = 0.5) {
  const R = Math.min(a * 0.44, 128) * fator;
  const cx = l * 0.28;
  const cy = a * alturaRel;
  ctx.save();
  ctx.translate(cx, cy);
  desenharRoleta(ctx, R, { roleta: ROLETA_TUTO, angMeio: 0, angDentro: 0, fichas: vazio(), sel: -1, ...est });
  ctx.restore();
  return { cx, cy, R };
}

/** A conta grande do lado direito: "a × b = ?" (ou com o resultado). */
function contaGrande(ctx, cx, cy, tam, resultado = null, cores = null) {
  const g = tam * 1.25;
  desenharFracao(ctx, cx - g * 2, cy, CONTA.a, tam, CORES.tinta, cores);
  desenharVezes(ctx, cx - g, cy, tam * 0.2, CORES.tinta, tam * 0.1);
  desenharFracao(ctx, cx, cy, CONTA.b, tam, CORES.tinta, cores);
  desenharIgual(ctx, cx + g, cy, tam * 0.24, tam * 0.24, CORES.tinta, tam * 0.1);
  if (resultado) desenharFracao(ctx, cx + g * 2, cy, resultado, tam, CORES.okTexto);
  else escrever(ctx, '?', cx + g * 2, cy, tam * 1.2, CORES.tintaSuave);
}

/** Passo 1 — a roda menor gira, depois a maior, no sentido contrário (ciclo de 5 s). */
function desenharPasso1(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const k1 = suave(trecho(tc, 0.3, 2.0));
  const k2 = suave(trecho(tc, 2.2, 3.8));
  miniRoleta(ctx, l, a, { angDentro: k1 * 360 * 2, angMeio: -k2 * 360 });
  const msg = tc < 2.1 ? 'A RODA MENOR GIRA…' : tc < 3.9 ? 'AGORA A MAIOR…' : '12 CONTAS NOVAS!';
  escrever(ctx, msg, l * 0.72, a / 2, Math.round(a * 0.12), CORES.azul);
}

/**
 * A linha do tempo do passo das setas (ciclo de 5,6 s): a roleta inteira gira 30° no sentido horário (1,4 s a
 * 1,9 s) e volta pelo anti-horário (3,2 s a 3,7 s), terminando onde começou. "sentido" é o do último giro, como na
 * partida (est.sentidoVista): é ele que faz as frações do topo e do fundo chegarem sem virar de repente.
 *
 * Duas coisas deixam o passo SEM número virando de repente (a 1ª versão repetia o giro horário com o sentido
 * fixo, e 4 frações viravam bruscamente a cada toque):
 *   - o giro de volta é pelo outro lado (horário e anti-horário se emendam sem virada);
 *   - o sentido só troca 0,01 s DEPOIS de a roleta começar a andar, quando o deslocamento já é real (trocar com a
 *     roleta parada, em cima do ponto de virada, faria uma fração virar por um quadro).
 * Função pura, exportada para o teste conferir.
 */
export function vistaDoPassoSetas(tc) {
  const horario = suave(trecho(tc, 1.4, 1.9));
  const volta = suave(trecho(tc, 3.2, 3.7));
  return {
    vista: 30 * horario - 30 * volta,
    sentido: tc <= 1.41 ? -1 : tc <= 3.21 ? 1 : -1,
  };
}

/**
 * Passo das setas — "os números estão de lado?": o dedinho toca a seta horária (que ganha cor) e a roleta INTEIRA
 * gira uma fatia; depois toca a anti-horária e ela volta (ciclo de 5,6 s). Mesmas setas da partida, só um pouco
 * maiores em proporção, para se verem na miniatura. Nenhum número fica de cabeça para baixo nem vira de repente.
 */
function desenharPassoSetas(ctx, l, a, t) {
  const d = 5.6;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const { vista, sentido } = vistaDoPassoSetas(tc);
  const coloridaHoraria = tc > 1.2 && tc < 1.9;
  const coloridaAntihoraria = tc > 3.0 && tc < 3.7;
  const { cx, cy, R } = miniRoleta(ctx, l, a, { vista, sentidoVista: sentido }, 0.8, 0.58);
  const raio = R + 24;
  const base = { raio, meia: 7, cabeca: 13, cabecaGraus: 9, linha: 3, sombra: 6, sombraY: 2 };
  ctx.save();
  ctx.translate(cx, cy);
  desenharSetaCurva(ctx, { ...base, rabo: -50, ponta: -74, sentido: -1, cor: coloridaAntihoraria ? CORES.azul : CORES.tintaSuave });
  desenharSetaCurva(ctx, { ...base, rabo: -42, ponta: -18, sentido: 1, cor: coloridaHoraria ? CORES.azul : CORES.tintaSuave });
  ctx.restore();
  // O dedinho vem sempre da DIREITA da seta que vai tocar (a mão no espaço livre): 1º a horária, 2º a anti-horária.
  const dedoEm = (graus, alfa, batendo) => {
    if (alfa <= 0) return;
    const g = (graus * Math.PI) / 180;
    const px = cx + raio * Math.cos(g) + 16;
    const py = cy + raio * Math.sin(g);
    desenharDedo(ctx, px - (batendo ? 6 : 0), py, a * 0.2, alfa, APONTA.esquerda);
  };
  dedoEm(-30, Math.min(trecho(tc, 0.5, 0.9), 1 - trecho(tc, 1.9, 2.3)), tc > 1.1 && tc < 1.3);
  dedoEm(-62, Math.min(trecho(tc, 2.5, 2.8), 1 - trecho(tc, 3.7, 4.1)), tc > 3.0 && tc < 3.2);
  escrever(ctx, 'NÚMEROS DE LADO?', l * 0.72, a * 0.34, Math.round(a * 0.095), CORES.tinta);
  if (tc > 1.2) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 1.2, 1.6));
    escrever(ctx, 'GIRE A ROLETA!', l * 0.72, a * 0.5, Math.round(a * 0.095), CORES.azul);
    ctx.restore();
  }
  if (tc > 3.0) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 3.0, 3.4));
    escrever(ctx, 'PARA OS DOIS LADOS.', l * 0.72, a * 0.66, Math.round(a * 0.095), CORES.azul);
    ctx.restore();
  }
}

/** Passo 2 — o dedinho toca a fatia de baixo; ela acende e a conta aparece (ciclo de 4,4 s). */
function desenharPasso2(ctx, l, a, t) {
  const d = 4.4;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const tocou = tc > 1.3;
  const { cx, cy, R } = miniRoleta(ctx, l, a, { sel: tocou ? FURO : -1, esperando: tocou });
  const furo = centroDoFuro(FURO, R);
  const alfa = Math.min(trecho(tc, 0.2, 0.5), 1 - trecho(tc, 1.6, 1.9));
  const batendo = tc > 1.0 && tc < 1.3;
  // Da direita do furo, com a mão no espaço livre ao lado da roleta.
  if (alfa > 0) desenharDedo(ctx, cx + furo.x + R * 0.22 - (batendo ? 5 : 0), cy + furo.y - 4, a * 0.22, alfa, APONTA.esquerda);
  desenharOndaToque(ctx, cx + furo.x, cy + furo.y, 26, trecho(tc, 1.2, 1.8));
  if (tocou) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 1.3, 1.7));
    contaGrande(ctx, l * 0.72, a / 2, Math.round(a * 0.15));
    ctx.restore();
  }
}

/** Passo 3 — a conta e três fichas; a certa (63/18) sobe e vai até o furo (ciclo de 5,6 s). */
function desenharPasso3(ctx, l, a, t) {
  const d = 5.6;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const chegou = tc > 3.4;
  const fichas = vazio();
  if (chegou) fichas[FURO] = { dono: 'c', n: CONTA.n, d: CONTA.d };
  const { cx, cy, R } = miniRoleta(ctx, l, a, { sel: FURO, esperando: !chegou, sobre: tc > 3.0 && !chegou, fichas });
  const cores = tc > 0.4 && tc < 2.6 ? { n: CORES.verde, d: CORES.roxo } : null;
  contaGrande(ctx, l * 0.72, a * 0.3, Math.round(a * 0.12), chegou ? { n: CONTA.n, d: CONTA.d } : null, cores);
  const lado = Math.min(a * 0.3, 78);
  const ops = [F(54, 21), F(63, 18), F(16, 9)];
  const yB = a * 0.74;
  const xs = [l * 0.72 - lado * 1.3, l * 0.72, l * 0.72 + lado * 1.3];
  const destino = centroDoFuro(FURO, R);
  ops.forEach((f, i) => {
    if (i === 1) {
      const k = suave(trecho(tc, 2.0, 3.2));
      if (chegou) return;
      const x = xs[i] + (cx + destino.x - xs[i]) * k;
      const y = yB + (cy + destino.y - yB) * k - Math.sin(k * Math.PI) * 30;
      desenharFicha(ctx, x, y, lado * (1 - 0.3 * k), f, PALETAS_FICHA[i], { erguida: k > 0 && k < 1 });
      return;
    }
    desenharFicha(ctx, xs[i], yB, lado, f, PALETAS_FICHA[i]);
  });
  if (tc > 1.2 && tc < 2.0) desenharDedo(ctx, xs[1] + lado * 0.55, yB, a * 0.2, suave(trecho(tc, 1.2, 1.5)), APONTA.esquerda);
}

/** Passo 4 — a ficha laranja do computador é 54/21 (multiplicou em cruz): o dedinho toca ERRADO (ciclo de 5 s). */
function desenharPasso4(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const tocou = tc > 2.2;
  const fichas = vazio();
  if (!tocou) fichas[FURO] = { dono: 'p', n: 54, d: 21 };
  miniRoleta(ctx, l, a, { sel: FURO, fichas });
  contaGrande(ctx, l * 0.72, a * 0.3, Math.round(a * 0.12), tocou ? null : F(54, 21));
  const bw = Math.min(l * 0.17, 180);
  const bh = Math.min(a * 0.2, 56);
  const by = a * 0.68;
  const x1 = l * 0.72 - bw - 12;
  const x2 = l * 0.72 + 12;
  desenharBotaoMini(ctx, x1, by, bw, bh, 'CERTO', '#22C55E', '#052E16');
  desenharBotaoMini(ctx, x2, by, bw, bh, 'ERRADO', '#EF4444', '#FFFFFF', tc > 1.9 && tc < 2.2);
  const alfa = Math.min(trecho(tc, 0.8, 1.1), 1 - trecho(tc, 2.2, 2.5));
  if (alfa > 0) desenharDedo(ctx, x2 + bw + 6 - (tc > 1.9 && tc < 2.2 ? 6 : 0), by + bh / 2, 50, alfa, APONTA.esquerda);
  if (tocou) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 2.3, 2.7));
    escrever(ctx, 'BEM VISTO! A FICHA SAI.', l * 0.72, a * 0.5, Math.round(a * 0.08), CORES.okTexto);
    ctx.restore();
  }
}

/** Passo 5 — a roleta cheia de fichas verdes e laranja; a criança tem mais: "VOCÊ VENCEU!" (ciclo de 5 s). */
function desenharPasso5(ctx, l, a, t) {
  const d = 5;
  const tc = ciclo(t, d);
  fundo(ctx, l, a, tc, d);
  const donos = ['c', 'p', 'c', 'c', 'p', 'c', 'p', 'c', 'p', 'c', 'c', 'p'];
  const n = Math.min(12, Math.floor(trecho(tc, 0.2, 2.0) * 13));
  const fichas = vazio();
  for (let i = 0; i < n; i++) {
    const c = { n: ROLETA_TUTO.meio[i].n * ROLETA_TUTO.dentro[i].n, d: ROLETA_TUTO.meio[i].d * ROLETA_TUTO.dentro[i].d };
    fichas[i] = { dono: donos[i], ...c };
  }
  miniRoleta(ctx, l, a, { fichas });
  // As estrelas no canto, como na partida: uma por rodada (a 2ª acende quando a roleta enche).
  desenharEstrela(ctx, 36, 36, 16, { cheia: true, brilho: tc < 1.0 });
  desenharEstrela(ctx, 36 + 44, 36, 16, { cheia: tc > 1.0, brilho: tc >= 1.0 });
  if (tc > 2.3) {
    ctx.save();
    ctx.globalAlpha *= suave(trecho(tc, 2.3, 2.7));
    // Sem "7 × 5": num jogo de multiplicação, o "×" do placar seria lido como conta.
    escrever(ctx, 'VOCÊ 7, COMPUTADOR 5', l * 0.72, a * 0.36, Math.round(a * 0.08), CORES.tinta);
    escrever(ctx, 'VOCÊ VENCEU!', l * 0.72, a * 0.6, Math.round(a * 0.14), CORES.okTexto);
    ctx.restore();
  }
}
