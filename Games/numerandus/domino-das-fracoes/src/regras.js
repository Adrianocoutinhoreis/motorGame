/**
 * regras.js — a lógica do Dominó das Frações, sem desenho e sem tempo (testável em Node).
 *
 * Tudo aqui saiu do protótipo jogável (artifact "Dominó das Frações", 03/12/2026) e foi conferido nele por
 * simulação: o conjunto de pedras, o encaixe por valor, a mesa "como se joga o dominó" (a criança escolhe a
 * direção em cada ponta), quem começa a rodada e as rodadas.
 *
 * Unidades da mesa: u = MEIA pedra. Uma pedra deitada ocupa 2 × 1; em pé, 1 × 2. A primeira pedra fica no
 * centro (0, 0) e a fila cresce pelas duas pontas: a esquerda ("E") e a direita ("D").
 */

// -------------------------------------------------------------------- o conjunto

/**
 * Os valores ("classes") de cada nível, em ordem crescente: a ordem É a comparação (classe maior = fração
 * maior). `equiv`: as metades podem vir em formas equivalentes (2/4 no lugar de 1/2) até o denominador `maxDen`.
 */
export const CONJUNTOS = {
  facil: { classes: [[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6]], equiv: false, maxDen: 6 },
  medio: { classes: [[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6]], equiv: true, maxDen: 6 },
  dificil: { classes: [[1, 8], [1, 4], [3, 8], [1, 2], [5, 8], [3, 4], [7, 8]], equiv: true, maxDen: 8 },
};

/** As formas de escrever uma classe: [p, q] e, se `equiv`, os equivalentes com denominador até `maxDen`. */
export function formasDe([p, q], { equiv, maxDen }) {
  const out = [[p, q]];
  if (equiv) for (let k = 2; k * q <= maxDen; k++) out.push([p * k, q * k]);
  return out;
}

export const sortear = (lista, aleatorio = Math.random) => lista[Math.floor(aleatorio() * lista.length)];

export function embaralhar(lista, aleatorio = Math.random) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * As 28 pedras: uma para cada par de classes {i, j} com i ≤ j (as 7 carroças incluídas), como o dominó
 * duplo-seis. Cada pedra tem UMA metade desenhada e UMA numérica (como as pedras da foto); qual é qual, e a
 * forma de cada metade (no Médio e no Difícil), são sorteadas. Embaralhadas.
 * Uma metade: { cls, num, den, rep: 'desenho' | 'num' }.
 */
export function criarPedras(conjunto, aleatorio = Math.random) {
  const pedras = [];
  let id = 0;
  const n = conjunto.classes.length;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const h = [i, j].map((c) => {
        const [num, den] = sortear(formasDe(conjunto.classes[c], conjunto), aleatorio);
        return { cls: c, num, den, rep: 'num' };
      });
      h[aleatorio() < 0.5 ? 0 : 1].rep = 'desenho';
      pedras.push({ id: id++, h });
    }
  }
  return embaralhar(pedras, aleatorio);
}

export const ehCarroca = (s) => s.h[0].cls === s.h[1].cls;
export const rotulo = (h) => `${h.num}/${h.den}`;
export const valor = (h) => h.num / h.den;

// -------------------------------------------------------------- a mesa (geometria)

export const VET = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
export const PERP = { E: ['N', 'S'], W: ['N', 'S'], N: ['W', 'E'], S: ['W', 'E'] };
const quad = (cx, cy) => ({ x: cx - 0.5, y: cy - 0.5, w: 1, h: 1 });

/**
 * A pedra que sai de uma ponta na direção `d`. A ponta é dada pelo centro da metade de fora (cx, cy). A pedra
 * encosta na ponta e segue reta (d igual à direção da ponta) ou faz a curva (d perpendicular): na curva ela
 * encosta no LADO da última metade, como no dominó de mesa. Toda pedra, carroça ou não, ocupa exatamente o
 * espaço mostrado (a carroça não entra atravessada: pedido do humano, 03/12/2026).
 *   rect             o retângulo da pedra (em u)
 *   orient           'h' deitada, 'v' em pé
 *   rIn, rOut        a metade que encosta na ponta e a que vira a nova ponta
 *   primeiraInterna  indo para a direita (E) ou para baixo (S), a metade que encosta é a da esquerda/de cima
 */
