/**
 * regras.js — as regras da Roleta da Multiplicação, sem desenho e sem motor.
 *
 * Funções puras, para a cena e os testes usarem a MESMA conta e para poderem ser conferidas em Node
 * sem navegador. Especificação em `docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md`. Toda função que sorteia
 * recebe `aleatorio` (padrão `Math.random`), injetável para teste.
 *
 * O material do vídeo: uma roleta com DOIS anéis de frações que giram (o de dentro, menor, com "×";
 * o do meio, maior) e um anel azul fixo com 12 furos. Cada furo fica na frente de uma conta
 * "fração do meio × fração de dentro"; o resultado é a ficha que entra no furo, SEM simplificar
 * ("9 vezes 7, 63; 3 vezes 6, 18: 63 sobre 18"). A regra narrada: numerador com numerador,
 * denominador com denominador.
 */

/** Os furos (e as fatias de cada anel): 12, como na roleta do vídeo. */
export const CASAS = 12;

/** Ângulo de uma fatia, em graus. */
export const FATIA_GRAUS = 360 / CASAS;

/** Resto sempre positivo (o giro anda nos dois sentidos). */
export const mod = (n, m = CASAS) => ((n % m) + m) % m;

/** Uma fração com numerador e denominador de 1 a `max`, diferentes entre si (sem fração igual a 1). */
export function sortearFracao(max, aleatorio = Math.random) {
  let n;
  let d;
  do {
    n = 1 + Math.floor(aleatorio() * max);
    d = 1 + Math.floor(aleatorio() * max);
  } while (n === d);
  return { n, d };
}

/** As frações impressas nos dois anéis: `meio` (o anel maior) e `dentro` (o menor, o do "×"). */
export function sortearRoleta(max, aleatorio = Math.random) {
  return {
    meio: Array.from({ length: CASAS }, () => sortearFracao(max, aleatorio)),
    dentro: Array.from({ length: CASAS }, () => sortearFracao(max, aleatorio)),
  };
}

/**
 * A conta que fica na frente do furo `i`, com o anel do meio girado `kMeio` fatias e o de dentro
 * `kDentro` fatias (no sentido horário). Uma fração impressa na fatia `j` de um anel girado `k` fica
 * na frente do furo `j + k`; então o furo `i` vê a fatia `i − k`.
 *
 * @returns {{a:{n,d}, b:{n,d}, n:number, d:number}} `a` (meio) × `b` (dentro) = `n/d`, sem simplificar.
 */
export function contaDoFuro(roleta, kMeio, kDentro, i) {
  const a = roleta.meio[mod(i - kMeio)];
  const b = roleta.dentro[mod(i - kDentro)];
  return { a, b, n: a.n * b.n, d: a.d * b.d };
}

/** Duas frações valem o mesmo? (63/18 e 21/6 sim; 63/18 e 54/21 não.) */
export const mesmoValor = (f, g) => f.n * g.d === g.n * f.d;

/** As duas frações são a mesma ficha (mesmo numerador e mesmo denominador)? */
export const mesmaFicha = (f, g) => f.n === g.n && f.d === g.d;

/**
 * As fichas falsas de uma conta. Cada uma é um erro real de quem está aprendendo:
 *   'cruzada'    multiplicou em cruz: (a.n × b.d) / (a.d × b.n)
 *   'soma'       somou em vez de multiplicar: (a.n + b.n) / (a.d + b.d)
 *   'invertida'  o resultado de ponta-cabeça: d / n
 *   'quase'      um número a mais ou a menos no numerador OU no denominador (1 a 3)
 * Na ordem de `tipos`, sem repetir ficha e SÓ com valor diferente do da certa (uma ficha equivalente
 * seria uma resposta certa disfarçada). Completa com 'quase' até `quantas`.
 *
 * @returns {{n:number, d:number, tipo:string}[]}
 */
