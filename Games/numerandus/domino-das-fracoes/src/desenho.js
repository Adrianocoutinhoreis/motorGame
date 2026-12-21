/**
 * desenho.js — o desenho do Dominó das Frações, compartilhado pela partida e pelo tutorial.
 *
 * Funções puras de canvas (recebem `ctx` e coordenadas, não guardam estado), para que o tutorial — que também é
 * a AJUDA dentro da partida (regra RE-05) — mostre exatamente as mesmas pedras da partida.
 *
 * As pedras seguem a foto do dominó físico (03/12/2026): marfim, com borda escura embaixo (a espessura), um
 * traço no meio, UMA metade com o número (numerador sobre denominador) e UMA com o desenho. O desenho depende do
 * denominador: círculo para 2, 3, 4 e 8; pentágono para 5; hexágono para 6. As partes pintadas são a fração.
 *
 * Nada aqui pisca.
 */

export const CORES = {
  /** O feltro (tema 'feltro' do motor) e a tinta clara sobre ele. */
  feltro: '#12322B',
  feltroClaro: '#1C4539',
  tinta: '#E7EEEA',
  tintaSuave: '#9DB5AB',
  /** A pedra: a face marfim, o contorno, a espessura (a borda escura de baixo) e a tinta dos números. */
  face: '#FBFAF6',
  contorno: '#B9B3A6',
  espessura: '#241B16',
  traco: '#2B2B2B',
  numero: '#1B2420',
  /** O destaque do arrasto: o espaço que vai receber a pedra e a prévia (verde serve, vermelho não serve). */
  serve: '#7CF0A2',
  naoServe: '#EF4444',
  /** Os botões e destaques da partida. */
  ouro: '#F5B83D',
  ouroTexto: '#2B1F00',
  computador: '#7C93B8',
  erroFundo: 'rgba(127, 29, 29, 0.92)',
  okFundo: 'rgba(20, 83, 45, 0.92)',
  etiqueta: 'rgba(6, 22, 17, 0.82)',
  painel: '#0F2A23',
  painelBorda: 'rgba(255, 255, 255, 0.18)',
};

/**
 * Uma cor por VALOR, no Fácil (as equivalentes nunca aparecem no Fácil), em matizes bem distantes: o 3/4
 * verde-azulado parecia o azul do 1/4 (pedido do humano, 03/12/2026). Índice = a classe da metade.
 * 1/6 vermelho, 1/4 azul, 1/3 verde, 1/2 laranja, 2/3 roxo, 3/4 marrom, 5/6 rosa.
 */
export const PALETA_VALOR = ['#E23B3B', '#2F6FDB', '#2E9B4E', '#F08A24', '#7E4CC9', '#8A5A2B', '#E0529C'];
/** No Médio e no Difícil, tudo vermelho (como o dominó do vídeo): a cor não entrega a resposta. */
export const VERMELHO = '#D83A34';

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
  for (const palavra of String(texto).split(' ')) {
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

/** O desenho de uma fração: o polígono (ou círculo) repartido em `den` partes iguais, `num` pintadas. */
export function desenharForma(ctx, num, den, cx, cy, r, cor) {
  const poligono = den === 5 || den === 6;
  const ang = (i) => (-90 + (360 * i) / den) * RAD;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.strokeStyle = CORES.numero;
  for (let i = 0; i < den; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    if (poligono) {
      ctx.lineTo(cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i)));
      ctx.lineTo(cx + r * Math.cos(ang(i + 1)), cy + r * Math.sin(ang(i + 1)));
    } else {
      ctx.arc(cx, cy, r, ang(i), ang(i + 1));
    }
    ctx.closePath();
    ctx.fillStyle = i < num ? cor : '#FFFFFF';
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** O número de uma fração (numerador sobre denominador, com o traço), centrado em (cx, cy) num quadrado de lado `s`. */
export function desenharNumero(ctx, num, den, cx, cy, s) {
  // 0,46 de s (era 0,34, 21/12/2026): no celular a fração da mão era a coisa mais difícil de ler do jogo. Os dois
  // números ocupam quase toda a altura da metade (com ~7% de folga em cima e embaixo), com o traço no meio.
  const tam = Math.round(s * 0.46);
  escrever(ctx, String(num), cx, cy - s * 0.24, tam, CORES.numero);
  escrever(ctx, String(den), cx, cy + s * 0.27, tam, CORES.numero);
  ctx.save();
  ctx.strokeStyle = CORES.numero;
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.28, cy + s * 0.015);
  ctx.lineTo(cx + s * 0.28, cy + s * 0.015);
  ctx.stroke();
  ctx.restore();
}

