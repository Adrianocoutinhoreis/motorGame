/**
 * teste-regras-roleta-da-multiplicacao.mjs — as regras puras da Roleta da Multiplicação (src/regras.js),
 * sem navegador.
 *
 * Confere as contas narradas no vídeo (docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md), o alinhamento dos dois
 * anéis girados, as fichas falsas (cada uma um erro real, nunca equivalente à certa), a ficha do
 * computador, o furo sob um ângulo, o fim da partida com as extras e a nota da RE-02. Por fim, varre
 * muitas roletas sorteadas para provar que a bandeja sempre sai completa e com uma só ficha certa.
 *
 * Uso: node tools/teste-regras-roleta-da-multiplicacao.mjs
 */
import {
  CASAS, mod, sortearFracao, sortearRoleta, contaDoFuro, mesmoValor, fichasFalsas, fichasDaBandeja,
  fichaDoComputador, sortearGiro, furosLivres, contarFichas, situacaoDaPartida, notaDaPartida,
  furoNoAngulo, anguloDoFuro,
} from '../Games/numerandus/roleta-da-multiplicacao/src/regras.js';
import { anguloDoTexto } from '../Games/numerandus/roleta-da-multiplicacao/src/desenho.js';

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

/** Um sorteio previsível (LCG), para as varreduras serem repetíveis. */
function semente(s) {
  let x = s >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}
/** Uma sequência fixa de "aleatórios". */
const fila = (...v) => { let i = 0; return () => v[i++ % v.length]; };
const F = (n, d) => ({ n, d });
const conta = (a, b) => ({ a, b, n: a.n * b.n, d: a.d * b.d });

console.log('\nAs contas do vídeo (numerador com numerador, denominador com denominador, sem simplificar)');
teste('00:11 — 9/3 × 7/6 = 63/18', () => {
  const c = conta(F(9, 3), F(7, 6));
  igual([c.n, c.d], [63, 18]);
});
teste('00:16 — 8/5 × 6/2 = 48/10 (não vira 24/5)', () => {
  const c = conta(F(8, 5), F(6, 2));
  igual([c.n, c.d], [48, 10]);
});
teste('00:21 — 7/6 × 5/4 = 35/24', () => {
  const c = conta(F(7, 6), F(5, 4));
  igual([c.n, c.d], [35, 24]);
});

console.log('\nOs dois anéis girados');
const roletaFixa = {
  meio: Array.from({ length: CASAS }, (_, j) => F(j + 1, 20 + j)),
  dentro: Array.from({ length: CASAS }, (_, j) => F(40 + j, 60 + j)),
};
teste('sem giro, o furo i vê a fatia i dos dois anéis', () => {
  for (let i = 0; i < CASAS; i++) {
    const c = contaDoFuro(roletaFixa, 0, 0, i);
    igual([c.a, c.b], [roletaFixa.meio[i], roletaFixa.dentro[i]], `furo ${i}:`);
  }
});
teste('o anel de dentro girado 3 fatias no horário: o furo 5 vê a fatia 2 de dentro', () => {
  const c = contaDoFuro(roletaFixa, 0, 3, 5);
  igual(c.b, roletaFixa.dentro[2]);
  igual(c.a, roletaFixa.meio[5]);
});
teste('o anel do meio girado 4 fatias no anti-horário (k = −4 ≡ 8): o furo 0 vê a fatia 4 do meio', () => {
  igual(contaDoFuro(roletaFixa, mod(-4), 0, 0).a, roletaFixa.meio[4]);
});
teste('o giro desenhado bate com a conta: a fatia j girada k fica no ângulo do furo j + k', () => {
  for (let k = 0; k < CASAS; k++) {
    for (let j = 0; j < CASAS; j++) {
      const furo = furoNoAngulo(anguloDoFuro(j) + k * 30);
      igual(contaDoFuro(roletaFixa, 0, k, furo).b, roletaFixa.dentro[j], `k=${k} j=${j}:`);
    }
  }
});
teste('furoNoAngulo: topo é o furo 0, direita o 3, embaixo o 6, esquerda o 9; meia fatia arredonda', () => {
  igual([furoNoAngulo(-90), furoNoAngulo(0), furoNoAngulo(90), furoNoAngulo(180)], [0, 3, 6, 9]);
  igual([furoNoAngulo(-90 + 14), furoNoAngulo(-90 + 16), furoNoAngulo(270)], [0, 1, 0]);
});
teste('sortearGiro: de 1 a 11, nunca 0 (a roda não para no mesmo lugar)', () => {
  const r = semente(7);
  for (let i = 0; i < 2000; i++) {
    const g = sortearGiro(r);
    ok(g >= 1 && g <= 11, `giro ${g}`);
  }
});