export function pecaNaDirecao(cx, cy, d) {
  const [vx, vy] = VET[d];
  const horiz = vy === 0;
  const c1 = [cx + vx, cy + vy];
  const c2 = [cx + 2 * vx, cy + 2 * vy];
  return {
    rect: { x: Math.min(c1[0], c2[0]) - 0.5, y: Math.min(c1[1], c2[1]) - 0.5, w: horiz ? 2 : 1, h: horiz ? 1 : 2 },
    orient: horiz ? 'h' : 'v',
    rIn: quad(c1[0], c1[1]),
    rOut: quad(c2[0], c2[1]),
    fim: { cx: c2[0], cy: c2[1], d },
    primeiraInterna: d === 'E' || d === 'S',
  };
}

export const cruza = (a, b) => {
  const e = 0.01;
  return a.x < b.x + b.w - e && b.x < a.x + a.w - e && a.y < b.y + b.h - e && b.y < a.y + a.h - e;
};

/** O "mundo" da fila: LIM meias pedras para cada lado do centro e LIMY para cima e para baixo. */
export const MUNDO = { LIM: 13, LIMY: 7 };

export function cabe(rect, ocupados, mundo = MUNDO) {
  const e = 0.01;
  if (rect.x < -mundo.LIM - e || rect.x + rect.w > mundo.LIM + e || rect.y < -mundo.LIMY - e || rect.y + rect.h > mundo.LIMY + e) return false;
  return !ocupados.some((o) => cruza(rect, o));
}

/**
 * Onde está cada pedra da fila, e os espaços livres em cada ponta.
 *   cadeia  a fila, da ponta esquerda à direita: itens { s, L, R, dir } (L e R são as metades na ordem da fila;
 *           `dir` é a direção em que a pedra saiu da ponta; a primeira pedra não tem)
 *   esq     o índice da primeira pedra posta (quantas pedras foram para a esquerda)
 * Devolve:
 *   pecas    [{ it, rect, orient, a, b, rIn, rOut }]: a e b são as metades na tela (esquerda/cima, direita/baixo)
 *   fins     { E, D }: a ponta aberta de cada lado { cx, cy, d, rect }
 *   alvos    [{ lado, dir, rect, reto }]: os espaços livres (reto = seguindo a direção da ponta)
 *   ocupados os retângulos das pedras
 * Quando um espaço de uma ponta cai em cima de um espaço da outra, fica só um: o reto ganha da curva; entre dois
 * iguais, o da ponta esquerda.
 */
export function layoutMesa(cadeia, esq, mundo = MUNDO) {
  if (!cadeia.length) {
    return { pecas: [], fins: null, ocupados: [], alvos: [{ lado: 'D', dir: 'E', rect: { x: -1, y: -0.5, w: 2, h: 1 }, reto: true }] };
  }
  const anc = cadeia[esq];
  const ra = { x: -1, y: -0.5, w: 2, h: 1 };
  const pecas = [{ it: anc, rect: ra, orient: 'h', a: anc.L, b: anc.R, rIn: ra, rOut: ra }];
  const fins = {
    E: { cx: -0.5, cy: 0, d: 'W', rect: quad(-0.5, 0) },
    D: { cx: 0.5, cy: 0, d: 'E', rect: quad(0.5, 0) },
  };
  const braco = (itens, lado) => {
    for (const it of itens) {
      const f = fins[lado];
      const inn = lado === 'D' ? it.L : it.R;
      const ext = lado === 'D' ? it.R : it.L;
      const p = pecaNaDirecao(f.cx, f.cy, it.dir);
      pecas.push({ it, rect: p.rect, orient: p.orient, a: p.primeiraInterna ? inn : ext, b: p.primeiraInterna ? ext : inn, rIn: p.rIn, rOut: p.rOut });
      fins[lado] = { cx: p.fim.cx, cy: p.fim.cy, d: p.fim.d, rect: p.rOut };
    }
  };
  braco(cadeia.slice(esq + 1), 'D');
  braco(cadeia.slice(0, esq).reverse(), 'E');
  const ocupados = pecas.map((p) => p.rect);
  let alvos = [];
  for (const lado of ['E', 'D']) {
    const f = fins[lado];
    for (const d of [f.d, ...PERP[f.d]]) {
      const p = pecaNaDirecao(f.cx, f.cy, d);
      if (cabe(p.rect, ocupados, mundo)) alvos.push({ lado, dir: d, rect: p.rect, reto: d === f.d });
    }
  }
  alvos = alvos.filter((a, i) => !alvos.some((b, j) => {
    if (j === i || b.lado === a.lado || !cruza(a.rect, b.rect)) return false;
    if (a.reto !== b.reto) return b.reto;
    return b.lado === 'E';
  }));
  return { pecas, fins, ocupados, alvos };
}

