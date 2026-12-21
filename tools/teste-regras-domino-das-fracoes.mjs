/**
 * teste-regras-domino-das-fracoes.mjs — as regras puras do Dominó das Frações (src/regras.js), sem navegador.
 *
 * Confere o conjunto de 28 pedras (um par de valores por pedra, uma metade desenhada e uma numérica, formas
 * equivalentes só no Médio e no Difícil), o encaixe por valor, a mesa (nenhuma pedra sobreposta, fora do mundo
 * ou encostada numa metade de outro valor, em muitas partidas jogadas ao acaso), quem começa a rodada, o fim da
 * partida com as extras e a nota da RE-02.
 *
 * Uso: node tools/teste-regras-domino-das-fracoes.mjs
 */
import {
  CONJUNTOS, formasDe, criarPedras, ehCarroca, valor, pecaNaDirecao, cruza, cabe, MUNDO, layoutMesa, lances,
  serveNaPonta, colocar, direcaoDoComputador, pedraDeAbertura, abreCerto, metadeQueConta, quemComeca, vencedorDaRodada,
  depoisDaRodada, notaDaPartida, pontaEsq, pontaDir,
} from '../Games/numerandus/domino-das-fracoes/src/regras.js';
import config from '../Games/numerandus/domino-das-fracoes/src/config.js';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