console.log('\nAs frações da roleta');
teste('sortearFracao: de 1 a max, numerador diferente do denominador', () => {
  const r = semente(3);
  for (const max of [5, 9]) {
    for (let i = 0; i < 3000; i++) {
      const f = sortearFracao(max, r);
      ok(f.n >= 1 && f.n <= max && f.d >= 1 && f.d <= max && f.n !== f.d, `${f.n}/${f.d} com max ${max}`);
    }
  }
});
teste('sortearRoleta: 12 frações em cada anel', () => {
  const ro = sortearRoleta(9, semente(11));
  igual([ro.meio.length, ro.dentro.length], [12, 12]);
});

console.log('\nAs fichas falsas (cada uma um erro real)');
const video = conta(F(9, 3), F(7, 6));
teste('9/3 × 7/6: cruzada 54/21, soma 16/9, invertida 18/63', () => {
  const fs = fichasFalsas(video, ['cruzada', 'soma', 'invertida'], 3, fila(0.1));
  igual(fs.map((f) => `${f.n}/${f.d} ${f.tipo}`), ['54/21 cruzada', '16/9 soma', '18/63 invertida']);
});
teste('a cruzada equivalente à certa fica de fora (só acontece com fração igual a 1, que a roleta não sorteia)', () => {
  // (a·d)/(b·c) vale o mesmo que (a·c)/(b·d) só quando c = d: o teste força 5/5 para provar o filtro.
  const c = conta(F(2, 3), F(5, 5));
  const fs = fichasFalsas(c, ['cruzada'], 1, fila(0.9, 0.9));
  ok(!fs.some((f) => f.tipo === 'cruzada'), 'a cruzada de c = d é a própria certa e não pode entrar');
  ok(fs.every((f) => !mesmoValor(f, c)), 'nenhuma falsa pode valer o mesmo que a certa');
});
teste('1/2 × 1/2 = 1/4: a soma 2/4 vale outra coisa e entra como falsa', () => {
  const c = conta(F(1, 2), F(1, 2));
  const fs = fichasFalsas(c, ['soma'], 1, fila(0.3));
  igual(fs.map((f) => `${f.n}/${f.d}`), ['2/4']);
});
teste('completa com "quase certas" quando os tipos não bastam (o Difícil pede 5)', () => {
  const fs = fichasFalsas(video, ['cruzada', 'soma', 'invertida'], 5, semente(5));
  igual(fs.length, 5);
  igual(fs.filter((f) => f.tipo === 'quase').length, 2);
  for (const f of fs.filter((x) => x.tipo === 'quase')) {
    ok((f.n === 63) !== (f.d === 18), `${f.n}/${f.d} muda só um número`);
    ok(Math.abs(f.n - 63) <= 3 && Math.abs(f.d - 18) <= 3, `${f.n}/${f.d} fica perto`);
  }
});

