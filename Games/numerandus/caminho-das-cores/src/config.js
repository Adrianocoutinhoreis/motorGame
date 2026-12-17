/**
 * config.js — o "formulário" do jogo Caminho das Cores.
 *
 * Baseado no vídeo do brinquedo físico (`assets/`, material de referência,
 * fora do pacote): uma prancha com uma bandeja-grade em cima, uma ripa com
 * uma abertura à esquerda, um corredor e 5 trilhas; um cartão de papel mostra
 * o que vai em cada trilha, de baixo pra cima. As peças são 5 cores × 4
 * formas, cada combinação uma vez só, sem peça sobrando.
 *
 * A bandeja é uma grade deslizante: a criança arrasta (ou toca) uma peça
 * para uma casa vizinha vazia até a porta dourada, e a peça sai para o
 * corredor. Ali ela guia a peça até a trilha que quiser (arrastando ou
 * tocando), e a peça cai no espaço mais baixo. Nada é validado no encaixe;
 * CONFIRMAR acende com as 5 trilhas cheias e compara tudo com o cartão. Ver
 * a doc da classe em `scenes/GameScene.js` pra ajuda em degraus depois de um
 * erro.
 *
 * Sem mascote (decisão do humano para este jogo).
 *
 * Leia junto: docs/METODO-JOGOS-NUMERANDUS.md, docs/CONTRATO-AVA.md e
 * docs/REGRAS-EDUCACIONAIS.md
 */
export default {
  // ------------------------------------------------------------- identidade
  slug: 'caminho-das-cores',
  titulo: 'Caminho das Cores',
  subtitulo: 'Copie o cartão nas trilhas',

  objetivo: 'Comparar formato e cor com um cartão de referência e reproduzir a mesma '
    + 'sequência de peças em cada trilha, respeitando a ordem.',
  faixaEtaria: '4 a 7 anos',

  // -------------------------------------------------------------- exibição
  // Decidido UMA VEZ, no carregamento (o motor só lê `largura`/`altura` ao
  // criar o `Stage`). Tela deitada (computador): paisagem, cartão AO LADO do
  // tabuleiro. Tela em pé (celular): retrato, cartão EM CIMA. O tabuleiro é
  // sempre vertical, como o brinquedo.
  ...(typeof window !== 'undefined' && window.innerWidth > window.innerHeight * 1.05
    ? { largura: 1280, altura: 800 }
    : { largura: 720, altura: 1280 }),
  corLetterbox: '#241A33',

  // Tema próprio ('trilhas', ver `engine/ui/Background.js`): peças subindo
  // pelas margens e a beirada da prancha no rodapé. Vale pras telas de
  // vitrine (menu, níveis, tutorial, resultado); a PARTIDA desliga as duas
  // coisas por conta própria (ver `scenes/GameScene.js`), porque ali as
  // peças são o exercício e o fundo precisa ficar liso.
  tema: 'trilhas',
  corCeuTopo: '#2E2150',
  corCeuBase: '#2E2150',
  mostrarDecoracoes: true,
  mostrarChao: true,

  /** Regra RE-01: todo texto exibido em CAIXA ALTA. */
  textoEmCaixaAlta: true,

  // ----------------------------------------------------------------- níveis
  /**
   * `trilhas` é sempre 5 (a prancha física). A dificuldade segue os cartões
   * do brinquedo:
   *   - `cartela: 'monocor'` — uma cor por trilha; o desafio é a ORDEM das
   *     formas (o cartão usado no vídeo);
   *   - `cartela: 'misturada'` — cores espalhadas pelas colunas; é preciso
   *     olhar cor e forma ao mesmo tempo (os outros cartões do vídeo).
   * `profundidade` é quantas peças cada trilha recebe (2 = 10 peças na
   * bandeja, 4 = as 20 do brinquedo). `meta` é quantos cartões o nível pede.
   * `dicaCartao: false` não acende a coluna do cartão enquanto a peça do
   * corredor passa sobre a trilha de mesmo número (o Difícil fica sem essa
   * dica; a trilha continua acendendo, é o retorno de onde a peça vai cair).
   */
  niveis: [
    {
      id: 1, nome: 'Fácil', descricao: 'Uma cor', amostra: '2 peças', cor: '#16A34A',
      meta: 3, trilhas: 5, profundidade: 2, cartela: 'monocor',
    },
    {
      id: 2, nome: 'Médio', descricao: 'Uma cor', amostra: '4 peças', cor: '#F59E0B',
      meta: 3, trilhas: 5, profundidade: 4, cartela: 'monocor',
    },
    {
      id: 3, nome: 'Difícil', descricao: 'Misturadas', amostra: '4 peças', cor: '#DC2626',
      meta: 3, trilhas: 5, profundidade: 4, cartela: 'misturada', dicaCartao: false,
    },
  ],

  // --------------------------------------------------------------- tutorial
  /**
   * 5 passos, servindo ao "COMO JOGAR" do menu e à AJUDA dentro da partida
   * (regra RE-05). `fala` aponta pro `id` do asset. Os passos 2, 3 e 4 têm
   * gravação nova (novo02/novo03/novo04), igual ao texto. Os passos 1 e 5
   * usam gravações da versão de 4 passos que já dizem o texto atual.
   */
  tutorial: [
    {
      titulo: 'Olhe o cartão',
      fala: 'tutorialTela1',
      texto: 'Cada coluna do cartão é uma trilha. Ela mostra a cor e a forma de cada peça, de baixo para cima.',
      desenho: (ctx, l, a, t) => desenharCenaTutorial(ctx, l, a, { passo: 1, t }),
    },
    {
      titulo: 'Mova a peça até a porta',
      fala: 'tutorialPasso2',
      texto: 'Arraste a peça pelas casas vazias, ou toque nela e depois na casa acesa. A casa dourada é a porta: é por ela que a peça sai.',
      desenho: (ctx, l, a, t) => desenharCenaTutorial(ctx, l, a, { passo: 2, t }),
    },
    {
      titulo: 'Escolha a trilha no corredor',
      fala: 'tutorialPasso3',
      texto: 'Com a peça no corredor, arraste para a esquerda ou para a direita, ou toque na trilha. Ela cai no espaço mais baixo.',
      desenho: (ctx, l, a, t) => desenharCenaTutorial(ctx, l, a, { passo: 3, t }),
    },
    {
      titulo: 'Quer trocar? Toque na peça',
      fala: 'tutorialPasso4',
      texto: 'Toque na peça de cima de uma trilha: ela sobe para o corredor. Leve para outra trilha ou toque na porta para voltar à bandeja.',
      desenho: (ctx, l, a, t) => desenharCenaTutorial(ctx, l, a, { passo: 4, t }),
    },
    {
      titulo: 'Toque em CONFIRMAR',
      fala: 'tutorialTela4',
      texto: 'Com as trilhas cheias, toque em CONFIRMAR. Se uma peça estiver fora do lugar, ela pisca para você trocar.',
      desenho: (ctx, l, a, t) => desenharCenaTutorial(ctx, l, a, { passo: 5, t }),
    },
  ],

  // ------------------------------------------------------------------ áudio
  /**
   * `soltarPeca` toca quando a peça chega ao fundo da trilha; `somErro` no
   * CONFIRMAR errado; `somProgresso` (o brilho da estrela, o mesmo do
   * Material Dourado) a cada cartão certo; `acertoSOS` só na tela final.
   */
  assets: [
    { id: 'acertoSOS', src: './assets/audio/acertoSOS.wav' },
    { id: 'soltarPeca', src: './assets/audio/soltar_peca.mp3' },
    { id: 'somErro', src: './assets/audio/error.MP3' },
    { id: 'somProgresso', src: './assets/audio/progresso.mp3' },
    // Narração do tutorial: o id bate com o `fala` de cada passo.
    { id: 'tutorialTela1', src: './assets/audio/tutorial/Tela001.wav' },
    { id: 'tutorialPasso2', src: './assets/audio/tutorial/novo02.wav' },
    { id: 'tutorialPasso3', src: './assets/audio/tutorial/novo03.wav' },
    { id: 'tutorialPasso4', src: './assets/audio/tutorial/novo04.wav' },
    { id: 'tutorialTela4', src: './assets/audio/tutorial/tela04.wav' },
  ],

  mascote: { telas: [] },

  audio: {
    musica: null,
    clique: null,
    acerto: 'soltarPeca',
    erro: 'somErro',
    vitoria: 'acertoSOS',
    progresso: 'somProgresso',
    derrota: null,
    abertura: null,
  },

  // -------------------------------------------------------------------- AVA
  /** Sem vidas, sem derrota — errar ao confirmar só demora mais. */
  registrarDerrota: false,

  /** RE-03: o placar conta CARTÕES completos. */
  unidadePlacar: { singular: 'cartão', plural: 'cartões' },
  /** Tela final só com as estrelas, sem a linha "3 CARTÕES" (pedido do humano). */
  mostrarPlacarTexto: false,

  mostrarTempo: true,
  /** Cronômetro CRESCENTE no HUD, como o do celular no vídeo. Só informativo. */
  mostrarCronometro: true,
};