export function fichasFalsas(c, tipos, quantas, aleatorio = Math.random) {
  const { a, b } = c;
  const candidatas = {
    cruzada: { n: a.n * b.d, d: a.d * b.n },
    soma: { n: a.n + b.n, d: a.d + b.d },
    invertida: { n: c.d, d: c.n },
  };
  const out = [];
  const serve = (f) => f.n >= 1 && f.d >= 1 && !mesmoValor(f, c) && !out.some((o) => mesmaFicha(o, f));
  for (const t of tipos) {
    if (out.length >= quantas) break;
    const f = candidatas[t];
    if (f && serve(f)) out.push({ ...f, tipo: t });
  }
  let tentativas = 0;
  while (out.length < quantas && tentativas < 200) {
    tentativas += 1;
    const delta = (aleatorio() < 0.5 ? -1 : 1) * (1 + Math.floor(aleatorio() * 3));
    const f = aleatorio() < 0.5 ? { n: c.n + delta, d: c.d } : { n: c.n, d: c.d + delta };
    if (serve(f)) out.push({ ...f, tipo: 'quase' });
  }
  return out;
}

/** Embaralha uma cópia (Fisher–Yates). */
export function embaralhar(lista, aleatorio = Math.random) {
  const v = [...lista];
  for (let i = v.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [v[i], v[j]] = [v[j], v[i]];
  }
  return v;
}

/**
 * As fichas da bandeja para uma conta: a certa e `opcoes − 1` falsas, embaralhadas.
 * @returns {{n:number, d:number, certa:boolean, tipo:string}[]}
 */
export function fichasDaBandeja(c, { opcoes, falsas }, aleatorio = Math.random) {
  const erradas = fichasFalsas(c, falsas, opcoes - 1, aleatorio).map((f) => ({ ...f, certa: false }));
  return embaralhar([{ n: c.n, d: c.d, certa: true, tipo: 'certa' }, ...erradas], aleatorio);
}

/**
 * A ficha que o computador põe: a certa ou, com chance `chance` (1 em 4), uma falsa sorteada entre os
 * erros do nível. É o erro que a criança confere.
 * @returns {{n:number, d:number, certa:boolean, tipo:string}}
 */
export function fichaDoComputador(c, tipos, chance = 0.25, aleatorio = Math.random) {
  if (aleatorio() >= chance) return { n: c.n, d: c.d, certa: true, tipo: 'certa' };
  const falsas = fichasFalsas(c, tipos, Math.max(1, tipos.length), aleatorio);
  const f = falsas[Math.floor(aleatorio() * falsas.length)];
  return { ...f, certa: false };
}

/** Um giro: quantas fatias o anel anda (1 a 11, nunca volta ao mesmo lugar). */
export function sortearGiro(aleatorio = Math.random) {
  return 1 + Math.floor(aleatorio() * (CASAS - 1));
}

/** Os furos ainda vazios (índices). `fichas[i]` é null ou `{dono, n, d}`. */
export const furosLivres = (fichas) => fichas.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0);

/** Quantas fichas são de `dono` ('c' a criança, 'p' o computador). */
export const contarFichas = (fichas, dono) => fichas.filter((f) => f && f.dono === dono).length;

/**
 * Como está a partida depois de uma rodada COMPLETA (os 12 furos cobertos):
 *   'crianca' | 'computador'  vence quem juntou mais fichas, passadas as rodadas combinadas (e as extras);
 *   'extra'                   empatou e ainda cabe rodada extra;
 *   'continua'                ainda faltam rodadas combinadas.
 * Empatado no teto de extras, a criança leva (a mesma regra do Cubra Nove e do Subtraindo o Dominó).
 */
export function situacaoDaPartida({ c, p, rodada, rodadas, extras, maxExtras }) {
  if (rodada < rodadas + extras) return 'continua';
  if (c !== p) return c > p ? 'crianca' : 'computador';
  return extras < maxExtras ? 'extra' : 'crianca';
}

/**
 * A nota da partida (RE-02), sobre a meta (as fichas que cabem à criança se todos acertam: metade dos
 * furos de cada rodada). Na vitória, as fichas (até a meta) menos os erros, nunca abaixo de 0; na
 * derrota, as fichas (até a meta), sem desconto.
 */
export function notaDaPartida({ vitoria, fichas, erros, meta }) {
  const feitas = Math.min(meta, fichas);
  return vitoria ? Math.max(0, feitas - erros) : feitas;
}

/** O furo sob o ângulo `graus` (0 = direita, sentido horário, como no canvas); o furo 0 fica no topo. */
export function furoNoAngulo(graus) {
  return mod(Math.round((graus + 90) / FATIA_GRAUS));
}

/** O ângulo (graus, canvas) do centro do furo `i`: o furo 0 no topo, seguindo no sentido horário. */
export const anguloDoFuro = (i) => -90 + i * FATIA_GRAUS;
