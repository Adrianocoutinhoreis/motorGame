/**
 * desenho.js — o desenho da Roleta da Multiplicação, compartilhado pela partida e pelo tutorial.
 *
 * Funções puras de canvas (recebem `ctx` e coordenadas, não guardam estado), para que o tutorial — que
 * também é a AJUDA dentro da partida (regra RE-05) — mostre exatamente a mesma roleta e as mesmas fichas
 * que a criança vê na partida.
 *
 * As medidas da roleta saíram do protótipo jogável (artifact "Roleta da Multiplicação", 18/11/2026) e
 * são dadas numa roleta de raio 252; `k = R / 252` escala tudo. Os sinais (+, ×, =) são TRAÇOS, não
 * letras: o "+" de fonte ficava fora do centro (pedido do humano no protótipo).
 *
 * Nada aqui pisca: os destaques são estáveis; o pulso da ficha marcada pela ajuda é lento (cena).
 */
import { CASAS, FATIA_GRAUS, anguloDoFuro } from './regras.js';

export const CORES = {
  setor: '#FBFBFD',
  azul: '#2433A6',
  azulEscuro: '#18227A',
  vermelho: '#C42A3D',
  verde: '#2F8A45',
  roxo: '#6B3FA0',
  amarelo: '#E8C919',
  tinta: '#1D2340',
  tintaSuave: '#5B6280',
  furo: 'rgba(29, 35, 64, 0.28)',
  realce: 'rgba(36, 51, 166, 0.13)',
  /** O hover do mouse numa fatia vazia: azul-claro. */
  hover: 'rgba(36, 51, 166, 0.16)',
  /** O véu cinza leve sobre o resto da roleta quando uma fatia está selecionada (foco na fatia escolhida). */
  veu: 'rgba(91, 98, 128, 0.18)',
  /** O anel do retorno sobre o azul da roleta: tons claros (o verde e o coral escuros somem no azul). */
  okAnel: '#6EE7A0',
  erroAnel: '#FF8F86',
  /** Dentro da fatia selecionada (fundo azul): os números em branco e, na ajuda, numerador e denominador em tons claros. */
  branco: '#FFFFFF',
  verdeClaro: '#8FE3A8',
  lilasClaro: '#D9C2FF',
  /** As fichas de quem joga, no anel azul. */
  crianca: '#2FB38A',
  criancaBorda: '#1F7D5F',
  computador: '#F08A4B',
  computadorBorda: '#B8602C',
  ok: '#2F8F5B',
  okFundo: '#DCEFE3',
  okTexto: '#1E6B42',
  erro: '#C8403F',
  erroFundo: '#FBE1DF',
  erroTexto: '#A02C25',
  dica: '#D98C00',
  dicaFundo: '#FFF3D6',
  dicaTexto: '#8A5A00',
  painel: '#FFFFFF',
  painelBorda: '#D6D9E4',
};

/** As fichas de EVA da bandeja: [cor, borda (a espessura)] — verde, amarelo, rosa e azul, como no vídeo. */
export const PALETAS_FICHA = [['#B9E6C6', '#7FC495'], ['#F6E38A', '#CFB43F'], ['#F5C2C7', '#D68891'], ['#BFE0EF', '#7FB3CC']];

export const FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

export function escrever(ctx, texto, x, y, tamanho, cor, alinhamento = 'center', peso = 800) {
  ctx.font = `${peso} ${tamanho}px ${FONTE}`;
  ctx.fillStyle = cor;
  ctx.textAlign = alinhamento;
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, x, y);
}