// ---------------------------------------------------------------------------
// Desenho do tutorial — cópia pequena e independente do visual da partida
// (prancha de MDF com moldura e ripas brancas, abertura dourada, cartão com
// colunas numeradas, dedinho branco). Não importa a cena: o tutorial também
// é a AJUDA durante a partida e precisa funcionar sozinho.
// ---------------------------------------------------------------------------

const VERM = '#EF4444';
const LARA = '#F97316';
const VERD = '#22C55E';
const AMAR = '#FACC15';
const AZUL = '#3B82F6';
const DOURADO = '#E0AB1B';
const RIPA = '#F4EFE6';

const suave = (x) => x * x * (3 - 2 * x);
const limitar = (x) => Math.max(0, Math.min(1, x));
/** Progresso de 0 a 1 do tempo t dentro do intervalo [ini, fim]. */
const trecho = (t, ini, fim) => limitar((t - ini) / (fim - ini));

function tracarForma(ctx, forma, tam) {
  const m = tam / 2;
  ctx.beginPath();
  switch (forma) {
    case 'circulo':
      ctx.arc(0, 0, m * 0.92, 0, Math.PI * 2);
      break;
    case 'quadrado':
      ctx.roundRect(-m * 0.88, -m * 0.88, m * 1.76, m * 1.76, tam * 0.1);
      break;
    case 'triangulo':
      ctx.moveTo(0, -m * 0.92);
      ctx.lineTo(m * 0.94, m * 0.84);
      ctx.lineTo(-m * 0.94, m * 0.84);
      ctx.closePath();
      break;
    default: {
      const raio = m * 0.96;
      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI / 2 + i * ((2 * Math.PI) / 5);
        const x = raio * Math.cos(ang);
        const y = m * 0.08 + raio * Math.sin(ang);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  }
}

/** Peça centrada em (x, y). op: rotacao (graus), escala, alfa, elevada (sombra maior), brilho (halo amarelo). */
function peca(ctx, forma, cor, tam, x, y, op = {}) {
  const { rotacao = 0, escala = 1, alfa = 1, elevada = false, brilho = 0 } = op;
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.translate(x, y);
  ctx.rotate((rotacao * Math.PI) / 180);
  ctx.scale(escala, escala);
  if (brilho > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, tam * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(253, 224, 71, ' + (0.3 + brilho * 0.3) + ')';
    ctx.fill();
  }
  ctx.shadowColor = 'rgba(0,0,0,' + (elevada ? 0.45 : 0.3) + ')';
  ctx.shadowBlur = elevada ? tam * 0.25 : tam * 0.1;
  ctx.shadowOffsetY = elevada ? tam * 0.12 : tam * 0.05;
  tracarForma(ctx, forma, tam);
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = Math.max(1.2, tam * 0.025);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.stroke();
  ctx.restore();
}

/** Anel de retorno em volta de uma peça: verde (acerto) ou tracejado branco (fora do lugar). */
function anel(ctx, x, y, raio, tipo, t) {
  ctx.save();
  ctx.lineWidth = Math.max(2.5, raio * 0.12);
  ctx.beginPath();
  ctx.arc(x, y, raio, 0, Math.PI * 2);
  if (tipo === 'ok') {
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.95)';
  } else {
    ctx.setLineDash([raio * 0.35, raio * 0.25]);
    ctx.lineDashOffset = -t * 20;
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + (0.7 + 0.3 * Math.sin(t * 4)) + ')';
  }
  ctx.stroke();
  ctx.restore();
}