console.log('\nA bandeja e o computador');
teste('a bandeja do Médio: 4 fichas, uma só certa, nenhuma repetida', () => {
  const b = fichasDaBandeja(video, { opcoes: 4, falsas: ['cruzada', 'soma', 'invertida'] }, semente(9));
  igual(b.length, 4);
  igual(b.filter((f) => f.certa).length, 1);
  igual(new Set(b.map((f) => `${f.n}/${f.d}`)).size, 4);
});
teste('o computador acerta quando o sorteio passa da chance (0,25)', () => {
  const f = fichaDoComputador(video, ['cruzada', 'soma', 'invertida'], 0.25, fila(0.5));
  igual([f.n, f.d, f.certa], [63, 18, true]);
});
teste('o computador erra quando o sorteio fica abaixo da chance: uma ficha falsa do nível', () => {
  const f = fichaDoComputador(video, ['cruzada', 'soma', 'invertida'], 0.25, fila(0.1, 0.0, 0.0));
  ok(!f.certa && !mesmoValor(f, video), `${f.n}/${f.d} deveria ser falsa`);
  ok(['cruzada', 'soma', 'invertida'].includes(f.tipo), f.tipo);
});
teste('o computador erra perto de 1 vez em 4 (100 000 vezes)', () => {
  const r = semente(21);
  let erros = 0;
  const N = 100000;
  for (let i = 0; i < N; i++) if (!fichaDoComputador(video, ['cruzada', 'soma', 'invertida'], 0.25, r).certa) erros++;
  ok(Math.abs(erros / N - 0.25) < 0.01, `taxa ${(erros / N).toFixed(3)}`);
});

console.log('\nVarredura: 3 000 roletas sorteadas por nível, todas as 144 contas de cada');
for (const [nome, nivel] of [
  ['Fácil', { max: 5, opcoes: 3, falsas: ['soma', 'cruzada'] }],
  ['Médio', { max: 9, opcoes: 4, falsas: ['cruzada', 'soma', 'invertida'] }],
  ['Difícil', { max: 9, opcoes: 6, falsas: ['cruzada', 'soma', 'invertida'] }],
]) {
  teste(`${nome}: a bandeja sempre sai com ${nivel.opcoes} fichas, uma certa, sem equivalente nem repetida`, () => {
    const r = semente(nome.length * 101);
    for (let rodada = 0; rodada < 3000; rodada++) {
      const ro = sortearRoleta(nivel.max, r);
      const k1 = Math.floor(r() * 12);
      const k2 = Math.floor(r() * 12);
      for (let i = 0; i < CASAS; i++) {
        const c = contaDoFuro(ro, k1, k2, i);
        const b = fichasDaBandeja(c, nivel, r);
        if (b.length !== nivel.opcoes) throw new Error(`${c.a.n}/${c.a.d} × ${c.b.n}/${c.b.d}: ${b.length} fichas`);
        if (b.filter((f) => mesmoValor(f, c)).length !== 1) throw new Error(`${c.a.n}/${c.a.d} × ${c.b.n}/${c.b.d}: equivalente na bandeja`);
        if (new Set(b.map((f) => `${f.n}/${f.d}`)).size !== b.length) throw new Error('ficha repetida');
        if (b.some((f) => f.n < 1 || f.d < 1)) throw new Error('ficha com zero');
      }
    }
  });
}

console.log('\nOs furos, o placar e o fim');
teste('furosLivres e contarFichas', () => {
  const fichas = Array(12).fill(null);
  fichas[0] = { dono: 'c' };
  fichas[3] = { dono: 'p' };
  fichas[4] = { dono: 'c' };
  igual(furosLivres(fichas).length, 9);
  igual([contarFichas(fichas, 'c'), contarFichas(fichas, 'p')], [2, 1]);
});
teste('depois da 1ª de 2 rodadas: continua', () => {
  igual(situacaoDaPartida({ c: 6, p: 4, rodada: 1, rodadas: 2, extras: 0, maxExtras: 1 }), 'continua');
});
teste('depois da 2ª: vence quem tem mais', () => {
  igual(situacaoDaPartida({ c: 13, p: 10, rodada: 2, rodadas: 2, extras: 0, maxExtras: 1 }), 'crianca');
  igual(situacaoDaPartida({ c: 9, p: 12, rodada: 2, rodadas: 2, extras: 0, maxExtras: 1 }), 'computador');
});
teste('empate depois da 2ª: rodada extra; empate de novo no teto: a criança leva', () => {
  igual(situacaoDaPartida({ c: 12, p: 12, rodada: 2, rodadas: 2, extras: 0, maxExtras: 1 }), 'extra');
  igual(situacaoDaPartida({ c: 18, p: 18, rodada: 3, rodadas: 2, extras: 1, maxExtras: 1 }), 'crianca');
});
teste('a nota (RE-02): vitória desconta os erros; derrota não; nada passa da meta', () => {
  igual(notaDaPartida({ vitoria: true, fichas: 12, erros: 3, meta: 12 }), 9);
  igual(notaDaPartida({ vitoria: true, fichas: 15, erros: 2, meta: 12 }), 10);
  igual(notaDaPartida({ vitoria: true, fichas: 7, erros: 9, meta: 12 }), 0);
  igual(notaDaPartida({ vitoria: false, fichas: 8, erros: 5, meta: 12 }), 8);
  igual(notaDaPartida({ vitoria: false, fichas: 14, erros: 0, meta: 12 }), 12);
});

