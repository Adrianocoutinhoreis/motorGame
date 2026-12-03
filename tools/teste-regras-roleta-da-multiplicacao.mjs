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
import { anguloDoTexto, rotacaoDoTexto, furoSob, centroDoFuro } from '../Games/numerandus/roleta-da-multiplicacao/src/desenho.js';
import config, { vistaDoPassoSetas } from '../Games/numerandus/roleta-da-multiplicacao/src/config.js';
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

console.log('\nAs setas que giram a roleta inteira (a vista, de 30° em 30°)');
const VISTAS = Array.from({ length: 25 }, (_, i) => -360 + 30 * i);
teste('o toque no centro de cada furo acha o furo certo, em qualquer vista (e sem vista, como antes)', () => {
  for (const vista of VISTAS) {
    for (let i = 0; i < CASAS; i++) {
      const c = centroDoFuro(i, 316, vista);
      igual(furoSob(c.x, c.y, 316, 0, vista), i, `vista ${vista}°, furo ${i}:`);
    }
  }
  for (let i = 0; i < CASAS; i++) {
    const c = centroDoFuro(i, 316);
    igual(furoSob(c.x, c.y, 316), i, `sem vista, furo ${i}:`);
  }
});
teste('girar a vista uma fatia leva o furo 0 para onde estava o furo 1 (a roleta gira, o furo vai junto)', () => {
  const a = centroDoFuro(0, 316, 30);
  const b = centroDoFuro(1, 316, 0);
  ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-9, 'o furo 0 com vista 30° deveria ficar onde o furo 1 fica sem vista');
});
teste('com a roleta girada, o texto continua sem ficar de cabeça para baixo NA TELA (todas as vistas e ângulos)', () => {
  for (const vista of VISTAS) {
    for (let g = -360; g <= 360; g += 1) {
      const naTela = vista + rotacaoDoTexto(g, vista); // a vista da roleta inteira mais a rotação do texto dentro dela
      ok(Math.cos(naTela * RAD) >= -1e-9, `vista ${vista}°, g=${g}: texto a ${naTela.toFixed(1)}° na tela, de cabeça para baixo`);
    }
  }
});
/**
 * Simula um giro de uma seta: a vista anda 30° em passos de 0,5°, e devolve, para cada uma das 12 fatias, o ângulo
 * do texto NA TELA em cada quadro (o mesmo que a cena desenha: vista + rotacaoDoTexto). `sentido` é o da seta.
 */