/** Quebra `texto` em linhas que caibam em `largura` com a fonte atual do `ctx`. */
export function quebrarLinhas(ctx, texto, largura) {
  const linhas = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    const teste = atual ? `${atual} ${palavra}` : palavra;
    if (atual && ctx.measureText(teste).width > largura) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = teste;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

const RAD = Math.PI / 180;
const P = (r, graus) => [r * Math.cos(graus * RAD), r * Math.sin(graus * RAD)];

// ------------------------------------------------------------------- frações

/** Meia largura do traço de uma fração com algarismos de tamanho `tam`. */
export const meiaLarguraFracao = (f, tam) => Math.max(String(f.n).length, String(f.d).length) * tam * 0.32 + tam * 0.14;

/**
 * Uma fração centrada em (cx, cy): numerador, traço e denominador. `cores` pode separar
 * `{n, traco, d}` (a ajuda pinta os numeradores de verde e os denominadores de roxo).
 */
export function desenharFracao(ctx, cx, cy, f, tam, cor, cores = null) {
  const w = meiaLarguraFracao(f, tam);
  escrever(ctx, String(f.n), cx, cy - tam * 0.58, tam, cores?.n ?? cor);
  ctx.save();
  ctx.strokeStyle = cores?.traco ?? cor;
  ctx.lineWidth = Math.max(2, tam / 9);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w, cy);
  ctx.lineTo(cx + w, cy);
  ctx.stroke();
  ctx.restore();
  escrever(ctx, String(f.d), cx, cy + tam * 0.62, tam, cores?.d ?? cor);
}

/** O "×" em traços, centrado em (cx, cy), com meio-lado `s`. */
export function desenharVezes(ctx, cx, cy, s, cor, espessura) {
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - s);
  ctx.lineTo(cx + s, cy + s);
  ctx.moveTo(cx + s, cy - s);
  ctx.lineTo(cx - s, cy + s);
  ctx.stroke();
  ctx.restore();
}

/** O "=" em traços, centrado em (cx, cy): dois traços de meia-largura `s`, afastados `g`. */
export function desenharIgual(ctx, cx, cy, s, g, cor, espessura) {
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy - g / 2);
  ctx.lineTo(cx + s, cy - g / 2);
  ctx.moveTo(cx - s, cy + g / 2);
  ctx.lineTo(cx + s, cy + g / 2);
  ctx.stroke();
  ctx.restore();
}

/** O "+" em traços, centrado em (cx, cy), com meio-lado `s`. */
export function desenharMais(ctx, cx, cy, s, cor, espessura) {
  ctx.save();
  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s, cy);
  ctx.lineTo(cx + s, cy);
  ctx.moveTo(cx, cy - s);
  ctx.lineTo(cx, cy + s);
  ctx.stroke();
  ctx.restore();
}

// -------------------------------------------------------------------- roleta

/** Raios (numa roleta de 252) de cada anel e de cada coisa desenhada nele. */
export const ANEIS = {
  /**
   * Os anéis, de dentro para fora (roleta de 252): o miolo; a RODA MENOR (frações roxas, gira); o ANEL DOS
   * "×" (fixo, só os sinais); a RODA MAIOR (frações verdes, gira); a faixa do "=" (fixa); o anel azul.
   * Cada um com respiro: a fração mais apertada fica a ~6 px das divisórias e o × a ~6 px das bordas do anel dele (medido por conta).
   */
  miolo: 34, dentro: 104, vezesFora: 130, meio: 176, igual: 204, borda: 252,
  fracaoDentro: 90, raioVezes: 117, fracaoMeio: 153, sinalIgual: 190, furo: 226, larguraAzul: 44,
  tamDentro: 17, tamMeio: 30, raioFicha: 19, tamFicha: 11, raioFuroVazio: 16,
  /** O "×" (meio-lado) do anel fixo. */
  metadeVezes: 4.5,
  /** O "=": meio-comprimento dos traços (ao longo do raio) e a distância entre eles. */
  metadeIgual: 9, folgaIgual: 10,
};

/**
 * O ponto (cx, cy) é a fatia de um setor: devolve o furo sob (x, y) relativo ao centro, ou -1 se o
 * ponto está no miolo ou fora da roleta (com `folga` além da borda).
 */
export function furoSob(dx, dy, R, folga = 0, vista = 0) {
  const k = R / ANEIS.borda;
  const r = Math.hypot(dx, dy);
  if (r < ANEIS.miolo * k || r > R + folga) return -1;
  const g = Math.atan2(dy, dx) / RAD - vista;
  return ((Math.round((g + 90) / FATIA_GRAUS) % CASAS) + CASAS) % CASAS;
}

/** O centro do furo `i`, relativo ao centro da roleta, com a roleta girada `vista` graus. */
export function centroDoFuro(i, R, vista = 0) {
  const [x, y] = P(ANEIS.furo * (R / ANEIS.borda), anguloDoFuro(i) + vista);
  return { x, y };
}