/** Uma metade da pedra, num quadrado de lado `s` com o canto em (x, y). `porValor`: a cor de cada valor (Fácil). */
export function desenharMetade(ctx, h, x, y, s, porValor = false) {
  const cx = x + s / 2;
  const cy = y + s / 2;
  if (h.rep === 'num') desenharNumero(ctx, h.num, h.den, cx, cy, s);
  else desenharForma(ctx, h.num, h.den, cx, cy, s * 0.34, porValor ? PALETA_VALOR[h.cls] : VERMELHO);
}

/**
 * Uma pedra com o canto em (x, y), de largura `w` e altura `h`: deitada se w ≥ h (a à esquerda, b à direita),
 * em pé se não (a em cima, b embaixo). A espessura escura aparece embaixo.
 *   sombra   a sombra no feltro (a pedra solta ou no ar)
 *   destaque uma cor de contorno grosso (a prévia do arrasto: verde serve, vermelho não serve)
 */
export function desenharPedra(ctx, x, y, w, h, a, b, { porValor = false, sombra = false, destaque = null, semMetades = false } = {}) {
  const deitada = w >= h;
  const s = deitada ? w / 2 : h / 2;
  const raio = s * 0.16;
  const esp = Math.max(2, s * 0.07);
  ctx.save();
  if (sombra) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = s * 0.3;
    ctx.shadowOffsetY = s * 0.12;
  }
  if (destaque) {
    ctx.shadowColor = destaque;
    ctx.shadowBlur = s * 0.35;
    ctx.shadowOffsetY = 0;
  }
  ctx.fillStyle = CORES.espessura;
  ctx.beginPath();
  ctx.roundRect(x, y + esp, w, h - esp, raio);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = CORES.face;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h - esp, raio);
  ctx.fill();
  ctx.lineWidth = destaque ? Math.max(3, s * 0.08) : Math.max(1, s * 0.025);
  ctx.strokeStyle = destaque ?? CORES.contorno;
  ctx.stroke();
  // o traço do meio
  ctx.strokeStyle = CORES.traco;
  ctx.lineWidth = Math.max(1.5, s * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (deitada) {
    ctx.moveTo(x + w / 2, y + (h - esp) * 0.16);
    ctx.lineTo(x + w / 2, y + (h - esp) * 0.84);
  } else {
    ctx.moveTo(x + w * 0.16, y + (h - esp) / 2);
    ctx.lineTo(x + w * 0.84, y + (h - esp) / 2);
  }
  ctx.stroke();
  ctx.restore();
  const m = (h - esp) / (deitada ? 1 : 2); // a altura útil de cada metade
  if (semMetades) return; // quem chama desenha as metades (o giro da mão: elas giram em volta do centro)
  if (deitada) {
    desenharMetade(ctx, a, x, y, Math.min(s, m), porValor);
    desenharMetade(ctx, b, x + s, y, Math.min(s, m), porValor);
  } else {
    desenharMetade(ctx, a, x, y, Math.min(w, m), porValor);
    desenharMetade(ctx, b, x, y + m, Math.min(w, m), porValor);
  }
}

/** Uma pedra virada para baixo (a mão do computador e a que voa do monte na distribuição). */
export function desenharPedraVirada(ctx, x, y, w, h, { sombra = false } = {}) {
  const s = Math.min(w, h);
  const raio = s * 0.16;
  const esp = Math.max(2, s * 0.07);
  ctx.save();
  if (sombra) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = s * 0.3;
    ctx.shadowOffsetY = s * 0.12;
  }
  ctx.fillStyle = CORES.espessura;
  ctx.beginPath();
  ctx.roundRect(x, y + esp, w, h - esp, raio);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#F4F1E6';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h - esp, raio);
  ctx.fill();
  ctx.lineWidth = Math.max(1, s * 0.025);
  ctx.strokeStyle = CORES.contorno;
  ctx.stroke();
  ctx.strokeStyle = '#DDD6C6';
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.beginPath();
  ctx.roundRect(x + s * 0.18, y + s * 0.18, w - s * 0.36, h - esp - s * 0.36, raio * 0.7);
  ctx.stroke();
  ctx.restore();
}