let passaram = 0;
let falharam = 0;
function teste(nome, fn) {
  try {
    fn();
    passaram++;
    console.log(`  ok   ${nome}`);
  } catch (err) {
    falharam++;
    console.log(`  FALHOU  ${nome}\n         ${err.message}`);
  }
}
const igual = (a, b, msg = '') => {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg} recebido ${ja}, esperado ${jb}`);
};
const ok = (c, msg) => { if (!c) throw new Error(msg); };

/** Um gerador pseudoaleatório com semente, para as varreduras serem reproduzíveis. */
function semente(s) {
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

console.log('\nO conjunto de pedras');
teste('cada nível tem 7 valores em ordem crescente', () => {
  for (const [nome, c] of Object.entries(CONJUNTOS)) {
    igual(c.classes.length, 7, `${nome}:`);
    for (let i = 1; i < 7; i++) ok(c.classes[i][0] / c.classes[i][1] > c.classes[i - 1][0] / c.classes[i - 1][1], `${nome}: fora de ordem em ${i}`);
  }
});
teste('formas equivalentes: 1/2 no Médio é 1/2, 2/4 e 3/6; no Fácil só 1/2; no Difícil até 4/8', () => {
  igual(formasDe([1, 2], CONJUNTOS.facil), [[1, 2]]);
  igual(formasDe([1, 2], CONJUNTOS.medio), [[1, 2], [2, 4], [3, 6]]);
  igual(formasDe([1, 2], CONJUNTOS.dificil), [[1, 2], [2, 4], [3, 6], [4, 8]]);
  igual(formasDe([3, 4], CONJUNTOS.dificil), [[3, 4], [6, 8]]);
});
teste('28 pedras: cada par de valores uma vez (7 carroças), uma metade desenhada e uma numérica', () => {
  const r = semente(7);
  for (const c of Object.values(CONJUNTOS)) {
    for (let k = 0; k < 50; k++) {
      const pedras = criarPedras(c, r);
      igual(pedras.length, 28);
      const pares = new Set(pedras.map((s) => [s.h[0].cls, s.h[1].cls].sort().join('-')));
      igual(pares.size, 28, 'pares distintos:');
      igual(pedras.filter(ehCarroca).length, 7, 'carroças:');
      for (const s of pedras) {
        igual(s.h.map((h) => h.rep).sort(), ['desenho', 'num'], `pedra ${s.id}:`);
        for (const h of s.h) {
          const [p, q] = c.classes[h.cls];
          ok(h.num * q === p * h.den, `metade ${h.num}/${h.den} não vale a classe ${p}/${q}`);
          ok(h.den <= c.maxDen, `denominador ${h.den} acima de ${c.maxDen}`);
        }
      }
      igual(new Set(pedras.map((s) => s.id)).size, 28, 'ids:');
    }
  }
});
teste('no Fácil nenhuma metade vem em forma equivalente (sempre a fração da classe)', () => {
  const pedras = criarPedras(CONJUNTOS.facil, semente(3));
  for (const s of pedras) for (const h of s.h) igual([h.num, h.den], CONJUNTOS.facil.classes[h.cls]);
});

console.log('\nA mesa');
teste('uma pedra que sai da ponta direita reta fica deitada, encostada nela', () => {
  const p = pecaNaDirecao(0.5, 0, 'E');
  igual(p.rect, { x: 1, y: -0.5, w: 2, h: 1 });
  igual(p.orient, 'h');
  igual(p.rIn, { x: 1, y: -0.5, w: 1, h: 1 });
  igual(p.fim, { cx: 2.5, cy: 0, d: 'E' });
});
teste('na curva para baixo, a pedra fica em pé, encostada embaixo da última metade', () => {
  const p = pecaNaDirecao(0.5, 0, 'S');
  igual(p.rect, { x: 0, y: 0.5, w: 1, h: 2 });
  igual(p.orient, 'v');
  ok(p.primeiraInterna, 'para baixo, a de cima encosta');
});
teste('cabe: fora do mundo ou em cima de outra pedra não cabe', () => {
  ok(!cabe({ x: MUNDO.LIM - 1, y: 0, w: 2, h: 1 }, []), 'passou da borda direita');
  ok(!cabe({ x: 0, y: 0, w: 2, h: 1 }, [{ x: 1, y: 0, w: 2, h: 1 }]), 'sobreposta');
  ok(cabe({ x: 0, y: 0, w: 2, h: 1 }, [{ x: 2, y: 0, w: 2, h: 1 }]), 'encostada cabe');
});
teste('mesa vazia: um espaço só, no centro; com a primeira pedra, 3 espaços em cada ponta', () => {
  const v = layoutMesa([], 0);
  igual(v.alvos.length, 1);
  const s = { id: 0, h: [{ cls: 0, num: 1, den: 6, rep: 'num' }, { cls: 1, num: 1, den: 4, rep: 'desenho' }] };
  const { cadeia, esq } = colocar([], 0, s, 'D');
  const L = layoutMesa(cadeia, esq);
  igual(L.alvos.filter((a) => a.lado === 'E').length, 3);
  igual(L.alvos.filter((a) => a.lado === 'D').length, 3);
});
teste('colocar: a metade de mesmo valor encosta na ponta, dos dois lados; e a pedra que não serve é recusada', () => {
  const a = { id: 0, h: [{ cls: 0, num: 1, den: 6, rep: 'num' }, { cls: 1, num: 1, den: 4, rep: 'desenho' }] };
  const b = { id: 1, h: [{ cls: 1, num: 1, den: 4, rep: 'num' }, { cls: 5, num: 3, den: 4, rep: 'desenho' }] };
  const c = { id: 2, h: [{ cls: 3, num: 1, den: 2, rep: 'num' }, { cls: 0, num: 1, den: 6, rep: 'desenho' }] };
  let m = colocar([], 0, a, 'D');
  m = colocar(m.cadeia, m.esq, b, 'D', 'E');
  igual(pontaDir(m.cadeia).cls, 5, 'a ponta direita virou 3/4:');
  m = colocar(m.cadeia, m.esq, c, 'E', 'W');
  igual(pontaEsq(m.cadeia).cls, 3, 'a ponta esquerda virou 1/2:');
  igual(m.esq, 1);
  ok(serveNaPonta(b, m.cadeia, 'D'), 'b tem 3/4');
  ok(!serveNaPonta(a, m.cadeia, 'D'), 'a não tem 3/4');
  let lancou = false;
  try { colocar(m.cadeia, m.esq, a, 'D', 'E'); } catch { lancou = true; }
  ok(lancou, 'colocar devia recusar a pedra que não serve');
});

teste('colocar com giro manual: só vale a metade escolhida; se ela não servir, recusa (a criança é quem vira) (lado D e lado E)', () => {
  const h = (cls, num, den, rep) => ({ cls, num, den, rep });
  const a = { id: 0, h: [h(0, 1, 6, 'num'), h(1, 1, 4, 'desenho')] };
  const b = { id: 1, h: [h(5, 3, 4, 'desenho'), h(1, 1, 4, 'num')] };
  const c = { id: 2, h: [h(0, 1, 6, 'num'), h(3, 1, 2, 'desenho')] };
  const d = { id: 3, h: [h(5, 3, 4, 'desenho'), h(6, 5, 6, 'num')] };
  // mesa vazia: a metade escolhida (1) fica à esquerda
  const vazia = colocar([], 0, a, 'D', undefined, 1);
  igual(vazia.cadeia[0].L, a.h[1]);
  igual(vazia.cadeia[0].R, a.h[0]);
  // abrindo com a metade 0, a ponta direita é 1/4
  let m = colocar([], 0, a, 'D', undefined, 0);
  // b tem 1/4 em h[1]; com a escolhida 0 (3/4) o jogo NÃO vira sozinho: recusa; com 1 aceita
  let virou = false;
  try { colocar(m.cadeia, m.esq, b, 'D', 'E', 0); } catch { virou = true; }
  ok(virou, 'metade errada devia ser recusada, sem virar sozinha');
  m = colocar(m.cadeia, m.esq, b, 'D', 'E', 1);
  igual(pontaDir(m.cadeia).cls, 5, 'a ponta virou 3/4:');
  igual(m.cadeia[m.cadeia.length - 1].L, b.h[1], 'a metade que serve encosta no lado D:');
  // no lado E, a ponta é 1/6; c tem 1/6 em h[0] e a criança escolheu h[0] (1/6, a que serve)
  m = colocar([], 0, a, 'D', undefined, 0);
  m = colocar(m.cadeia, m.esq, c, 'E', 'W', 0);
  igual(pontaEsq(m.cadeia).cls, 3, 'a ponta esquerda virou 1/2:');
  igual(m.cadeia[0].R, c.h[0], 'a metade que serve encosta no lado E:');
  // se nenhuma metade serve, a jogada é recusada
  let lancou = false;
  try { colocar(m.cadeia, m.esq, d, 'E', 'W', 0); } catch { lancou = true; }
  ok(lancou, 'colocar devia recusar a pedra sem o valor da ponta');
});

console.log('\nPartidas jogadas ao acaso (a mesa nunca quebra)');
teste('600 partidas: nenhuma pedra sobreposta, fora do mundo ou ao lado de uma metade de outro valor', () => {
  const r = semente(42);
  let pecas = 0;
  for (let n = 0; n < 600; n++) {
    const conjunto = Object.values(CONJUNTOS)[n % 3];
    const pedras = criarPedras(conjunto, r);
    const maos = [pedras.slice(0, 7), pedras.slice(7, 14)];
    let cadeia = [];
    let esq = 0;
    let passes = 0;
    let vez = 0;
    for (let k = 0; k < 60 && passes < 2 && maos[0].length && maos[1].length; k++) {
      const L = layoutMesa(cadeia, esq);
      const ls = lances(maos[vez], cadeia, L);
      if (!ls.length) { passes++; vez = 1 - vez; continue; }
      passes = 0;
      const l = ls[Math.floor(r() * ls.length)];
      const dir = r() < 0.5 ? direcaoDoComputador(l, r) : l.dirs[Math.floor(r() * l.dirs.length)];
      ok(L.alvos.some((a) => a.lado === l.lado && a.dir === dir), 'a direção escolhida não é um espaço livre');
      maos[vez] = maos[vez].filter((s) => s !== l.s);
      ({ cadeia, esq } = colocar(cadeia, esq, l.s, l.lado, cadeia.length ? dir : undefined));
      vez = 1 - vez;
    }
    for (let i = 0; i + 1 < cadeia.length; i++) ok(cadeia[i].R.cls === cadeia[i + 1].L.cls, 'metades vizinhas de valores diferentes');
    const L = layoutMesa(cadeia, esq);
    pecas += L.pecas.length;
    L.pecas.forEach((p, i) => {
      ok(cabe(p.rect, [], MUNDO), 'pedra fora do mundo');
      for (let j = i + 1; j < L.pecas.length; j++) ok(!cruza(p.rect, L.pecas[j].rect), 'pedras sobrepostas');
    });
    L.alvos.forEach((a, i) => {
      for (let j = i + 1; j < L.alvos.length; j++) ok(!cruza(a.rect, L.alvos[j].rect), 'espaços sobrepostos');
      for (const p of L.pecas) ok(!cruza(a.rect, p.rect), 'espaço em cima de pedra');
    });
    // a metade que encosta: a de dentro de cada pedra encosta na de fora da anterior, lado a lado
    const porIt = new Map(L.pecas.map((p) => [p.it, p]));
    const encosta = (a, b) => {
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      return (Math.abs(ox) < 0.01 && oy > 0.01) || (Math.abs(oy) < 0.01 && ox > 0.01);
    };
    for (let i = esq + 1; i < cadeia.length; i++) {
      const ant = porIt.get(cadeia[i - 1]);
      const atual = porIt.get(cadeia[i]);
      const fora = i - 1 === esq ? { x: ant.rect.x + 1, y: ant.rect.y, w: 1, h: 1 } : ant.rOut;
      ok(encosta(fora, atual.rIn), 'a metade de dentro não encosta na ponta (direita)');
    }
  }
  ok(pecas > 3000, `poucas pedras na mesa: ${pecas}`);
});

console.log('\nQuem começa');
const P = (cls0, cls1, rep0 = 'num') => ({ id: Math.random(), h: [{ cls: cls0, num: 1, den: 1, rep: rep0 }, { cls: cls1, num: 1, den: 1, rep: rep0 === 'num' ? 'desenho' : 'num' }] });
teste('a carroça de maior valor começa', () => {
  const r = quemComeca([P(2, 2), P(0, 5)], [P(4, 4), P(1, 6)]);
  igual([r.quem, r.motivo], ['p', 'maiorCarroca']);
  const r2 = quemComeca([P(6, 6), P(0, 5)], [P(4, 4), P(5, 5)]);
  igual([r2.quem, r2.motivo], ['c', 'maiorCarroca']);
});
teste('só um tem carroça: ele começa, mesmo com uma fração menor', () => {
  const r = quemComeca([P(0, 0), P(1, 2)], [P(5, 6), P(4, 3)]);
  igual([r.quem, r.motivo], ['c', 'soUmTem']);
});
teste('ninguém tem carroça: a maior fração da mão; empatado, a criança', () => {
  igual(quemComeca([P(0, 3)], [P(1, 6)]).quem, 'p');
  igual(quemComeca([P(0, 6)], [P(1, 6)]).quem, 'c');
});
teste('no Fácil a criança começa sempre', () => {
  igual(quemComeca([P(0, 0)], [P(6, 6)], { sempreCrianca: true }).quem, 'c');
});
teste('a metade que conta numa carroça é o número', () => {
  const s = P(3, 3, 'desenho');
  igual(metadeQueConta(s).rep, 'num');
  igual(pedraDeAbertura([P(0, 1), s, P(2, 2)]).s, s);
});

console.log('\nA abertura obrigatória (Médio e Difícil)');
teste('com carroça na mão, só a maior carroça abre', () => {
  const mao = [P(0, 1), P(2, 2), P(5, 5), P(3, 4), P(1, 1)];
  igual(mao.filter((s) => abreCerto(mao, s)).map((s) => s.id), [mao[2].id]);
});
teste('sem carroça, abre qualquer pedra que tenha a maior fração da mão', () => {
  const mao = [P(0, 1), P(6, 2), P(6, 3), P(4, 5)];
  igual(mao.filter((s) => abreCerto(mao, s)).map((s) => s.id), [mao[1].id, mao[2].id]);
});
teste('a pedra que decide quem começa sempre pode abrir (em muitas mãos sorteadas)', () => {
  const a = semente(7);
  for (let k = 0; k < 500; k++) {
    const mao = criarPedras(CONJUNTOS.dificil, a).slice(0, 7);
    ok(abreCerto(mao, pedraDeAbertura(mao).s), 'a pedra de abertura não abre');
    ok(mao.filter((s) => abreCerto(mao, s)).length >= 1, 'nenhuma pedra abre');
  }
});
teste('se o computador tem a maior carroça, é ele quem começa, com ela', () => {
  const c = [P(0, 0), P(1, 2)];
  const comp = [P(4, 4), P(2, 3)];
  const q = quemComeca(c, comp);
  igual(q.quem, 'p');
  igual(q.pp.s, comp[0]);
});

console.log('\nAs rodadas e a nota');
teste('vence a rodada quem tem menos pedras (quem bateu tem zero); iguais, empate', () => {
  igual(vencedorDaRodada(0, 3), 'c');
  igual(vencedorDaRodada(4, 2), 'p');
  igual(vencedorDaRodada(2, 2), 'e');
});
teste('3 rodadas; empatado, até 2 extras; empatado nelas, empate', () => {
  igual(depoisDaRodada(['c']), { proxima: true, extra: false });
  igual(depoisDaRodada(['c', 'p', 'c']), { fim: 'c' });
  igual(depoisDaRodada(['c', 'p', 'e']), { proxima: true, extra: true });
  igual(depoisDaRodada(['c', 'p', 'e', 'p']), { fim: 'p' });
  igual(depoisDaRodada(['c', 'p', 'e', 'e']), { proxima: true, extra: true });
  igual(depoisDaRodada(['c', 'p', 'e', 'e', 'e']), { fim: 'e' });
  igual(depoisDaRodada(['e', 'e', 'e', 'e', 'c']), { fim: 'c' });
});
teste('nota (RE-02): vitória desconta os erros, derrota não; teto na meta', () => {
  igual(notaDaPartida({ vitoria: true, pedras: 15, erros: 3, meta: 21 }), 12);
  igual(notaDaPartida({ vitoria: false, pedras: 15, erros: 3, meta: 21 }), 15);
  igual(notaDaPartida({ vitoria: true, pedras: 30, erros: 0, meta: 21 }), 21);
  igual(notaDaPartida({ vitoria: true, pedras: 2, erros: 5, meta: 21 }), 0);
});
teste('valor: 2/4 e 1/2 valem o mesmo', () => {
  ok(valor({ num: 2, den: 4 }) === valor({ num: 1, den: 2 }), '2/4 ≠ 1/2');
});

console.log('\nA narração do tutorial');
const JOGO = fileURLToPath(new URL('../Games/numerandus/domino-das-fracoes/', import.meta.url));
/** As falas do tutorial que ainda não foram gravadas. Ao gravar uma, declare-a em config.assets e tire-a daqui. */
const FALAS_NAO_GRAVADAS = [];
teste('todo áudio declarado em config.assets existe no disco', () => {
  for (const a of config.assets) ok(existsSync(JOGO + a.src.replace('./', '')), `${a.id}: ${a.src} não existe`);
});
teste('cada passo do tutorial tem a fala declarada, exceto as que ainda não foram gravadas (e só elas)', () => {
  const declarados = new Set(config.assets.map((a) => a.id));
  config.tutorial.forEach((p, i) => {
    const naoGravada = FALAS_NAO_GRAVADAS.includes(p.fala);
    ok(declarados.has(p.fala) !== naoGravada, `passo ${i + 1} (${p.fala}): ${naoGravada ? 'está na lista de não gravadas mas foi declarada' : 'não foi declarada nem está na lista de não gravadas'}`);
  });
  igual(config.tutorial.map((p) => p.fala), ['tutorialTela1', 'tutorialTela2', 'tutorialTela3', 'tutorialTela4', 'tutorialTela5'], 'ids das falas, na ordem dos passos:');
});
teste('cada fala do tutorial aponta para o arquivo da própria ficha de transcrição (mesmo caminho e mesmo SHA-256)', () => {
  const usados = new Set();
  for (const p of config.tutorial) {
    const a = config.assets.find((x) => x.id === p.fala);
    if (!a) continue;
    ok(!usados.has(a.src), `${a.src} usado por mais de um passo`);
    usados.add(a.src);
    const ficha = readFileSync(`${JOGO}assets/audio-transcricao/${p.fala}/transcricao.md`, 'utf8');
    const arquivo = ficha.match(/\| Arquivo \| `([^`]+)`/)?.[1];
    const hash = ficha.match(/\| SHA-256 \(16 primeiros\) \| `([0-9a-f]+)`/)?.[1];
    ok(arquivo && a.src.endsWith(arquivo.replace('assets/', '')), `${p.fala}: a ficha diz "${arquivo}", o config diz "${a.src}"`);
    const real = createHash('sha256').update(readFileSync(JOGO + a.src.replace('./', ''))).digest('hex').slice(0, 16);
    igual(real, hash, `${p.fala}: SHA-256 do arquivo x o da ficha:`);
  }
});
teste('a ficha de cada fala traz o texto que o tutorial pede (título + texto do passo)', () => {
  for (const p of config.tutorial) {
    const ficha = readFileSync(`${JOGO}assets/audio-transcricao/${p.fala}/transcricao.md`, 'utf8');
    const esperado = ficha.match(/> «([^»]+)»/)?.[1];
    igual(esperado, `${p.titulo}. ${p.texto}`, `${p.fala}: o texto esperado da ficha x o do config:`);
  }
});

console.log('\n--------------------------------------------------------');
console.log(`${passaram} passaram, ${falharam} falharam`);
process.exit(falharam ? 1 : 0);