/** Um caminho de fatia entre os raios r1 e r2, de g1 a g2 graus. */
function fatia(ctx, r1, r2, g1, g2) {
  ctx.beginPath();
  ctx.arc(0, 0, r2, g1 * RAD, g2 * RAD);
  ctx.arc(0, 0, r1, g2 * RAD, g1 * RAD, true);
  ctx.closePath();
}

/**
 * Uma ficha redonda num furo, centrada em (x, y): a cor de quem a pôs, a espessura embaixo (o EVA) e a
 * fração. `alfa` para a ficha errada do computador que sai.
 */
export function desenharFichaNoFuro(ctx, x, y, k, ficha, alfa = 1, vista = 0, escala = 1) {
  const dono = ficha.dono === 'c';
  const r = ANEIS.raioFicha * k;
  ctx.save();
  ctx.globalAlpha *= alfa;
  // Desfaz a vista em volta do centro da ficha: o número e a espessura (embaixo) ficam sempre em pé na tela.
  ctx.translate(x, y);
  ctx.rotate(-vista * RAD);
  ctx.scale(escala, escala);
  ctx.fillStyle = dono ? CORES.criancaBorda : CORES.computadorBorda;
  ctx.beginPath();
  ctx.arc(0, 3.5 * k, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dono ? CORES.crianca : CORES.computador;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  desenharFracao(ctx, 0, 0, ficha, ANEIS.tamFicha * k, CORES.tinta);
  ctx.restore();
}

/**
 * A roleta inteira, centrada em (0, 0) do `ctx`, com raio `R`. `est`:
 *   roleta       `{meio, dentro}` (as frações impressas)
 *   angMeio      quanto o anel do meio está girado (graus, horário)
 *   angDentro    quanto o anel de dentro está girado
 *   fichas       12 posições: null ou `{dono:'c'|'p', n, d, alfa?}`
 *   sel          o furo escolhido (fatia realçada), ou -1
 *   esperando    o furo escolhido espera a ficha da criança (contorno tracejado amarelo)
 *   sobre        a ficha arrastada está em cima do furo escolhido (furo amarelo cheio)
 *   coresConta   `{n, d}` para pintar a conta escolhida pela ajuda (numeradores verdes, denominadores roxos)
 */
export function desenharRoleta(ctx, R, est) {
  const k = R / ANEIS.borda;
  const A = ANEIS;
  const vista = est.vista ?? 0;
  const sentidoVista = est.sentidoVista ?? -1;
  ctx.save();
  ctx.rotate(vista * RAD);

  // O disco, com sombra na toalha.
  ctx.save();
  ctx.shadowColor = 'rgba(20, 28, 60, 0.32)';
  ctx.shadowBlur = 28 * k;
  ctx.shadowOffsetY = 12 * k;
  ctx.fillStyle = CORES.setor;
  ctx.beginPath();
  ctx.arc(0, 0, A.borda * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = CORES.vermelho;
  ctx.lineWidth = 5 * k;
  ctx.beginPath();
  ctx.arc(0, 0, (A.borda - 2.5) * k, 0, Math.PI * 2);
  ctx.stroke();

  // O anel azul dos furos (fixo).
  ctx.strokeStyle = CORES.azul;
  ctx.lineWidth = A.larguraAzul * k;
  ctx.beginPath();
  ctx.arc(0, 0, A.furo * k, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = CORES.vermelho;
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.arc(0, 0, A.igual * k, 0, Math.PI * 2);
  ctx.stroke();

  // A faixa do "=" (fixa) e as divisórias dela.
  for (let i = 0; i < CASAS; i++) {
    const g = anguloDoFuro(i) + FATIA_GRAUS / 2;
    const [x1, y1] = P(A.meio * k, g);
    const [x2, y2] = P(A.igual * k, g);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // O anel do meio (gira).
  ctx.fillStyle = CORES.setor;
  ctx.beginPath();
  ctx.arc(0, 0, A.meio * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Na fatia selecionada (fundo azul) o texto é branco; com a ajuda, numerador e denominador em tons claros.
  const naSelecionada = (furo) => est.sel >= 0 && furo === est.sel;
  const coresDaSel = () => (est.coresConta ? { n: CORES.verdeClaro, d: CORES.lilasClaro, traco: CORES.branco } : null);
  for (let j = 0; j < CASAS; j++) {
    const g = anguloDoFuro(j) + est.angMeio;
    const [x1, y1] = P(A.vezesFora * k, g + FATIA_GRAUS / 2);
    const [x2, y2] = P(A.meio * k, g + FATIA_GRAUS / 2);
    ctx.strokeStyle = CORES.vermelho;
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // O anel dos "×" (fixo): o disco, as divisórias entre as fatias e a borda de dentro dele.
  ctx.fillStyle = CORES.setor;
  ctx.beginPath();
  ctx.arc(0, 0, A.vezesFora * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < CASAS; i++) {
    const g = anguloDoFuro(i) + FATIA_GRAUS / 2;
    const [x1, y1] = P(A.dentro * k, g);
    const [x2, y2] = P(A.vezesFora * k, g);
    ctx.strokeStyle = CORES.vermelho;
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  // A roda menor (gira): o disco dela, por cima do anel dos "×".
  ctx.strokeStyle = CORES.vermelho;
  ctx.lineWidth = 2 * k;
  ctx.fillStyle = CORES.setor;
  ctx.beginPath();
  ctx.arc(0, 0, A.dentro * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // O hover do mouse: a fatia vazia sob ele ganha um azul-claro (e o furo dela, um contorno azul).
  if (est.hover >= 0 && est.hover !== est.sel) {
    const g = anguloDoFuro(est.hover);
    fatia(ctx, A.miolo * k, A.igual * k, g - FATIA_GRAUS / 2, g + FATIA_GRAUS / 2);
    ctx.fillStyle = CORES.hover;
    ctx.fill();
  }
  // A fatia SELECIONADA: azul cheio até a faixa do "=", com as linhas dos anéis em branco; os números dela, em
  // branco (mais abaixo). O "=" amarelo lê bem no azul.
  if (est.sel >= 0) {
    const g = anguloDoFuro(est.sel);
    const a1 = g - FATIA_GRAUS / 2;
    const a2 = g + FATIA_GRAUS / 2;
    fatia(ctx, A.miolo * k, A.igual * k, a1, a2);
    ctx.fillStyle = CORES.azul;
    ctx.fill();
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5 * k;
    for (const r of [A.dentro, A.vezesFora, A.meio]) {
      ctx.beginPath();
      ctx.arc(0, 0, r * k, a1 * RAD, a2 * RAD);
      ctx.stroke();
    }
    ctx.restore();
  }
  // As frações do anel do meio.
  for (let j = 0; j < CASAS; j++) {
    const g = anguloDoFuro(j) + est.angMeio;
    const sel = naSelecionada(furoMaisPerto(g));
    const cores = sel ? coresDaSel() : null;
    noAnel(ctx, A.fracaoMeio * k, g, () => desenharFracao(ctx, 0, 0, est.roleta.meio[j], A.tamMeio * k, sel ? CORES.branco : CORES.verde, cores), rotacaoDoTexto(g, vista, sentidoVista));
  }

  // O anel de dentro (gira).
  for (let j = 0; j < CASAS; j++) {
    const g = anguloDoFuro(j) + est.angDentro;
    const [x1, y1] = P(A.miolo * k, g + FATIA_GRAUS / 2);
    const [x2, y2] = P(A.dentro * k, g + FATIA_GRAUS / 2);
    ctx.strokeStyle = CORES.vermelho;
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const sel = naSelecionada(furoMaisPerto(g));
    const cores = sel ? coresDaSel() : null;
    const f = est.roleta.dentro[j];
    noAnel(ctx, A.fracaoDentro * k, g, () => desenharFracao(ctx, 0, 0, f, A.tamDentro * k, sel ? CORES.branco : CORES.roxo, cores), rotacaoDoTexto(g, vista, sentidoVista));
  }
  // Os "×" ficam no ANEL DELES, PARADOS, um em cada fatia, logo depois da fração da roda menor (no lado de
  // fora): são da base da roleta. Só as frações das duas rodas giram (pedidos do humano, 01/12/2026).
  for (let i = 0; i < CASAS; i++) {
    noAnel(ctx, A.raioVezes * k, anguloDoFuro(i), () => desenharVezes(ctx, 0, 0, A.metadeVezes * k, i === est.sel ? CORES.branco : CORES.roxo, 2.8 * k));
  }

  // O miolo com o "+" (o pino do brinquedo).
  ctx.fillStyle = CORES.setor;
  ctx.strokeStyle = CORES.vermelho;
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.arc(0, 0, A.miolo * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // O "+" fica sempre em pé na tela: girado 45° (ou 60°) pela vista, viraria um "×" numa roleta de multiplicação.
  ctx.save();
  ctx.rotate(-vista * RAD);
  desenharMais(ctx, 0, 0, 13 * k, CORES.tinta, 6 * k);
  ctx.restore();

  // Os sinais de "=" e os furos com as fichas.
  for (let i = 0; i < CASAS; i++) {
    const g = anguloDoFuro(i);
    noAnel(ctx, A.sinalIgual * k, g, () => desenharIgual(ctx, 0, 0, A.metadeIgual * k, A.folgaIgual * k, CORES.amarelo, 3.8 * k));
    const [hx0, hy0] = P(A.furo * k, g);
    const retorno = est.retorno && est.retorno.i === i ? est.retorno : null;
    // O balanço calmo do erro: ao longo da tangente (para ficar dentro do anel azul), duas idas e vindas em 0,4 s.
    const abalo = retorno && retorno.tipo === 'errado' && retorno.t < 0.4 ? Math.sin((retorno.t / 0.4) * Math.PI * 4) * 5 * k : 0;
    const hx = hx0 - Math.sin(g * RAD) * abalo;
    const hy = hy0 + Math.cos(g * RAD) * abalo;
    // O pouso da ficha que acabou de acertar: cresce 18% e volta, em 0,35 s.
    const pouso = retorno && retorno.tipo === 'certo' && retorno.t < 0.35 ? 1 + 0.18 * Math.sin((retorno.t / 0.35) * Math.PI) : 1;
    const f = est.fichas[i];
    if (f) {
      desenharFichaNoFuro(ctx, hx, hy, k, f, f.alfa ?? 1, vista, pouso);
    } else if (i === est.sel && est.esperando) {
      ctx.save();
      ctx.fillStyle = est.sobre ? CORES.amarelo : CORES.setor;
      ctx.strokeStyle = CORES.amarelo;
      ctx.lineWidth = 3.5 * k;
      if (!est.sobre) ctx.setLineDash([5 * k, 4 * k]);
      ctx.beginPath();
      ctx.arc(hx, hy, (est.sobre ? 21 : 18) * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      const sobMouse = i === est.hover;
      ctx.fillStyle = CORES.setor;
      ctx.strokeStyle = sobMouse ? CORES.branco : CORES.furo;
      ctx.lineWidth = (sobMouse ? 3.5 : 1.5) * k;
      ctx.beginPath();
      ctx.arc(hx, hy, (sobMouse ? A.raioFuroVazio + 1 : A.raioFuroVazio) * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // FOCO na fatia escolhida: o resto da roleta (o disco todo menos a fatia selecionada e, se houver, a fatia sob
  // o mouse, que continua viva para mostrar que dá para trocar) fica com um véu cinza leve. É um recorte par-ímpar
  // (disco menos as fatias), desenhado antes dos contornos para eles ficarem por cima, inteiros.
  if (est.sel >= 0) {
    const buraco = (i) => {
      const g1 = (anguloDoFuro(i) - FATIA_GRAUS / 2) * RAD;
      const g2 = (anguloDoFuro(i) + FATIA_GRAUS / 2) * RAD;
      const r1 = A.miolo * k;
      const r2 = (A.borda - 4) * k;
      ctx.moveTo(r2 * Math.cos(g1), r2 * Math.sin(g1));
      ctx.arc(0, 0, r2, g1, g2);
      ctx.arc(0, 0, r1, g2, g1, true);
      ctx.closePath();
    };
    ctx.beginPath();
    ctx.arc(0, 0, A.borda * k, 0, Math.PI * 2);
    ctx.closePath();
    buraco(est.sel);
    if (est.hover >= 0 && est.hover !== est.sel) buraco(est.hover);
    ctx.fillStyle = CORES.veu;
    ctx.fill('evenodd');
  }

  // O contorno da fatia escolhida, por cima de tudo.
  if (est.sel >= 0) {
    const g = anguloDoFuro(est.sel);
    fatia(ctx, A.miolo * k, (A.borda - 4) * k, g - FATIA_GRAUS / 2, g + FATIA_GRAUS / 2);
    ctx.strokeStyle = CORES.azulEscuro;
    ctx.lineWidth = 3.5 * k;
    ctx.stroke();
  }
  if (est.hover >= 0 && est.hover !== est.sel) {
    const g = anguloDoFuro(est.hover);
    fatia(ctx, A.miolo * k, (A.borda - 4) * k, g - FATIA_GRAUS / 2, g + FATIA_GRAUS / 2);
    ctx.strokeStyle = CORES.azul;
    ctx.lineWidth = 3 * k;
    ctx.stroke();
  }
  // O RETORNO na própria roleta, onde o olho está (e não só no painel): um anel que se abre e apaga no furo e o
  // contorno da fatia na mesma cor. Verde no acerto; coral no erro (junto com o balanço do furo, acima). Como o
  // Cubra Nove. Nada pisca: o anel aparece uma vez e some devagar.
  const ret = est.retorno;
  if (ret) {
    const e = Math.min(1, ret.t / ret.dur);
    const alfa = e < 0.3 ? 0.9 : 0.9 * (1 - (e - 0.3) / 0.7);
    const gr = anguloDoFuro(ret.i);
    const [rx, ry] = P(A.furo * k, gr);
    ctx.save();
    ctx.globalAlpha *= alfa;
    ctx.strokeStyle = ret.tipo === 'certo' ? CORES.okAnel : CORES.erroAnel;
    ctx.lineWidth = 5 * k;
    ctx.beginPath();
    ctx.arc(rx, ry, (A.raioFicha + 3 + (ret.tipo === 'certo' ? 14 * e : 2)) * k, 0, Math.PI * 2);
    ctx.stroke();
    fatia(ctx, A.miolo * k, (A.borda - 4) * k, gr - FATIA_GRAUS / 2, gr + FATIA_GRAUS / 2);
    ctx.lineWidth = 3.5 * k;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Desenha `fn` preso a um anel, no raio `r` e no ângulo `g` (graus), como o texto impresso na roleta de
 * verdade (foto da referência): o desenho gira junto com o anel e é LIDO AO LONGO DO RAIO, de dentro para
 * fora. O +x do desenho aponta para fora; o -y (o "alto": o numerador) para o lado anti-horário.
 * (0,0) é o ponto do anel.
 */
function noAnel(ctx, r, g, fn, rotacao = g) {
  const [x, y] = P(r, g);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotacao * RAD);
  fn();
  ctx.restore();
}

/**
 * O ângulo (graus) em que o texto de uma fração é girado, quando ela está no ângulo "g" da roleta, para que
 * NENHUM número fique de cabeça para baixo (pedido do humano, 01/12/2026).
 *
 * O texto é lido ao longo do raio (ver noAnel): girado em "g". Na metade esquerda da roleta isso o deixaria de
 * ponta-cabeça, então o ângulo é levado para uma faixa de 180° (soma ou tira 180°): o texto fica sempre em pé,
 * inclinado ou de lado, nunca com o "alto" para baixo.
 *
 * Sem animação (pedido do humano): enquanto a roleta gira, o texto acompanha a fatia e vira 180° de uma vez ao
 * cruzar o topo ou o fundo (g = ±90°, onde ele está de lado). As frações que estão no topo e no fundo precisam
 * virar em algum ponto do giro; o parâmetro "sentido" (o do último giro pelas setas: +1 horário, -1 anti-horário)
 * escolhe ONDE, para a virada ficar no COMEÇO do giro e nunca no fim, nos dois sentidos:
 *   sentido -1 (anti-horário): faixa [-90°, 90°): a fração que chega ao topo ou ao fundo chega sem virar, e a que
 *                              sai vira no primeiro instante do giro (onde ninguém vê);
 *   sentido +1 (horário):      faixa (-90°, 90°], o espelho disso.
 * Com um só intervalo fixo, uma das setas virava os números no último instante, quando a roleta já está parando,
 * e parecia "o número mudando" (pedido do humano: as duas setas se comportarem como a da esquerda).
 * Em repouso (as fatias a cada 30°) só o topo e o fundo dependem do sentido: de lado, para um lado ou para o
 * outro; o resto é radial (a direita como é, a esquerda virada 180°).
 */
export function anguloDoTexto(g, sentido = -1) {
  if (sentido > 0) return 90 - ((((90 - g) % 180) + 180) % 180);
  return ((((g + 90) % 180) + 180) % 180) - 90;
}

/**
 * A rotação do texto DENTRO da roleta girada "vista" graus (as setas da roleta). O texto tem de ficar certo na
 * TELA, e não na roleta: o ângulo na tela é "g + vista", então a rotação relativa é o ângulo certo dele menos
 * a vista (que a roleta inteira já aplicou). Com vista 0, é o próprio anguloDoTexto.
 */
export const rotacaoDoTexto = (g, vista = 0, sentido = -1) => anguloDoTexto(g + vista, sentido) - vista;

/** O furo mais perto do ângulo `g` (para saber se uma fração girada está na fatia escolhida). */
function furoMaisPerto(g) {
  return ((Math.round((g + 90) / FATIA_GRAUS) % CASAS) + CASAS) % CASAS;
}

// -------------------------------------------------------------------- fichas

/**
 * Uma ficha de EVA da bandeja, centrada em (cx, cy), quadrada de lado `lado`: a espessura (a borda mais
 * escura deslocada para baixo), o brilho no topo e a sombra na mesa. `paleta` é `[cor, borda]`.
 *   erguida   no ar (arrasto): sobe, inclina, a sombra cresce
 *   apagada   já tentada e errada: fica clara e não se pega mais
 *   marcada   a ajuda do Fácil mostra qual é: contorno âmbar com `pulso` (0..1)
 */
export function desenharFicha(ctx, cx, cy, lado, f, paleta, { erguida = false, apagada = false, marcada = false, pulso = 0 } = {}) {
  const [cor, borda] = paleta;
  const esp = lado * 0.08;
  const raio = lado * 0.22;
  ctx.save();
  ctx.translate(cx, cy);
  if (erguida) {
    ctx.translate(0, -6);
    ctx.rotate(-5 * RAD);
    ctx.scale(1.1, 1.1);
  }
  if (apagada) ctx.globalAlpha *= 0.32;
  const x = -lado / 2;
  const y = -lado / 2;
  // A sombra na mesa e a espessura.
  ctx.save();
  ctx.shadowColor = 'rgba(20, 28, 60, 0.34)';
  ctx.shadowBlur = erguida ? 28 : 12;
  ctx.shadowOffsetY = erguida ? 22 : 8;
  ctx.fillStyle = borda;
  ctx.beginPath();
  ctx.roundRect(x, y + esp, lado, lado, raio);
  ctx.fill();
  ctx.restore();
  // O topo, com o brilho que desce.
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.roundRect(x, y, lado, lado, raio);
  ctx.fill();
  const brilho = ctx.createLinearGradient(0, y, 0, y + lado);
  brilho.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
  brilho.addColorStop(0.48, 'rgba(255, 255, 255, 0.08)');
  brilho.addColorStop(1, 'rgba(0, 0, 0, 0.04)');
  ctx.fillStyle = brilho;
  ctx.fill();
  // O filete de luz na aresta de cima.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + raio, y + 1.5);
  ctx.lineTo(x + lado - raio, y + 1.5);
  ctx.stroke();
  if (marcada) {
    ctx.save();
    ctx.shadowColor = CORES.dica;
    ctx.shadowBlur = 4 + 18 * pulso;
    ctx.strokeStyle = CORES.dica;
    ctx.lineWidth = 5 + 3 * pulso;
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, lado + 12, lado + esp + 12, raio + 6);
    ctx.stroke();
    ctx.restore();
  }
  desenharFracao(ctx, 0, 0, f, Math.round(lado * 0.27), CORES.tinta);
  ctx.restore();
}

// ------------------------------------------------------------- o gesto do toque

/** Para onde o dedinho aponta (o giro em torno da ponta): a mão fica do lado OPOSTO. */
export const APONTA = { cima: Math.PI, baixo: 0, esquerda: Math.PI / 2, direita: -Math.PI / 2 };

/** O dedinho branco da coleção (o mesmo do Cubra Nove e do Cabo de Guerra). */
export function desenharDedo(ctx, cx, yPonta, h, alfa = 1, angulo = APONTA.cima) {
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
  ctx.globalAlpha *= alfa;
  ctx.translate(cx, yPonta);
  ctx.rotate(angulo);
  ctx.translate(-cx, -yPonta);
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

export function desenharOndaToque(ctx, x, y, raio, d, cor = '36, 51, 166') {
  if (d <= 0 || d >= 1) return;
  ctx.save();
  ctx.strokeStyle = `rgba(${cor}, ${1 - d})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, raio * (0.4 + d * 0.9), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Uma estrela de 5 pontas centrada em (cx, cy), de raio "r" (a ponta de cima aponta para cima).
 *   cheia   preenchida (a rodada que já foi ou que está valendo) ou só o contorno (a que ainda vai vir)
 *   cor, borda   o preenchimento e o contorno da estrela cheia
 *   brilho  um halo suave em volta, para a estrela da rodada atual
 */
export function desenharEstrela(ctx, cx, cy, r, { cheia = true, cor = '#F5B301', borda = '#B97F00', brilho = false } = {}) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const raio = i % 2 === 0 ? r : r * 0.48;
    const ang = (-90 + i * 36) * RAD;
    const x = cx + raio * Math.cos(ang);
    const y = cy + raio * Math.sin(ang);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  if (cheia) {
    if (brilho) {
      ctx.shadowColor = 'rgba(245, 179, 1, 0.75)';
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = cor;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = borda;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8A93B0';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Uma seta curva que acompanha a borda da roleta (as setas que giram a roleta inteira), com o centro da roleta
 * em (0, 0) do ctx. "rabo" e "ponta" são ângulos (graus do canvas); "sentido" é +1 (horário) ou -1 (anti-horário):
 * a ponta fica depois do rabo nesse sentido. O contorno é branco, para separar a seta do azul da roleta e da toalha.
 * Serve à partida (SetaGiro) e ao passo das setas do tutorial.
 */
export function desenharSetaCurva(ctx, { raio, meia, cabeca, rabo, ponta, cabecaGraus, sentido, cor, linha = 4.5, sombra = 10, sombraY = 4, alfa = 1 }) {
  const s = sentido;
  const a0 = rabo * RAD;
  const aCab = (ponta - s * cabecaGraus) * RAD;
  const aP = ponta * RAD;
  ctx.save();
  ctx.globalAlpha *= alfa;
  // O corpo curvo até a base da cabeça, a cabeça (largura 2 x cabeca), a ponta, e a volta pela borda de dentro.
  ctx.beginPath();
  ctx.arc(0, 0, raio + meia, a0, aCab, s < 0);
  ctx.lineTo((raio + cabeca) * Math.cos(aCab), (raio + cabeca) * Math.sin(aCab));
  ctx.lineTo(raio * Math.cos(aP), raio * Math.sin(aP));
  ctx.lineTo((raio - cabeca) * Math.cos(aCab), (raio - cabeca) * Math.sin(aCab));
  ctx.arc(0, 0, raio - meia, aCab, a0, s > 0);
  ctx.closePath();
  ctx.shadowColor = 'rgba(20, 28, 60, 0.45)';
  ctx.shadowBlur = sombra;
  ctx.shadowOffsetY = sombraY;
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = linha;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = CORES.branco;
  ctx.stroke();
  ctx.restore();
}

/** Um botão em miniatura (CERTO, ERRADO) para o tutorial. */
export function desenharBotaoMini(ctx, x, y, w, h, texto, cor, corTexto, apertado = false) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y + 5, w, h, 16);
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.roundRect(x, y + (apertado ? 4 : 0), w, h, 16);
  ctx.fill();
  escrever(ctx, texto, x + w / 2, y + h / 2 + (apertado ? 4 : 0) + 1, Math.round(h * 0.42), corTexto);
  ctx.restore();
}