console.log('\nOs números nunca ficam de cabeça para baixo (anguloDoTexto)');
const RAD = Math.PI / 180;
teste('em qualquer ângulo o "alto" do texto nunca aponta para baixo (varredura de 0,25° em 3 voltas)', () => {
  for (let g = -540; g <= 540; g += 0.25) {
    const th = anguloDoTexto(g);
    // O "alto" do texto, girado em th, é (sen th, -cos th): para baixo seria -cos th > 0 (com folga de arredondamento).
    ok(Math.cos(th * RAD) >= -1e-9, `g=${g}: texto a ${th.toFixed(2)}°, cabeça para baixo`);
  }
});
teste('sem animação: o texto acompanha a fatia (1° de giro = 1°) e só vira 180° de uma vez, onde está de lado', () => {
  let ant = anguloDoTexto(-540);
  let viradas = 0;
  for (let g = -539.5; g <= 540; g += 0.5) {
    const th = anguloDoTexto(g);
    const d = th - ant;
    if (Math.abs(d - 0.5) < 1e-9) { ant = th; continue; } // acompanhou a roleta
    // Qualquer outra variação é a virada: exatamente 180° (para trás), e com o texto de lado (±90°).
    ok(Math.abs(d + 179.5) < 1e-9, `g=${g}: variou ${d.toFixed(2)}°, nem acompanhou nem virou 180°`);
    ok(Math.abs(Math.abs(ant) - 90) < 0.5 + 1e-9, `g=${g}: virou com o texto a ${ant.toFixed(2)}°, e não de lado`);
    viradas++;
    ant = th;
  }
  igual(viradas, 6, 'viradas em 3 voltas (uma a cada meia volta):');
});
teste('em repouso (fatias a cada 30°) o texto é radial, e a metade esquerda é a virada 180°', () => {
  // As 12 fatias a partir do topo (g = -90°). Direita e topo ficam no ângulo radial; esquerda, virada.
  const esperado = { '-90': -90, '-60': -60, '-30': -30, 0: 0, 30: 30, 60: 60, 90: -90, 120: -60, 150: -30, 180: 0, 210: 30, 240: 60 };
  for (const [g, th] of Object.entries(esperado)) {
    ok(Math.abs(anguloDoTexto(Number(g)) - th) < 1e-9, `g=${g}: ${anguloDoTexto(Number(g))}° em vez de ${th}°`);
  }
});
teste('as roletas giradas (qualquer deslocamento, inclusive negativo e de várias voltas) dão a mesma orientação em repouso', () => {
  // Uma fatia j de uma roda girada k fatias está em g = -90 + 30·(j + k); o resultado só depende de j + k mod 12.
  for (let k = -30; k <= 30; k++) {
    for (let j = 0; j < 12; j++) {
      const a = anguloDoTexto(-90 + 30 * (j + k));
      const b = anguloDoTexto(-90 + 30 * (((j + k) % 12 + 12) % 12));
      ok(Math.abs(a - b) < 1e-9, `j=${j} k=${k}: ${a}° ≠ ${b}°`);
    }
  }
});

console.log('\n--------------------------------------------------------');
console.log(`${passaram} passaram, ${falharam} falharam`);
process.exit(falharam ? 1 : 0);