function giroDeSeta(vistaIni, sentido, modo = sentido) {
  const quadros = [];
  for (let j = 0; j < 12; j++) {
    const g = -90 + 30 * j;
    const linha = [];
    for (let k = 0; k <= 60; k++) {
      const vista = vistaIni + sentido * 0.5 * k;
      linha.push(vista + rotacaoDoTexto(g, vista, modo));
    }
    quadros.push(linha);
  }
  return quadros;
}
teste('nos dois sentidos o texto só vira no PRIMEIRO instante do giro, nunca no último (e nunca de cabeça para baixo)', () => {
  for (const sentido of [1, -1]) {
    for (const vistaIni of [0, 30, 60, 90, 180, 330, -60]) {
      giroDeSeta(vistaIni, sentido).forEach((linha, j) => {
        for (let k = 0; k <= 60; k++) {
          ok(Math.cos(linha[k] * RAD) >= -1e-9, `sentido ${sentido}, vista ${vistaIni}°, fatia ${j}, quadro ${k}: de cabeça para baixo`);
        }
        // Do 2º quadro em diante o texto só acompanha a roleta (0,5° por quadro): sem virada no meio nem no fim.
        for (let k = 2; k <= 60; k++) {
          const d = linha[k] - linha[k - 1];
          ok(Math.abs(d - 0.5 * sentido) < 1e-9, `sentido ${sentido}, vista ${vistaIni}°, fatia ${j}: virou no quadro ${k} (variou ${d.toFixed(2)}°)`);
        }
      });
    }
  }
});
teste('o giro horário de antes (intervalo fixo) virava no ÚLTIMO instante: é o que as duas setas deixaram de fazer', () => {
  // Prova do defeito: com o intervalo do anti-horário usado no horário, uma fatia chegando ao topo ou ao fundo vira no fim.
  let viradasNoFim = 0;
  giroDeSeta(0, 1, -1).forEach((linha) => {
    if (Math.abs(linha[60] - linha[59] - 0.5) > 1e-9) viradasNoFim++;
  });
  ok(viradasNoFim >= 1, 'esperava ao menos uma fatia virando no último quadro do giro horário com o intervalo fixo');
});
teste('vários giros seguidos, no mesmo sentido ou alternando, nunca viram no fim', () => {
  const sequencias = [[1, 1, 1, 1, 1, 1], [-1, -1, -1, -1], [1, -1, 1, -1, 1], [-1, 1, 1, -1, -1, 1, 1]];
  for (const seq of sequencias) {
    let vista = 0;
    for (const sentido of seq) {
      giroDeSeta(vista, sentido).forEach((linha, j) => {
        for (let k = 2; k <= 60; k++) {
          ok(Math.abs(linha[k] - linha[k - 1] - 0.5 * sentido) < 1e-9, `sequência ${seq.join(',')}, vista ${vista}°, fatia ${j}: virou no quadro ${k}`);
        }
      });
      vista += sentido * 30;
    }
  }
});
teste('sentido horário: em repouso, só o topo e o fundo mudam (para o outro lado), e continua sem cabeça para baixo', () => {
  for (let j = 0; j < 12; j++) {
    const g = -90 + 30 * j;
    const a = anguloDoTexto(g, -1);
    const b = anguloDoTexto(g, 1);
    if (j === 0 || j === 6) igual([a, b], [-90, 90], `fatia ${j} (topo ou fundo):`);
    else ok(Math.abs(a - b) < 1e-9, `fatia ${j} deveria ser igual nos dois sentidos`);
    ok(Math.cos(b * RAD) >= -1e-9, `fatia ${j}: de cabeça para baixo`);
  }
});
console.log('\nO passo das setas do tutorial (nenhum número vira de repente)');
/** O ângulo na tela do texto de cada uma das 12 fatias, em cada quadro (0,01 s) do ciclo de 5,6 s do passo. */
function quadrosDoTutorial(linhaDoTempo) {
  const por = [];
  for (let j = 0; j < 12; j++) {
    const g = -90 + 30 * j;
    const linha = [];
    for (let tc = 0; tc < 5.6; tc += 0.01) {
      const { vista, sentido } = linhaDoTempo(tc);
      linha.push(vista + rotacaoDoTexto(g, vista, sentido));
    }
    por.push(linha);
  }
  return por;
}
teste('a linha do tempo do passo das setas: nenhuma fração vira de repente, nenhuma fica de cabeça para baixo', () => {
  quadrosDoTutorial(vistaDoPassoSetas).forEach((linha, j) => {
    for (let k = 0; k < linha.length; k++) {
      ok(Math.cos(linha[k] * RAD) >= -1e-9, `fatia ${j}, quadro ${k}: de cabeça para baixo`);
      // A roleta anda no máximo ~0,9° por quadro; uma virada brusca seria de ~180°.
      if (k > 0) ok(Math.abs(linha[k] - linha[k - 1]) < 1.5, `fatia ${j}, quadro ${k} (${(k * 0.01).toFixed(2)} s): virou de repente (${(linha[k] - linha[k - 1]).toFixed(1)}°)`);
    }
  });
});
teste('o passo das setas termina onde começou (o ciclo recomeça sem salto): vista 0, sentido anti-horário', () => {
  const ini = vistaDoPassoSetas(0);
  const fim = vistaDoPassoSetas(5.599);
  igual([ini.vista, ini.sentido], [0, -1]);
  ok(Math.abs(fim.vista) < 1e-6 && fim.sentido === -1, `no fim: vista ${fim.vista}, sentido ${fim.sentido}`);
});
teste('a versão antiga do passo (sentido fixo e o mesmo giro horário duas vezes) tinha 4 viradas bruscas: é o que ficou de fora', () => {
  const antiga = (tc) => {
    const k = (x) => Math.max(0, Math.min(1, x));
    const s = (u) => u * u * (3 - 2 * u);
    return { vista: 30 * s(k((tc - 1.4) / 0.5)) + 30 * s(k((tc - 3.2) / 0.5)), sentido: 1 };
  };
  let bruscas = 0;
  quadrosDoTutorial(antiga).forEach((linha) => {
    for (let k = 1; k < linha.length; k++) if (Math.abs(linha[k] - linha[k - 1]) > 5) bruscas++;
  });
  ok(bruscas >= 4, `esperava ao menos 4 viradas bruscas na versão antiga, achei ${bruscas}`);
});
teste('sem vista, rotacaoDoTexto é o próprio anguloDoTexto', () => {
  for (let g = -360; g <= 360; g += 7) igual(rotacaoDoTexto(g), anguloDoTexto(g), `g=${g}:`);
});

console.log('\nA narração do tutorial (os nomes dos arquivos NÃO seguem os passos: o vínculo é por conteúdo)');
const JOGO = fileURLToPath(new URL('../Games/numerandus/roleta-da-multiplicacao/', import.meta.url));
/** As falas do tutorial que ainda não foram gravadas. Ao gravar uma, declare-a em config.assets e tire-a daqui. */
const FALAS_NAO_GRAVADAS = ['tutorialTela1'];
teste('todo áudio declarado em config.assets existe no disco', () => {
  for (const a of config.assets) ok(existsSync(JOGO + a.src.replace('./', '')), `${a.id}: ${a.src} não existe`);
});
teste('cada passo do tutorial tem a fala declarada, exceto as que ainda não foram gravadas (e só elas)', () => {
  const declarados = new Set(config.assets.map((a) => a.id));
  config.tutorial.forEach((p, i) => {
    const naoGravada = FALAS_NAO_GRAVADAS.includes(p.fala);
    ok(declarados.has(p.fala) !== naoGravada, `passo ${i + 1} (${p.fala}): ${naoGravada ? 'está na lista de não gravadas mas foi declarada' : 'não foi declarada nem está na lista de não gravadas'}`);
  });
  igual(config.tutorial.map((p) => p.fala), ['tutorialTela1', 'tutorialTela2', 'tutorialTela3', 'tutorialTela4', 'tutorialTela5', 'tutorialTela6'], 'ids das falas, na ordem dos passos:');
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

console.log('\n--------------------------------------------------------');
console.log(`${passaram} passaram, ${falharam} falharam`);
process.exit(falharam ? 1 : 0);