// ------------------------------------------------------------------- as jogadas

export const pontaEsq = (cadeia) => (cadeia.length ? cadeia[0].L : null);
export const pontaDir = (cadeia) => (cadeia.length ? cadeia[cadeia.length - 1].R : null);

/** As direções livres de uma ponta, já sem as que caem em cima de um espaço da outra ponta. */
export function direcoesLivres(layout, lado) {
  return layout.alvos.filter((a) => a.lado === lado).map((a) => a.dir);
}

/**
 * As jogadas possíveis de uma mão: [{ s, lado, dirs, reto }]. Mesa vazia: qualquer pedra abre (lado 'D').
 * Uma pedra serve numa ponta quando tem uma metade com o valor (a classe) dela e a ponta tem espaço.
 */
export function lances(mao, cadeia, layout) {
  if (!cadeia.length) return mao.map((s) => ({ s, lado: 'D', dirs: ['E'], reto: 'E' }));
  const pontas = { E: pontaEsq(cadeia), D: pontaDir(cadeia) };
  const out = [];
  for (const s of mao) {
    for (const lado of ['E', 'D']) {
      if (!s.h.some((h) => h.cls === pontas[lado].cls)) continue;
      const dirs = direcoesLivres(layout, lado);
      if (dirs.length) out.push({ s, lado, dirs, reto: layout.fins[lado].d });
    }
  }
  return out;
}

/** A pedra `s` serve na ponta `lado`? (só o valor; o espaço é a seta que a criança escolheu) */
export function serveNaPonta(s, cadeia, lado) {
  if (!cadeia.length) return true;
  const ponta = lado === 'D' ? pontaDir(cadeia) : pontaEsq(cadeia);
  return s.h.some((h) => h.cls === ponta.cls);
}

/**
 * O índice da metade que encosta na ponta. Com `escolha` (o giro manual da criança), só vale a metade que ELA
 * virou para encostar: se não tiver o valor da ponta, devolve -1 (a criança é quem vira; o jogo não gira sozinho).
 * Sem `escolha` (o computador), o jogo usa a metade que tem o valor. Devolve -1 quando nenhuma serve.
 */
export function indiceDaMetadeQueServe(s, ponta, escolha) {
  if (escolha !== undefined) return s.h[escolha]?.cls === ponta.cls ? escolha : -1;
  return s.h.findIndex((h) => h.cls === ponta.cls);
}

/**
 * Põe a pedra na fila (devolve a nova fila e o novo `esq`; não altera os de entrada). A metade que encosta na
 * ponta é a de mesmo valor; sem `escolha`, o jogo orienta a pedra sozinho (pedido do humano, 03/12/2026).
 *
 * `escolha` (0 ou 1) é a metade que a CRIANÇA virou para encostar na ponta (o giro manual, 04/12/2026, nos três
 * níveis). Se ela não valer o mesmo, a jogada não vale: a criança precisa virar a pedra (14/12/2026: nada de virar
 * sozinho nem de mostrar o lado certo). Mesa vazia: a pedra abre a fila, deitada, com a metade escolhida à
 * esquerda (sem `escolha`, h[0] é esquerda).
 */
export function colocar(cadeia, esq, s, lado, dir, escolha) {
  if (!cadeia.length) {
    const L = escolha === 1 ? s.h[1] : s.h[0];
    const R = escolha === 1 ? s.h[0] : s.h[1];
    return { cadeia: [{ s, L, R }], esq: 0, item: null };
  }
  const ponta = lado === 'D' ? pontaDir(cadeia) : pontaEsq(cadeia);
  const i = indiceDaMetadeQueServe(s, ponta, escolha);
  if (i < 0) throw new Error('a pedra não serve nessa ponta');
  const igual = s.h[i];
  const outro = s.h[1 - i];
  if (lado === 'D') {
    const item = { s, L: igual, R: outro, dir };
    return { cadeia: [...cadeia, item], esq, item };
  }
  const item = { s, L: outro, R: igual, dir };
  return { cadeia: [item, ...cadeia], esq: esq + 1, item };
}

/** O computador segue reto quando dá; senão vira para um lado qualquer que caiba. */
export const direcaoDoComputador = (l, aleatorio = Math.random) => (l.dirs.includes(l.reto) ? l.reto : sortear(l.dirs, aleatorio));

// --------------------------------------------------------------- quem começa