/** O dedinho branco da partida: indicador apontando pra BAIXO, ponta em (cx, yPonta), mão de altura h. */
function dedo(ctx, cx, yPonta, h, alfa = 1) {
  const partes = [
    [-0.12, -0.6, 0.24, 0.6, 0.12],
    [-0.16, -0.94, 0.62, 0.42, 0.13],
    [-0.3, -0.86, 0.22, 0.3, 0.1],
    [-0.06, -1.12, 0.46, 0.2, 0.05],
  ];
  const tracar = () => {
    ctx.beginPath();
    for (const [x, y, l, a, r] of partes) ctx.roundRect(cx + x * h, yPonta + y * h, l * h, a * h, r * h);
  };
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  tracar();
  ctx.lineWidth = Math.max(3, h * 0.1);
  ctx.strokeStyle = 'rgba(31, 41, 55, 0.9)';
  ctx.stroke();
  ctx.shadowColor = 'transparent';
  tracar();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();
}

/** Onda de toque saindo de (x, y); d vai de 0 a 1. */
function ondaToque(ctx, x, y, raio, d) {
  if (d <= 0 || d >= 1) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, ' + (1 - d) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, raio * (0.4 + d * 0.9), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// O cartão do exemplo: 5 colunas (as 5 trilhas), 2 peças cada, de baixo pra cima.
const CARTAO_TUTORIAL = [
  [{ forma: 'quadrado', cor: VERM }, { forma: 'circulo', cor: VERM }],
  [{ forma: 'triangulo', cor: LARA }, { forma: 'pentagono', cor: LARA }],
  [{ forma: 'circulo', cor: VERD }, { forma: 'quadrado', cor: VERD }],
  [{ forma: 'pentagono', cor: AMAR }, { forma: 'triangulo', cor: AMAR }],
  [{ forma: 'quadrado', cor: AZUL }, { forma: 'circulo', cor: AZUL }],
];

/**
 * Medidas do desenho explicativo: a mesma prancha do jogo em miniatura, com
 * grade 4 × 3 (como no Fácil, sem sobra), porta em baixo à esquerda, corredor e
 * 5 trilhas numeradas. Tudo em coordenadas locais (0,0 = canto da prancha).
 */
function geoTutorial(bw, maxBh) {
  const mold = Math.max(4, Math.min(10, bw * 0.035));
  const gapTrilha = Math.max(2.5, bw * 0.016);
  const colunaL = (bw - mold * 2 - 4 * gapTrilha) / 5;
  const tWidth = colunaL * 0.7;
  const tHeight = (maxBh - mold * 2 - 4) / 7.27;
  const t = Math.max(8, Math.min(tWidth, tHeight));
  const gGrid = Math.max(2, t * 0.09);
  const gradeTopPad = Math.max(2, t * 0.08);
  const gapAposGrade = Math.max(2, t * 0.08);
  const ripaH = Math.max(4, t * 0.16);
  const corredorH = Math.max(12, t * 1.02);
  const gapSlot = Math.max(2, t * 0.1);
  const padTrilha = Math.max(3, t * 0.1);
  const numeroH = Math.max(12, t * 0.45);
  const gradeW = 4 * t + 3 * gGrid;
  const gradeH = 3 * t + 2 * gGrid;
  const gradeX0 = (bw - gradeW) / 2;
  const gradeY0 = mold + gradeTopPad;
  const ripaY = gradeY0 + gradeH + gapAposGrade;
  const corredorY = ripaY + ripaH;
  const trilhasY = corredorY + corredorH;
  const trilhasH = 2 * t + gapSlot + 2 * padTrilha;
  const numeroY = trilhasY + trilhasH;
  const bh = numeroY + numeroH + mold;
  const internoL = bw - mold * 2;
  const celulas = [];
  for (let linha = 0; linha < 3; linha++) {
    for (let coluna = 0; coluna < 4; coluna++) celulas.push({ linha, coluna });
  }
  return {
    bw, bh, mold, internoL, colunaL, gapTrilha, t, gGrid, gapSlot, padTrilha, numeroH,
    ripaH, ripaY, corredorY, corredorH, trilhasY, trilhasH, numeroY,
    gradeX0, gradeY0, gradeW, gradeH, celulas, porta: { linha: 2, coluna: 0 },
    trilhaX: (i) => mold + i * (colunaL + gapTrilha),
    trilhaCx: (i) => mold + i * (colunaL + gapTrilha) + colunaL / 2,
    slotCy: (i) => trilhasY + trilhasH - padTrilha - t / 2 - i * (t + gapSlot),
    gradeCellX: (c) => gradeX0 + c * (t + gGrid),
    gradeCellY: (l) => gradeY0 + l * (t + gGrid),
    gradeCellCx: (c) => gradeX0 + c * (t + gGrid) + t / 2,
    gradeCellCy: (l) => gradeY0 + l * (t + gGrid) + t / 2,
    corredorCy: corredorY + corredorH / 2,
    aberturaX: gradeX0,
    aberturaL: t,
    aberturaCx: gradeX0 + t / 2,
  };
}

function medidasCartaoTutorial(g) {
  const top = g.trilhasY - Math.max(4, g.t * 0.15);
  const innerTop = top + Math.max(5, g.t * 0.18);
  const innerBottom = g.numeroY - Math.max(3, g.t * 0.1);
  const avail = Math.max(10, innerBottom - innerTop);
  const gap = Math.max(3, avail * 0.07);
  const icon = Math.max(5, Math.min(g.colunaL * 0.64, (avail - gap) / 2));
  return {
    top, bottom: g.bh, innerTop, innerBottom, gap, icon,
    rowBottom: innerBottom - icon / 2,
    rowTop: innerBottom - icon / 2 - icon - gap,
    numeroY: g.numeroY + g.numeroH / 2,
  };
}

function desenharCartaoTutorial(ctx, g, colunas, destaque = -1) {
  const m = medidasCartaoTutorial(g);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = Math.max(8, g.t * 0.32);
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(0, m.top, g.bw, m.bottom - m.top, 10);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  colunas.forEach((col, i) => {
    const x = g.trilhaX(i);
    const colTop = m.top + 6;
    const colBottom = g.numeroY - 2;
    ctx.beginPath();
    ctx.roundRect(x, colTop, g.colunaL, colBottom - colTop, Math.max(4, g.colunaL * 0.08));
    if (destaque === i) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.fill();
    }
    ctx.lineWidth = destaque === i ? 3 : 1.6;
    ctx.strokeStyle = destaque === i ? DOURADO : 'rgba(0,0,0,0.35)';
    ctx.stroke();
    col.forEach((cel, k) => {
      peca(ctx, cel.forma, cel.cor, m.icon, g.trilhaCx(i), k === 0 ? m.rowBottom : m.rowTop);
    });
    ctx.fillStyle = 'rgba(31, 41, 55, 0.7)';
    ctx.font = `800 ${Math.round(g.numeroH * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), g.trilhaCx(i), m.numeroY);
  });
  ctx.restore();
}

function desenharPranchaTutorial(ctx, g, opcoes = {}) {
  const {
    destaqueTrilha = -1, alvos = false, vazias = [], tempo = 0, portaAlvo = false,
  } = opcoes;
  const L = g.bw;
  const A = g.bh;
  const mold = g.mold;
  ctx.save();

  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = Math.max(8, g.t * 0.3);
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = RIPA;
  ctx.beginPath();
  ctx.roundRect(0, 0, L, A, Math.max(6, g.t * 0.2));
  ctx.fill();
  ctx.shadowColor = 'transparent';

  const grad = ctx.createLinearGradient(0, mold, 0, A - mold);
  grad.addColorStop(0, '#C8A27A');
  grad.addColorStop(1, '#B48C63');
  ctx.fillStyle = grad;
  ctx.fillRect(mold, mold, L - mold * 2, A - mold * 2);

  // Corredor: canaleta mais escura.
  ctx.beginPath();
  ctx.roundRect(mold, g.corredorY, g.internoL, g.corredorH, Math.max(4, g.t * 0.12));
  ctx.fillStyle = 'rgba(70, 45, 20, 0.16)';
  ctx.fill();
  ctx.lineWidth = Math.max(1, g.t * 0.04);
  ctx.strokeStyle = 'rgba(70, 45, 20, 0.18)';
  ctx.stroke();

  if (destaqueTrilha >= 0) {
    ctx.beginPath();
    ctx.roundRect(g.trilhaX(destaqueTrilha), g.trilhasY, g.colunaL, g.trilhasH, Math.max(4, g.t * 0.12));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, g.t * 0.09);
    ctx.strokeStyle = DOURADO;
    ctx.stroke();
  }

  if (alvos) {
    const pulso = 0.5 + 0.5 * Math.sin(tempo * 4);
    for (let i = 0; i < 5; i++) {
      if (i === destaqueTrilha) continue;
      const x = g.trilhaX(i);
      const w = g.colunaL;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 2, g.trilhasY + 2, w - 4, g.trilhasH - 4, Math.max(4, g.t * 0.12));
      ctx.fillStyle = `rgba(253, 224, 71, ${0.08 + pulso * 0.08})`;
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = Math.max(1.5, g.t * 0.06);
      ctx.strokeStyle = `rgba(224, 171, 27, ${0.6 + pulso * 0.35})`;
      ctx.stroke();
      ctx.setLineDash([]);
      // Mesma seta da partida: laranja escuro com contorno claro.
      const s = Math.min(g.t * 0.36, w * 0.22);
      const ay = g.trilhasY + 6 + pulso * 3;
      const cx = x + w / 2;
      ctx.beginPath();
      ctx.moveTo(cx - s, ay);
      ctx.lineTo(cx + s, ay);
      ctx.lineTo(cx, ay + s * 1.25);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.5, g.t * 0.06);
      ctx.strokeStyle = '#F4EFE6';
      ctx.stroke();
      ctx.fillStyle = '#C2410C';
      ctx.fill();
      ctx.restore();
    }
  }

  // Ripa horizontal em dois trechos, deixando a abertura da porta.
  const ripa = (x, y, w, h) => {
    if (w <= 0) return;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = RIPA;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
  const xFim = g.aberturaX + g.aberturaL;
  ripa(mold, g.ripaY, g.aberturaX - mold, g.ripaH);
  ripa(xFim, g.ripaY, mold + g.internoL - xFim, g.ripaH);

  // Abertura: borda dourada tracejada + seta pra baixo.
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = Math.max(2, g.t * 0.08);
  ctx.strokeStyle = DOURADO;
  ctx.beginPath();
  ctx.moveTo(g.aberturaX + 2, g.ripaY + g.ripaH / 2);
  ctx.lineTo(xFim - 2, g.ripaY + g.ripaH / 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const cx = g.aberturaCx;
  const cy = g.corredorY + g.corredorH * 0.45;
  const s = Math.min(g.t * 0.42, g.corredorH * 0.28);
  ctx.fillStyle = 'rgba(224, 171, 27, 0.85)';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s * 0.6);
  ctx.lineTo(cx + s, cy - s * 0.6);
  ctx.lineTo(cx, cy + s * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Ripas verticais entre as trilhas.
  ctx.fillStyle = RIPA;
  for (let i = 1; i < 5; i++) ctx.fillRect(g.trilhaX(i) - g.gapTrilha, g.trilhasY, g.gapTrilha, g.trilhasH);

  // Números 1-5 embaixo de cada trilha.
  ctx.fillStyle = 'rgba(70, 45, 20, 0.75)';
  ctx.font = `800 ${Math.round(g.numeroH * 0.62)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i++) ctx.fillText(String(i + 1), g.trilhaCx(i), g.numeroY + g.numeroH / 2);

  // Casas da grade (12 casas reais) e a porta dourada.
  for (const { linha, coluna } of g.celulas) {
    const x = g.gradeCellX(coluna);
    const y = g.gradeCellY(linha);
    ctx.beginPath();
    ctx.roundRect(x, y, g.t, g.t, Math.max(3, g.t * 0.1));
    if (linha === g.porta.linha && coluna === g.porta.coluna) {
      const pulso = 0.5 + 0.5 * Math.sin(tempo * 4);
      ctx.fillStyle = portaAlvo ? `rgba(253, 224, 71, ${0.2 + pulso * 0.25})` : 'rgba(224, 171, 27, 0.2)';
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = Math.max(1.8, g.t * (portaAlvo ? 0.1 : 0.07));
      ctx.strokeStyle = 'rgba(224, 171, 27, 0.95)';
      ctx.stroke();
      ctx.setLineDash([]);
      if (portaAlvo) {
        // Seta pra cima: a peça do corredor pode voltar por aqui.
        const pcx = x + g.t / 2;
        const s = g.t * 0.2;
        const pcy = y + g.t / 2 - pulso * g.t * 0.06;
        ctx.fillStyle = DOURADO;
        ctx.beginPath();
        ctx.moveTo(pcx, pcy - s * 1.1);
        ctx.lineTo(pcx + s, pcy + s * 0.5);
        ctx.lineTo(pcx - s, pcy + s * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.055)';
      ctx.fill();
      ctx.lineWidth = Math.max(1, g.t * 0.04);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.stroke();
    }
  }

  if (vazias.length) {
    const pulso = 0.5 + 0.5 * Math.sin(tempo * 5);
    for (const { linha, coluna } of vazias) {
      const x = g.gradeCellX(coluna);
      const y = g.gradeCellY(linha);
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, g.t - 4, g.t - 4, Math.max(3, g.t * 0.09));
      ctx.fillStyle = `rgba(253, 224, 71, ${0.18 + pulso * 0.18})`;
      ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = Math.max(1.8, g.t * 0.07);
      ctx.strokeStyle = `rgba(224, 171, 27, ${0.7 + pulso * 0.3})`;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  ctx.restore();
}

/**
 * As 10 peças do cartão na grade 4 × 3 do Fácil: linhas 0 e 1 com as
 * colunas 1-4 do cartão; a 5ª coluna do cartão nas casas (2,1) e (2,2). A
 * porta (2,0) e a casa (2,3) ficam livres. `pular` usa "linha,coluna" da GRADE.
 */
function desenharGradeTutorial(ctx, g, pular = []) {
  const saltar = new Set(pular);
  const lugares = [];
  for (let l = 0; l < 2; l++) for (let c = 0; c < 4; c++) lugares.push([l, c, CARTAO_TUTORIAL[c][l]]);
  lugares.push([2, 1, CARTAO_TUTORIAL[4][0]], [2, 2, CARTAO_TUTORIAL[4][1]]);
  for (const [l, c, cel] of lugares) {
    if (saltar.has(`${l},${c}`)) continue;
    peca(ctx, cel.forma, cel.cor, g.t, g.gradeCellCx(c), g.gradeCellCy(l));
  }
}

/** Posição ao longo de uma lista de pontos, k de 0 a 1, com velocidade uniforme. */
function percurso(pontos, k) {
  let total = 0;
  const seg = [];
  for (let i = 1; i < pontos.length; i++) {
    const d = Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y);
    seg.push(d);
    total += d;
  }
  let alvo = k * total;
  for (let i = 0; i < seg.length; i++) {
    if (alvo <= seg[i] || i === seg.length - 1) {
      const f = seg[i] === 0 ? 1 : limitar(alvo / seg[i]);
      return { x: pontos[i].x + (pontos[i + 1].x - pontos[i].x) * f, y: pontos[i].y + (pontos[i + 1].y - pontos[i].y) * f };
    }
    alvo -= seg[i];
  }
  return pontos[pontos.length - 1];
}

function tracejado(ctx, pontos) {
  ctx.save();
  ctx.strokeStyle = 'rgba(224, 171, 27, 0.7)';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  pontos.forEach((pt, j) => (j === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.stroke();
  ctx.restore();
}

function desenharCenaTutorial(ctx, l, a, opcoes = {}) {
  const { passo, t = 0 } = opcoes;
  ctx.save();
  const maxBh = a * 0.94;

  if (passo === 1) {
    // Cartão à esquerda, prancha à direita; uma coluna de cada vez acende no
    // cartão e na trilha de mesmo número.
    const gap = Math.max(10, l * 0.05);
    const bw = Math.min((l * 0.96 - gap) / 2, a * 0.98);
    const g = geoTutorial(bw, maxBh);
    const totalW = bw * 2 + gap;
    const xCard = (l - totalW) / 2;
    const xBoard = xCard + bw + gap;
    const yBoard = (a - g.bh) / 2;
    const col = Math.floor(t / 1.6) % 5;

    ctx.save();
    ctx.translate(xBoard, yBoard);
    desenharPranchaTutorial(ctx, g, { destaqueTrilha: col, tempo: t });
    desenharGradeTutorial(ctx, g);
    ctx.restore();

    ctx.save();
    ctx.translate(xCard, yBoard);
    desenharCartaoTutorial(ctx, g, CARTAO_TUTORIAL, col);
    ctx.restore();
  } else if (passo === 2) {
    // Dois toques, como na partida: o dedo toca a peça azul da fileira de
    // baixo e as casas vazias em linha reta acendem (a vizinha, a porta e a
    // do outro lado); depois toca a PORTA e a peça desliza as duas casas de
    // uma vez e sai para o corredor.
    const bw = Math.min(l * 0.54, a);
    const g = geoTutorial(bw, maxBh);
    const x = (l - bw) / 2;
    const y = (a - g.bh) / 2;
    ctx.save();
    ctx.translate(x, y);

    const ciclo = 6;
    const tc = ((t % ciclo) + ciclo) % ciclo;
    const linhaBaixo = g.porta.linha;
    const p0 = { x: g.gradeCellCx(2), y: g.gradeCellCy(linhaBaixo) };
    const pPorta = { x: g.gradeCellCx(0), y: g.gradeCellCy(linhaBaixo) };
    const pCorredor = { x: g.aberturaCx, y: g.corredorCy };
    const k = suave(trecho(tc, 2.2, 3.6));
    const pos = percurso([p0, pPorta, pCorredor], k);
    const selecionada = tc > 0.7 && tc < 2.2;
    const alfa = Math.min(trecho(tc, 0, 0.25), 1 - trecho(tc, 5.2, 5.8));
    const cel = CARTAO_TUTORIAL[4][1];
    const acesas = [{ linha: linhaBaixo, coluna: 1 }, g.porta, { linha: linhaBaixo, coluna: 3 }];

    desenharPranchaTutorial(ctx, g, {
      vazias: tc > 0.8 && tc < 2.3 ? acesas : [], tempo: t,
    });
    desenharGradeTutorial(ctx, g, [`${linhaBaixo},1`, `${linhaBaixo},2`]);
    if (tc > 2.0 && tc < 3.9) {
      ctx.save();
      ctx.globalAlpha = 1 - trecho(tc, 3.5, 3.9);
      tracejado(ctx, [p0, pPorta, pCorredor]);
      ctx.restore();
    }
    if (alfa > 0) {
      peca(ctx, cel.forma, cel.cor, g.t, pos.x, pos.y, {
        elevada: k > 0 && k < 1, brilho: selecionada ? 1 : 0, alfa,
      });
    }

    // O dedo: toca a peça (1º toque), vai até a porta e toca de novo (2º).
    const kDedo = suave(trecho(tc, 1.3, 1.9));
    const dx = p0.x + (pPorta.x - p0.x) * kDedo;
    const dy = p0.y + (pPorta.y - p0.y) * kDedo;
    const alfaDedo = Math.min(trecho(tc, 0.3, 0.55), 1 - trecho(tc, 2.4, 2.7));
    const bate = (tc > 0.55 && tc < 0.85) || (tc > 1.95 && tc < 2.25) ? 4 : 0;
    if (alfaDedo > 0) dedo(ctx, dx, dy - g.t * 0.15 + bate, g.t * 1.15, alfaDedo);
    ondaToque(ctx, p0.x, p0.y, g.t * 0.5, trecho(tc, 0.6, 1.2));
    ondaToque(ctx, pPorta.x, pPorta.y, g.t * 0.5, trecho(tc, 2.0, 2.6));
    ctx.restore();
  } else if (passo === 3) {
    // A peça no corredor é arrastada até a trilha 2 e cai no espaço mais baixo.
    const bw = Math.min(l * 0.54, a);
    const g = geoTutorial(bw, maxBh);
    const x = (l - bw) / 2;
    const y = (a - g.bh) / 2;
    ctx.save();
    ctx.translate(x, y);

    const ciclo = 5.2;
    const tc = ((t % ciclo) + ciclo) % ciclo;
    const lane = 1;
    const pStart = { x: g.aberturaCx, y: g.corredorCy };
    const pLane = { x: g.trilhaCx(lane), y: g.corredorCy };
    const pSlot = { x: g.trilhaCx(lane), y: g.slotCy(0) };
    const kMove = suave(trecho(tc, 0.8, 2.1));
    const kDrop = suave(trecho(tc, 2.2, 3.0));
    const pos = {
      x: pStart.x + (pLane.x - pStart.x) * kMove,
      y: pStart.y + (pSlot.y - pStart.y) * kDrop,
    };
    const alfa = Math.min(trecho(tc, 0, 0.25), 1 - trecho(tc, 4.5, 5.0));
    const cel = CARTAO_TUTORIAL[0][1];

    desenharPranchaTutorial(ctx, g, { destaqueTrilha: lane, alvos: true, tempo: t });
    desenharGradeTutorial(ctx, g, ['1,0']);
    if (tc > 0.7 && tc < 3.2) {
      ctx.save();
      ctx.globalAlpha = 1 - trecho(tc, 2.8, 3.2);
      tracejado(ctx, [pStart, pLane]);
      ctx.restore();
    }
    if (alfa > 0) {
      peca(ctx, cel.forma, cel.cor, g.t, pos.x, pos.y, {
        elevada: (kMove > 0 && kMove < 1) || (kDrop > 0 && kDrop < 1), alfa,
      });
    }

    const alfaDedo = Math.min(trecho(tc, 0.3, 0.55), 1 - trecho(tc, 2.1, 2.4));
    if (alfaDedo > 0) dedo(ctx, pos.x, pos.y - g.t * 0.15, g.t * 1.15, alfaDedo);
    ondaToque(ctx, pStart.x, pStart.y, g.t * 0.5, trecho(tc, 0.4, 1.1));
    ondaToque(ctx, pLane.x, pLane.y, g.t * 0.5, trecho(tc, 2.1, 2.8));
    ctx.restore();
  } else if (passo === 4) {
    // A trilha 2 tem duas peças; tocar na de cima faz ela subir pro corredor.
    // 1º tempo: a criança leva a peça pra trilha 3. 2º tempo: toca na porta
    // (seta pra cima) e a peça volta pra casa vazia mais perto da porta.
    const bw = Math.min(l * 0.54, a);
    const g = geoTutorial(bw, maxBh);
    const x = (l - bw) / 2;
    const y = (a - g.bh) / 2;
    ctx.save();
    ctx.translate(x, y);

    const ciclo = 5.2;
    const volta = Math.floor((((t % (ciclo * 2)) + ciclo * 2) % (ciclo * 2)) / ciclo);
    const tc = ((t % ciclo) + ciclo) % ciclo;
    const lane = 1;
    const cx = g.trilhaCx(lane);
    const pSlot1 = { x: cx, y: g.slotCy(1) };
    const pSlot0 = { x: cx, y: g.slotCy(0) };
    const pCorr = { x: cx, y: g.corredorCy };
    const base = CARTAO_TUTORIAL[0][1];
    const topo = CARTAO_TUTORIAL[1][1];
    const kSobe = suave(trecho(tc, 1.0, 1.6));
    let caminho;
    let k;
    let alvoToque;
    if (volta === 0) {
      const pLane = { x: g.trilhaCx(2), y: g.corredorCy };
      const pFundo = { x: g.trilhaCx(2), y: g.slotCy(0) };
      caminho = [pSlot1, pCorr, pLane, pFundo];
      alvoToque = pLane;
    } else {
      const pAbertura = { x: g.aberturaCx, y: g.corredorCy };
      const pPorta = { x: g.aberturaCx, y: g.gradeCellCy(g.porta.linha) };
      const pDestino = { x: g.gradeCellCx(0), y: g.gradeCellCy(1) };
      caminho = [pSlot1, pCorr, pAbertura, { x: g.aberturaCx, y: g.ripaY + g.ripaH / 2 }, pPorta, pDestino];
      alvoToque = pPorta;
    }
    // Sobe até o corredor (1º trecho) e, depois do 2º toque, faz o resto.
    const kResto = suave(trecho(tc, 2.6, 3.8));
    const d1 = Math.hypot(pCorr.x - pSlot1.x, pCorr.y - pSlot1.y);
    let total = 0;
    for (let i = 1; i < caminho.length; i++) total += Math.hypot(caminho[i].x - caminho[i - 1].x, caminho[i].y - caminho[i - 1].y);
    const f1 = d1 / total;
    k = kSobe * f1 + kResto * (1 - f1);
    const pos = percurso(caminho, k);
    const alfa = Math.min(trecho(tc, 0, 0.25), 1 - trecho(tc, 4.6, 5.1));
    const noCorredor = kSobe >= 1 && kResto <= 0;

    desenharPranchaTutorial(ctx, g, {
      tempo: t,
      alvos: noCorredor && volta === 0,
      destaqueTrilha: noCorredor && volta === 0 ? 2 : -1,
      portaAlvo: noCorredor,
    });
    desenharGradeTutorial(ctx, g, ['1,0', '1,1']);
    peca(ctx, base.forma, base.cor, g.t, pSlot0.x, pSlot0.y);
    if (k > 0 && k < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - trecho(tc, 3.8, 4.3);
      tracejado(ctx, caminho);
      ctx.restore();
    }
    if (alfa > 0) {
      peca(ctx, topo.forma, topo.cor, g.t, pos.x, pos.y, {
        elevada: k > 0 && k < 1, brilho: tc > 0.4 && tc < 0.95 ? 1 : 0, alfa,
      });
    }

    // 1º toque: na peça de cima. 2º toque: na trilha 3 ou na porta.
    const alfaDedo1 = Math.min(trecho(tc, 0.2, 0.45), 1 - trecho(tc, 1.0, 1.3));
    const bate1 = tc > 0.5 && tc < 0.9 ? 4 : 0;
    if (alfaDedo1 > 0) dedo(ctx, pSlot1.x, pSlot1.y - g.t * 0.15 + bate1, g.t * 1.15, alfaDedo1);
    ondaToque(ctx, pSlot1.x, pSlot1.y, g.t * 0.5, trecho(tc, 0.7, 1.4));
    const alfaDedo2 = Math.min(trecho(tc, 1.7, 1.95), 1 - trecho(tc, 2.6, 2.9));
    const bate2 = tc > 2.0 && tc < 2.5 ? 4 : 0;
    if (alfaDedo2 > 0) dedo(ctx, alvoToque.x, alvoToque.y - g.t * 0.15 + bate2, g.t * 1.15, alfaDedo2);
    ondaToque(ctx, alvoToque.x, alvoToque.y, g.t * 0.5, trecho(tc, 2.2, 2.9));
    ctx.restore();
  } else {
    // Cartão à esquerda, prancha cheia no meio (a trilha 2 com as peças
    // trocadas) e o botão CONFIRMAR à direita; o dedo toca nele e as peças
    // ganham o retorno: anel verde nas certas, tracejado nas erradas.
    const gap = Math.max(8, l * 0.03);
    const botaoL = Math.min(l * 0.24, 200);
    const bw = Math.min((l * 0.94 - botaoL - gap * 2) / 2, a * 0.96);
    const g = geoTutorial(bw, maxBh);
    const totalW = bw * 2 + botaoL + gap * 2;
    const x0 = (l - totalW) / 2;
    const yBoard = (a - g.bh) / 2;
    const xCard = x0;
    const xBoard = x0 + bw + gap;
    const bx = x0 + bw * 2 + gap * 2;
    const ciclo = 5.4;
    const tc = ((t % ciclo) + ciclo) % ciclo;
    const revelar = tc >= 1.3;
    const cheio = CARTAO_TUTORIAL.map((col) => col.map((cel) => ({ ...cel })));
    [cheio[1][0], cheio[1][1]] = [cheio[1][1], cheio[1][0]];

    ctx.save();
    ctx.translate(xCard, yBoard);
    desenharCartaoTutorial(ctx, g, CARTAO_TUTORIAL, -1);
    ctx.restore();

    ctx.save();
    ctx.translate(xBoard, yBoard);
    desenharPranchaTutorial(ctx, g, { tempo: t });
    cheio.forEach((col, i) => col.forEach((cel, k) => {
      const cx = g.trilhaCx(i);
      const cy = g.slotCy(k);
      peca(ctx, cel.forma, cel.cor, g.t, cx, cy);
      if (revelar) anel(ctx, cx, cy, g.t * 0.55, i === 1 ? 'revisar' : 'ok', t);
    }));
    ctx.restore();

    const bhBotao = Math.min(a * 0.2, 56);
    const byBotao = (a - bhBotao) / 2;
    const apertado = tc > 0.6 && tc < 1.3;
    ctx.save();
    ctx.translate(0, apertado ? 3 : 0);
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.roundRect(bx, byBotao + 4, botaoL, bhBotao, bhBotao / 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.roundRect(bx, byBotao, botaoL, bhBotao, bhBotao / 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 ' + Math.round(bhBotao * 0.38) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CONFIRMAR', bx + botaoL / 2, byBotao + bhBotao / 2 + 1);
    ctx.restore();

    const alfaDedo = Math.min(trecho(tc, 0.1, 0.4), 1 - trecho(tc, 1.4, 1.8));
    if (alfaDedo > 0) dedo(ctx, bx + botaoL * 0.82, byBotao + bhBotao * 0.7 + (apertado ? 5 : 0), bhBotao * 1.15, alfaDedo);
    ondaToque(ctx, bx + botaoL * 0.82, byBotao + bhBotao * 0.7, bhBotao * 0.8, trecho(tc, 0.6, 1.3));
  }

  ctx.restore();
}