/** O espaço livre de uma ponta: o contorno tracejado (reto) ou pontilhado (curva), com a seta da direção. */
export function desenharEspaco(ctx, x, y, w, h, dir, { reto = true, mira = false, setas = true } = {}) {
  const s = Math.min(w, h);
  ctx.save();
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.strokeStyle = mira ? CORES.serve : 'rgba(255, 255, 255, 0.42)';
  ctx.fillStyle = mira ? 'rgba(124, 240, 162, 0.2)' : 'rgba(255, 255, 255, 0.04)';
  ctx.setLineDash(reto ? [s * 0.22, s * 0.14] : [s * 0.07, s * 0.11]);
  ctx.beginPath();
  ctx.roundRect(x + s * 0.04, y + s * 0.04, w - s * 0.08, h - s * 0.08, s * 0.2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  if (setas && dir) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const ang = { E: 0, S: 90, W: 180, N: -90 }[dir] * RAD;
    const c = s * 0.28;
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.strokeStyle = mira ? CORES.serve : 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = Math.max(2, s * 0.07);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-c, 0);
    ctx.lineTo(c, 0);
    ctx.moveTo(c - c * 0.55, -c * 0.5);
    ctx.lineTo(c, 0);
    ctx.lineTo(c - c * 0.55, c * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Uma estrela de 5 pontas centrada em (cx, cy), de raio `r`. As estrelas das rodadas: dourada = rodada da
 * criança, azul = do computador, cinza = empate, contorno claro = a rodada em jogo, apagada = a que ainda vem.
 */
export function desenharEstrela(ctx, cx, cy, r, estado) {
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
  ctx.lineWidth = Math.max(2, r * 0.14);
  const cheia = { sua: CORES.ouro, dele: CORES.computador, empate: 'rgba(255, 255, 255, 0.45)' }[estado];
  if (cheia) {
    ctx.fillStyle = cheia;
    ctx.fill();
    ctx.strokeStyle = cheia;
    ctx.stroke();
  } else {
    ctx.strokeStyle = estado === 'atual' ? '#FFFFFF' : 'rgba(255, 255, 255, 0.3)';
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * O ícone de girar a pedra (a opção que aparece só na peça escolhida, no giro manual): um círculo
 * claro com uma seta curva. Desenhado por cima da pedra, no canto de cima.
 */
export function desenharGirar(ctx, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(27, 36, 32, 0.35)';
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.stroke();
  ctx.strokeStyle = CORES.numero;
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.lineCap = 'round';
  const a0 = -Math.PI * 0.85;
  const a1 = Math.PI * 0.55;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.58, a0, a1);
  ctx.stroke();
  // a ponta da seta, na direção do arco
  const px = cx + r * 0.58 * Math.cos(a1);
  const py = cy + r * 0.58 * Math.sin(a1);
  const tang = a1 + Math.PI / 2;
  const p = r * 0.32;
  ctx.beginPath();
  ctx.moveTo(px + p * Math.cos(tang), py + p * Math.sin(tang));
  ctx.lineTo(px + p * Math.cos(tang + 2.5), py + p * Math.sin(tang + 2.5));
  ctx.lineTo(px + p * Math.cos(tang - 2.5), py + p * Math.sin(tang - 2.5));
  ctx.closePath();
  ctx.fillStyle = CORES.numero;
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------- o gesto do toque

/** Para onde o dedinho aponta (o giro em torno da ponta): a mão fica do lado OPOSTO. */
export const APONTA = { cima: Math.PI, baixo: 0, esquerda: Math.PI / 2, direita: -Math.PI / 2 };

/** O dedinho branco da coleção (o mesmo do Cubra Nove, do Cabo de Guerra e da Roleta). */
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