/** A pedra que conta para começar: a carroça de maior valor; sem carroça, a pedra com a maior fração. */
export function pedraDeAbertura(mao) {
  const maior = (s) => Math.max(s.h[0].cls, s.h[1].cls);
  const carrocas = mao.filter(ehCarroca);
  if (carrocas.length) return { s: carrocas.reduce((a, b) => (b.h[0].cls > a.h[0].cls ? b : a)), carroca: true };
  return { s: mao.reduce((a, b) => (maior(b) > maior(a) ? b : a)), carroca: false };
}

/**
 * A pedra `s` abre a rodada certo para quem começa por comparação? Com carroça na mão, só a de maior valor
 * (é única: há uma carroça por valor). Sem carroça, qualquer pedra que tenha a maior fração da mão (duas pedras
 * podem ter a mesma maior fração, e a criança não tem como saber qual "vale" mais).
 */
export function abreCerto(mao, s) {
  const a = pedraDeAbertura(mao);
  if (a.carroca) return s === a.s;
  const maior = (x) => Math.max(x.h[0].cls, x.h[1].cls);
  return maior(s) === maior(a.s);
}

/** A metade que vale na comparação (a de maior valor; numa carroça as duas valem o mesmo e vale o NÚMERO). */
export function metadeQueConta(s) {
  const c = Math.max(s.h[0].cls, s.h[1].cls);
  const hs = s.h.filter((h) => h.cls === c);
  return hs.find((h) => h.rep === 'num') ?? hs[0];
}

/**
 * Quem começa a rodada. Fácil: a criança sempre (`sempreCrianca`). Senão: quem tem a carroça de maior valor; se só
 * um tem carroça, ele; se ninguém tem, a maior fração da mão; empatado (raro, só sem carroça), a criança.
 * Devolve { quem: 'c' | 'p', motivo: 'facil' | 'maiorCarroca' | 'soUmTem' | 'maiorFracao', pc, pp, mc, mp }.
 * ('c' = criança, 'p' = computador, como na Roleta.)
 */
export function quemComeca(maoC, maoP, { sempreCrianca = false } = {}) {
  if (sempreCrianca) return { quem: 'c', motivo: 'facil' };
  const pc = pedraDeAbertura(maoC);
  const pp = pedraDeAbertura(maoP);
  const vc = Math.max(pc.s.h[0].cls, pc.s.h[1].cls);
  const vp = Math.max(pp.s.h[0].cls, pp.s.h[1].cls);
  const base = { pc, pp, mc: metadeQueConta(pc.s), mp: metadeQueConta(pp.s) };
  if (pc.carroca !== pp.carroca) return { quem: pc.carroca ? 'c' : 'p', motivo: 'soUmTem', ...base };
  return { quem: vp > vc ? 'p' : 'c', motivo: pc.carroca ? 'maiorCarroca' : 'maiorFracao', empate: vc === vp, ...base };
}

// ------------------------------------------------------------------ as rodadas

/** Quem leva a rodada: quem bateu, ou (trancado) quem tem menos pedras; pedras iguais é empate ('e'). */
export function vencedorDaRodada(nC, nP) {
  if (nC < nP) return 'c';
  if (nP < nC) return 'p';
  return 'e';
}

/** O placar de rodadas: quantas cada um levou. */
export function placarDeRodadas(resultados) {
  return { c: resultados.filter((r) => r === 'c').length, p: resultados.filter((r) => r === 'p').length };
}

/**
 * O que vem depois de uma rodada: { proxima: true, extra } ou { fim: 'c' | 'p' | 'e' }. 3 rodadas; empatado depois
 * delas, até `maxExtras` rodadas extras; empatado nelas, a partida empata.
 */
export function depoisDaRodada(resultados, { rodadas = 3, maxExtras = 2 } = {}) {
  const n = resultados.length;
  const p = placarDeRodadas(resultados);
  if (n < rodadas) return { proxima: true, extra: false };
  if (p.c !== p.p) return { fim: p.c > p.p ? 'c' : 'p' };
  if (n < rodadas + maxExtras) return { proxima: true, extra: true };
  return { fim: 'e' };
}

/**
 * A nota da partida (RE-02), sobre a meta de 7 pedras por rodada combinada (as que a criança tem para pôr):
 * acertos = pedras que a criança encaixou (no teto da meta); vitória desconta os erros, derrota não.
 */
export function notaDaPartida({ vitoria, pedras, erros, meta }) {
  const feitas = Math.min(meta, pedras);
  return vitoria ? Math.max(0, feitas - erros) : feitas;
}
