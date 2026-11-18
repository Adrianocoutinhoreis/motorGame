#!/usr/bin/env node
/**
 * teste-carga-cubra-nove.mjs — carga e caça a erros no Cubra Nove, com gesto real.
 *
 *   A. TELAS: 6 tamanhos de janela (desktop, notebook, tablet deitado e em pé, celular em pé e deitado):
 *      a partida cabe, um ARRASTO de verdade do monte até a casa cobre a casa certa (a conta da tela
 *      girada inclusa) e o menor alvo de toque, em pixels de tela, vai para o relatório.
 *   B. MARATONA com MONITOR DE INVARIANTES: partidas inteiras nos três níveis, jogadas por robôs de três
 *      perfis (perfeito, distraído e caótico: casa errada, casa já coberta, PRONTO cedo, soltar fora,
 *      pausa e ajuda no meio). A cada gesto, o estado da cena é comparado com um MODELO INDEPENDENTE das
 *      regras escrito aqui (não importa `regras.js`): o que dá para cobrir, os erros, os 3 erros que
 *      passam a vez, a ajuda em degraus, o que o computador cobre e esquece, as rodadas, o vencedor e a
 *      mensagem do AVA, e a TELA FINAL (o título, as estrelas da regra do jogo e nenhum texto de números).
 *   C. RAJADAS: toques repetidos rápidos nos dados, numa casa certa, numa errada, no PRONTO, nos botões
 *      da conferência e nas casas fora da vez.
 *   D. EMPATE ATÉ O TETO: dados forçados (6 e 6 para todos) levam a 5 rodadas extras e ao "a criança leva".
 *   E. PAUSA E AJUDA EM CADA FASE (rolando, arrastando, demonstrando, voo do computador, conferindo) e
 *      COMEÇAR DE NOVO: nada anda pausado e a partida segue de onde parou.
 *   F. TROCA DE ABA no meio do voo de uma peça.
 *   G. VAZAMENTO: 10 recomeços seguidos não acumulam animações (`Tween._ativos`) nem ouvintes do `Input`.
 *
 * Precisa de `node tools/serve.mjs 8099` rodando.
 *   node tools/teste-carga-cubra-nove.mjs [porta] [partidasPorNivel]
 */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = Number(process.argv[2]) || 8099;
const POR_NIVEL = Number(process.argv[3]) || 6;
const PORTA_CDP = 9383;
const SAIDA = path.join(RAIZ, '.capturas', 'cubra-nove-carga');
const JOGO_URL = `http://127.0.0.1:${PORTA}/Games/numerandus/cubra-nove/`;
const NAVEGADORES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
];
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const sorte = (p) => Math.random() < p;
const um = (lista) => lista[Math.floor(Math.random() * lista.length)];

class CDP {
  constructor(url) { this.url = url; this.id = 1; this.pend = new Map(); this.ouvintes = []; }
  async conectar() {
    this.ws = new WebSocket(this.url);
    await new Promise((ok, erro) => { this.ws.addEventListener('open', ok, { once: true }); this.ws.addEventListener('error', erro, { once: true }); });
    this.ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pend.has(m.id)) {
        const { ok, erro } = this.pend.get(m.id);
        this.pend.delete(m.id);
        if (m.error) erro(new Error(m.error.message)); else ok(m.result);
      } else for (const fn of this.ouvintes) fn(m);
    });
    return this;
  }
  enviar(metodo, params = {}, s) {
    const id = this.id++;
    const p = { id, method: metodo, params };
    if (s) p.sessionId = s;
    return new Promise((ok, erro) => {
      this.pend.set(id, { ok, erro });
      this.ws.send(JSON.stringify(p));
      setTimeout(() => { if (this.pend.has(id)) { this.pend.delete(id); erro(new Error('timeout ' + metodo)); } }, 30000);
    });
  }
  ao(fn) { this.ouvintes.push(fn); }
}

let passaram = 0; let falharam = 0; const problemas = []; const notas = [];
const checar = (nome, cond, det = '') => {
  if (cond) { passaram++; console.log(`  ok   ${nome}`); }
  else { falharam++; problemas.push(`${nome} — ${det}`); console.log(`  FALHOU  ${nome}\n          ${String(det).slice(0, 600)}`); }
};
const nota = (t) => { notas.push(t); console.log(`  nota ${t}`); };

// ------------------------------------------------------------------ o MODELO
// Escrito aqui, de propósito, sem importar `regras.js`: se a cena e as regras errarem juntas, o modelo pega.
const MODELO = {
  alvos(a, b, dif, cobertas) {
    const s = new Set([a, b]);
    if (a + b <= 9) s.add(a + b);
    if (dif && a !== b) s.add(Math.abs(a - b));
    return [...s].filter((v) => !cobertas.has(v)).sort((x, y) => x - y);
  },
  vencedor(c, p, rodada, extras) {
    if (rodada < 3 + extras) return 'continua';
    if (c !== p) return c > p ? 'crianca' : 'computador';
    return extras < 5 ? 'extra' : 'crianca';
  },
  nota(vitoria, cobertas, erros) { return vitoria ? Math.max(0, cobertas - erros) : cobertas; },
};

const navegador = NAVEGADORES.find((c) => existsSync(c));
if (!navegador) { console.error('nenhum Chrome/Edge encontrado'); process.exit(2); }
mkdirSync(SAIDA, { recursive: true });
const perfil = path.join(os.tmpdir(), `cubra-nove-carga-${Date.now()}`);
const chrome = spawn(navegador, [
  '--headless=new', `--remote-debugging-port=${PORTA_CDP}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--disable-gpu', '--mute-audio', '--window-size=1280,860', '--autoplay-policy=no-user-gesture-required',
], { stdio: 'ignore' });

const erros = [];
const avisos = [];
const t0Geral = Date.now();
try {
  let v = null;
  for (let i = 0; i < 60 && !v; i++) { try { v = await (await fetch(`http://127.0.0.1:${PORTA_CDP}/json/version`)).json(); } catch { await esperar(250); } }
  if (!v) throw new Error('o navegador não abriu a porta de depuração');
  const cdp = await new CDP(v.webSocketDebuggerUrl).conectar();
  const { targetId } = await cdp.enviar('Target.createTarget', { url: 'about:blank' });
  const s = (await cdp.enviar('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await cdp.enviar('Runtime.enable', {}, s);
  await cdp.enviar('Log.enable', {}, s);
  await cdp.enviar('Page.enable', {}, s);
  cdp.ao((m) => {
    if (m.method === 'Runtime.consoleAPICalled') {
      const txt = (m.params.args ?? []).map((a) => a.value ?? a.description ?? '').join(' ');
      if (m.params.type === 'error') erros.push(`console.error: ${txt.slice(0, 200)}`);
      else if (m.params.type === 'warning') avisos.push(txt.slice(0, 200));
    }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`.slice(0, 220));
    if (m.method === 'Runtime.exceptionThrown') erros.push(`EXCECAO: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception?.description ?? ''}`.slice(0, 240));
  });

  const aval = async (expr) => {
    const r = await cdp.enviar('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, s);
    if (r.exceptionDetails) throw new Error(`${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description ?? ''}`.slice(0, 300));
    return r.result.value;
  };
  const jg = (corpo) => aval(`(() => { const j = window.jogo; const c = j.cena; ${corpo} })()`);
  const captura = async (nome) => {
    const r = await cdp.enviar('Page.captureScreenshot', { format: 'png' }, s);
    writeFileSync(path.join(SAIDA, `${nome}.png`), Buffer.from(r.data, 'base64'));
  };
  const esperarAte = async (corpo, ms = 15000, passo = 40) => {
    const fim = Date.now() + ms;
    while (Date.now() < fim) {
      if (await jg(`return !!(${corpo});`).catch(() => false)) return true;
      await esperar(passo);
    }
    return false;
  };
  const garantir = () => aval(`typeof window.__achar === 'function' || (window.__achar = (raiz, pred) => { let r = null;
    const v = (n) => { if (r) return; if (pred(n)) { r = n; return; } for (const f of (n.filhos || [])) v(f); }; v(raiz); return r; }, true)`);
  const paraTela = (lx, ly) => aval(`(() => {
    const st = window.jogo.stage; const r = st.canvas.getBoundingClientRect();
    const cx = ${lx} * st.escala + st.deslocX; const cy = ${ly} * st.escala + st.deslocY;
    let x; let y;
    if (st.giro === 90) { x = r.width - cy; y = cx; } else if (st.giro === -90) { x = cy; y = r.height - cx; } else { x = cx; y = cy; }
    return { x: Math.round(r.left + x), y: Math.round(r.top + y) };
  })()`);
  const mouse = (type, c, extra = {}) => cdp.enviar('Input.dispatchMouseEvent', { type, x: c.x, y: c.y, button: 'left', clickCount: 1, pointerType: 'mouse', ...extra }, s);
  const tocarLogico = async (lx, ly, pausa = 70) => {
    const c = await paraTela(lx, ly);
    await mouse('mousePressed', c, { buttons: 1 });
    await esperar(25);
    await mouse('mouseReleased', c, { buttons: 0 });
    await esperar(pausa);
  };
  const centro = (busca) => jg(`const no = (${busca}); if (!no) return null;
    const p = no.localParaGlobal((no.largura ?? 0) / 2, (no.altura ?? 0) / 2); return { x: p.x, y: p.y };`);
  const tocarNo = async (busca, pausa) => {
    await garantir();
    const c = await centro(busca);
    if (!c) return false;
    await tocarLogico(c.x, c.y, pausa);
    return true;
  };
  const arrastar = async (de, para, passos = 6) => {
    const a = await paraTela(de.x, de.y);
    const b = await paraTela(para.x, para.y);
    await mouse('mousePressed', a, { buttons: 1 });
    await esperar(20);
    for (let k = 1; k <= passos; k++) {
      await mouse('mouseMoved', { x: Math.round(a.x + (b.x - a.x) * k / passos), y: Math.round(a.y + (b.y - a.y) * k / passos) }, { buttons: 1 });
      await esperar(12);
    }
    await mouse('mouseReleased', b, { buttons: 0 });
    await esperar(60);
  };
  const CASA = (v) => `c.fileiraC.casas[${v}]`;
  const soltarNaCasa = async (v) => { const p = await centro(CASA(v)); return { x: p.x, y: p.y + 24 }; };
  const BTN = (re) => `window.__achar(c, (n) => typeof n.rotulo === 'string' && ${re}.test(n.rotulo) && n.visivelMundo)`;
  const RAPIDO = `Object.assign(c.regras, { rolarMs: 60, vooMs: 60, cpuEsperaMs: 60, demonstraMs: 60, esperaFimVezMs: 400, esperaPerdeuMs: 150, esperaRetornoMs: 150 });`;
  /** Instala espiões na cena: as frases do centro (`c.__avisos`) e a mensagem do AVA (`window.__fim`). */
  const ESPIAR = `c.__avisos = []; const av = c._avisar.bind(c); c._avisar = (t, x) => { c.__avisos.push((t || '') + ':' + (x || '')); return av(t, x); };
    window.__fim = null; const ir = c.irPara.bind(c); c.irPara = (n, d) => { if (n === 'resultado') window.__fim = d?.resultado ?? null; return ir(n, d); };`;
  const cena = () => jg('return c.constructor.name;').catch(() => '?');

  const abrirPartida = async (nivel) => {
    await cdp.enviar('Page.navigate', { url: JOGO_URL }, s);
    await esperar(900);
    if (!(await esperarAte("c && c.constructor.name === 'MenuScreen'", 15000))) return false;
    await esperar(500);
    await garantir();
    await tocarNo(BTN('/^jogar$/i'));
    if (!(await esperarAte("c.constructor.name === 'LevelSelectScreen'", 5000))) return false;
    await esperar(700);
    await garantir();
    await tocarNo(`window.__achar(c, (n) => n.nivel && n.nivel.id === ${nivel})`);
    if (!(await esperarAte("c.constructor.name === 'GameScene' && c.fase === 'dado'", 6000))) return false;
    await jg(`${RAPIDO} ${ESPIAR} return 1;`);
    return true;
  };

  // =========================================================== A. TELAS
  console.log('\nA. O jogo em 6 tamanhos de janela, com arrasto de verdade');
  const TAMANHOS = [
    ['desktop 1920×1080', 1920, 1080, false], ['notebook 1366×768', 1366, 768, false],
    ['tablet deitado 1024×768', 1024, 768, true], ['tablet em pé 768×1024', 768, 1024, true],
    ['celular em pé 390×844', 390, 844, true], ['celular deitado 844×390', 844, 390, true],
  ];
  const menores = [];
  for (const [nome, w, h, mobile] of TAMANHOS) {
    const antes = erros.length;
    await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }, s);
    // Celular e tablet com tela de TOQUE (`pointer: coarse`): é o que liga o giro do palco no aparelho em pé
    // (tokens.css). Sem isso o teste mediria uma tela que nenhum celular de verdade mostra.
    await cdp.enviar('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 }, s);
    if (!(await abrirPartida(1))) { checar(`${nome}: abre até a partida`, false, await cena()); continue; }
    await jg('c.dadosDeTeste = [[5, 4]]; return 1;');
    await tocarNo('c.dados');
    await esperarAte("c.fase === 'cobrir'", 5000);
    await arrastar(await centro('c.monte'), await soltarNaCasa(9));
    await esperarAte('!c._voando', 3000);
    await tocarNo(CASA(5));
    await esperarAte('!c._voando && c.cobertas.c[5]', 3000);
    await captura(`A-${w}x${h}`);
    const m = await jg(`const st = j.stage; const r = st.canvas.getBoundingClientRect();
      const alvos = { casa: c.fileiraC.casas[1], dados: c.dados, monte: c.monte, PRONTO: c.botaoPronto, pausa: window.__achar(c, (n) => n.icone === 'pausa') };
      const px = {}; for (const [k, n] of Object.entries(alvos)) if (n) px[k] = Math.round(Math.min(n.largura, n.altura) * st.escala);
      return { escala: +st.escala.toFixed(3), giro: st.giro, cabe: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
        rolagem: document.documentElement.scrollWidth > innerWidth + 1, px, c9: c.cobertas.c[9], c5: c.cobertas.c[5], erros: c.erros, outras: c.cobertas.c.filter(Boolean).length };`).catch((e) => ({ erro: String(e) }));
    checar(`${nome}: cabe na janela, sem rolagem; o ARRASTO cobriu a casa 9 e o toque a 5, sem erro e sem outra casa`,
      m.cabe && !m.rolagem && m.c9 && m.c5 && m.erros === 0 && m.outras === 2, JSON.stringify(m));
    checar(`${nome}: nenhum erro de JavaScript`, erros.length === antes, erros.slice(antes, antes + 3).join(' | '));
    if (m.px) {
      const menor = Math.min(...Object.values(m.px));
      menores.push(`${nome}: ${menor}px`);
      if (menor < 44) nota(`${nome}: alvo de toque menor que 44 px de tela (${JSON.stringify(m.px)}; escala ${m.escala}${m.giro ? `, girado ${m.giro}°` : ''})`);
    }
  }
  await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false }, s);
  await cdp.enviar('Emulation.setTouchEmulationEnabled', { enabled: false }, s);
  console.log(`  menor alvo de toque por tamanho: ${menores.join(' · ')}`);

  // =========================================================== B. MARATONA
  console.log(`\nB. Maratona: ${POR_NIVEL * 3} partidas inteiras, robôs de três perfis, monitor de invariantes`);
  const PERFIS = {
    perfeito: { errada: 0, coberta: 0, prontoCedo: 0, fora: 0, pausa: 0, ajuda: 0, arrasta: 0.5, conferirBem: 1 },
    distraido: { errada: 0.18, coberta: 0.1, prontoCedo: 0.2, fora: 0.05, pausa: 0.03, ajuda: 0.03, arrasta: 0.5, conferirBem: 0.7 },
    caotico: { errada: 0.35, coberta: 0.15, prontoCedo: 0.3, fora: 0.1, pausa: 0.06, ajuda: 0.06, arrasta: 0.6, conferirBem: 0.5 },
  };
  const estadoCena = () => jg(`if (c.constructor.name !== 'GameScene') return { cena: c.constructor.name };
    return { cena: 'GameScene', fase: c.fase, quem: c.vez?.quem ?? null, faces: c.dados.faces, rodada: c.rodada, extras: c.extras, erros: c.erros,
      errosVez: c.vez?.errosVez ?? null, dicaGrau: c.vez?.dicaGrau ?? null, badge: c.monte.badge, voando: c._voando, arrasto: !!c._arrasto,
      cobC: c.cobertas.c.map((x, i) => (x ? i : 0)).filter(Boolean), cobP: c.cobertas.p.map((x, i) => (x ? i : 0)).filter(Boolean),
      fantC: c.fileiraC.casas.filter(Boolean).filter((k) => k.fantasma).map((k) => k.n), fantP: c.fileiraP.casas.filter(Boolean).filter((k) => k.fantasma).map((k) => k.n),
      indicadas: c.fileiraC.casas.filter(Boolean).filter((k) => k.indicada).map((k) => k.n), pecas: c.camadaPecas.filhos.length,
      esquecido: c.vez?.esquecido ?? null, pausada: !!c.pausada, botoes: [c.botaoPronto, c.botaoTudo, c.botaoFaltou].filter((b) => b.visible).map((b) => b.rotulo),
      ultimoAviso: (c.__avisos || []).slice(-1)[0] ?? null };`);
  const assentar = () => esperarAte("c.constructor.name !== 'GameScene' || (!c._voando && c.fase !== 'demonstrando' && c.fase !== 'rolando')", 12000, 30);
  const iguais = (a, b) => JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify([...b].sort((x, y) => x - y));

  /** Uma partida inteira com o robô `perfil`, conferida jogada a jogada. Devolve o resumo ou a primeira divergência. */
  const partidaMonitorada = async (nivel, perfilNome) => {
    const P = PERFIS[perfilNome];
    const dif = nivel >= 2;
    /** Médio e Difícil: 3 erros passam a vez. Fácil: o jogo mostra onde as peças vão e a vez continua. */
    const passaVez = nivel >= 2;
    const M = { c: new Set(), p: new Set(), erros: 0, rodada: 1, extras: 0, vezesPerdidas: 0, numerosPerdidos: 0, conferencias: 0, conferenciasCertas: 0, esquecimentos: 0, demonstracoes: 0 };
    const falha = (onde, det) => ({ ok: false, onde, det });
    const conferir = (cond, onde, det) => (cond ? null : falha(onde, det));
    let gestos = 0;
    for (const prazo = Date.now() + 300000; Date.now() < prazo;) {
      let st = await estadoCena();
      if (st.cena === 'ResultScreen') break;
      if (st.cena !== 'GameScene') return falha('cena inesperada', st.cena);
      if (st.fase === 'dado') {
        const f = conferir(st.pecas === 0 && st.badge === 0 && st.indicadas.length === 0 && st.rodada === M.rodada && st.extras === M.extras && st.botoes.length === 0,
          `início da vez (rodada ${M.rodada})`, st);
        if (f) return f;
        await tocarNo('c.dados');
        gestos++;
        await assentar();
        continue;
      }
      if (st.fase === 'cobrir') {
        // A vez da criança, gesto a gesto.
        const [a, b] = st.faces;
        let errosVez = 0;
        let grau = 0;
        const fantasmasLimpos = conferir(st.fantC.length === 0 && st.fantP.length === 0, 'jogar os dados apaga os fantasmas', st);
        if (fantasmasLimpos && st.errosVez === 0 && st.dicaGrau === 0) return fantasmasLimpos;
        for (let g = 0; g < 120; g++) {
          st = await estadoCena();
          if (st.cena !== 'GameScene' || st.fase !== 'cobrir') break;
          const alvos = MODELO.alvos(a, b, dif, M.c);
          const f0 = conferir(iguais(st.cobC, [...M.c]) && st.erros === M.erros && st.errosVez === errosVez && st.dicaGrau === grau,
            'estado antes do gesto', { st, modelo: { c: [...M.c], erros: M.erros, errosVez, grau } });
          if (f0) return f0;
          if (grau >= 2) {
            const f1 = conferir(iguais(st.indicadas, alvos), 'casas marcadas depois da demonstração', { indicadas: st.indicadas, alvos });
            if (f1) return f1;
          }
          // Interrupções: pausa ou ajuda no meio, e o estado tem de voltar igual.
          if (sorte(P.pausa) || sorte(P.ajuda)) {
            const ajuda = sorte(0.5);
            await tocarNo(`window.__achar(c, (n) => n.icone === '${ajuda ? 'tutorial' : 'pausa'}' && n.visivelMundo)`);
            await esperar(400); // o painel da pausa (e o da ajuda) abre animado: espera antes de tocar nele
            if (ajuda) { if (!(await tocarNo("window.__achar(c, (n) => n.icone === 'fechar' && n.visivelMundo)"))) await tocarNo(BTN('/voltar|fechar|continuar/i')); }
            else await tocarNo(BTN('/^continuar$/i'));
            const depois = await estadoCena();
            const f2 = conferir(!depois.pausada && depois.fase === 'cobrir' && iguais(depois.cobC, st.cobC) && depois.erros === st.erros,
              `${ajuda ? 'ajuda' : 'pausa'} no meio da vez`, { antes: st, depois });
            if (f2) return f2;
            continue;
          }
          const livresErradas = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => !alvos.includes(x) && !M.c.has(x));
          let acao;
          if (alvos.length === 0) acao = { tipo: 'pronto' };
          else if (sorte(P.errada) && livresErradas.length) acao = { tipo: 'casa', v: um(livresErradas) };
          else if (sorte(P.coberta) && M.c.size) acao = { tipo: 'casa', v: um([...M.c]) };
          else if (sorte(P.prontoCedo)) acao = { tipo: 'pronto' };
          else if (sorte(P.fora)) acao = { tipo: 'fora' };
          else acao = { tipo: 'casa', v: um(alvos) };
          if (acao.tipo === 'casa' && sorte(P.arrasta)) acao.arrasto = true;
          gestos++;
          // Executa e calcula o que o modelo espera.
          let espera = 'segue';
          if (acao.tipo === 'pronto') {
            await tocarNo('c.botaoPronto');
            if (alvos.length === 0) espera = 'fimVez';
            else {
              M.erros++; errosVez++;
              if (errosVez >= 3 && passaVez) espera = 'perdeu';
              else {
                // No Fácil, o limite pula para a demonstração; e todo PRONTO cedo a partir dela mostra de novo.
                grau = errosVez >= 3 ? Math.max(2, grau + 1) : grau + 1;
                if (grau >= 2) M.demonstracoes++;
              }
            }
          } else if (acao.tipo === 'fora') {
            await arrastar(await centro('c.monte'), { x: 640, y: 300 });
          } else {
            const v2 = acao.v;
            if (acao.arrasto) await arrastar(await centro('c.monte'), await soltarNaCasa(v2));
            else await tocarNo(CASA(v2));
            if (M.c.has(v2)) { /* casa já coberta: nada */ } else if (alvos.includes(v2)) {
              M.c.add(v2);
              if (M.c.size === 9) espera = 'venceu9';
            } else {
              M.erros++; errosVez++;
              if (errosVez >= 3 && passaVez) espera = 'perdeu';
              else if (errosVez >= 3 && grau < 2) { grau = 2; M.demonstracoes++; } // Fácil: mostra onde vão, a vez continua
            }
          }
          await assentar();
          const d = await estadoCena();
          if (espera === 'venceu9') {
            if (!(await esperarAte("c.constructor.name === 'ResultScreen'", 5000))) return falha('cobriu os 9 e não terminou', d);
            break;
          }
          if (espera === 'perdeu') {
            M.vezesPerdidas++;
            const restantes = MODELO.alvos(a, b, dif, M.c);
            M.numerosPerdidos += restantes.length;
            const f3 = conferir(d.cena === 'GameScene' && d.fase !== 'cobrir' && iguais(d.fantC, restantes) && iguais(d.cobC, [...M.c]) && d.erros === M.erros
              && (await jg("return (c.__avisos || []).includes('erro:TRÊS ERROS: A VEZ PASSA.');")),
            '3º erro: a vez passa com os fantasmas', { d, restantes, modelo: [...M.c] });
            if (f3) return f3;
            break;
          }
          if (espera === 'fimVez') {
            const elogio = await jg("return (c.__avisos || []).filter((x) => x.startsWith('elogio:')).slice(-1)[0] ?? null;");
            const esperado = errosVez || grau ? ['elogio:CONSEGUIU!'] : ['elogio:MUITO BEM!', 'elogio:ISSO AÍ!', 'elogio:MANDOU BEM!'];
            const f4 = conferir(esperado.includes(elogio), 'elogio do fim da vez', { elogio, errosVez, grau });
            if (f4) return f4;
            await jg('c.__avisos.length = 0; return 1;');
            break;
          }
          if (grau === 1 && acao.tipo === 'pronto' && d.fase === 'cobrir') {
            const restantes = MODELO.alvos(a, b, dif, M.c);
            const f5 = conferir(d.badge === restantes.length, '1º PRONTO cedo: o monte diz quantas faltam', { badge: d.badge, restantes });
            if (f5) return f5;
          }
        }
        continue;
      }
      if (st.fase === 'conferir') {
        // O computador terminou de cobrir: confere contra o modelo e responde.
        const [a, b] = st.faces;
        const alvosP = MODELO.alvos(a, b, dif, M.p);
        const e = st.esquecido;
        const f6 = conferir((e === null || alvosP.includes(e)) && iguais(st.cobP, [...M.p, ...alvosP.filter((x) => x !== e)]),
          'o computador cobre tudo o que dava, menos o esquecido', { cobP: st.cobP, modeloP: [...M.p], alvosP, e });
        if (f6) return f6;
        for (const x of alvosP) if (x !== e) M.p.add(x);
        if (e !== null) M.esquecimentos++;
        const bem = sorte(P.conferirBem);
        const disseFaltou = bem ? e !== null : e === null;
        await tocarNo(disseFaltou ? 'c.botaoFaltou' : 'c.botaoTudo');
        gestos++;
        M.conferencias++;
        if (bem) M.conferenciasCertas++;
        const d = await estadoCena();
        const f7 = conferir(e === null || d.fantP.includes(e), 'o fantasma na casa esquecida', { d, e });
        if (f7) return f7;
        // Fim da rodada: o modelo decide o que vem.
        const sit = MODELO.vencedor(M.c.size, M.p.size, M.rodada, M.extras);
        if (sit === 'continua' || sit === 'extra') {
          if (sit === 'extra') M.extras++;
          M.rodada++;
          if (!(await esperarAte(`c.constructor.name !== 'GameScene' || c.fase === 'dado'`, 6000))) return falha('a rodada seguinte não começou', await estadoCena());
          if ((await cena()) !== 'GameScene') return falha(`o jogo terminou, mas o modelo esperava ${sit}`, { c: M.c.size, p: M.p.size, rodada: M.rodada, extras: M.extras });
        } else {
          M.vencedor = sit;
          if (!(await esperarAte("c.constructor.name === 'ResultScreen'", 6000))) return falha(`o modelo esperava o fim (${sit})`, await estadoCena());
        }
        continue;
      }
      if (st.cobP.length === 9 && !M.vencedor) {
        // O computador cobriu os 9 durante a vez dele: termina na hora.
        if (await esperarAte("c.constructor.name === 'ResultScreen'", 5000)) { M.vencedor = 'computador'; for (let x = 1; x <= 9; x++) M.p.add(x); break; }
      }
      await esperar(30);
    }
    if ((await cena()) !== 'ResultScreen') return falha('a partida não terminou no prazo', await estadoCena());
    const r = await aval('window.__fim');
    if (!M.vencedor) M.vencedor = M.c.size === 9 ? 'crianca' : 'computador';
    const vit = M.vencedor === 'crianca';
    const ex = r?.extras ?? {};
    const esperado = {
      vitoria: vit, erros: M.erros, acertos: MODELO.nota(vit, M.c.size, M.erros), totalPerguntas: 9, nivel,
      cobertasCrianca: M.c.size, cobertasComputador: M.p.size, rodadasExtras: M.extras, vezesPerdidas: M.vezesPerdidas,
      numerosPerdidos: M.numerosPerdidos, conferencias: M.conferencias, conferenciasCertas: M.conferenciasCertas,
      esquecimentosDoComputador: M.esquecimentos, demonstracoes: M.demonstracoes,
    };
    const recebido = {
      vitoria: r?.vitoria, erros: r?.erros, acertos: r?.acertos, totalPerguntas: r?.totalPerguntas, nivel: r?.nivel,
      cobertasCrianca: ex.cobertasCrianca, cobertasComputador: ex.cobertasComputador, rodadasExtras: ex.rodadasExtras, vezesPerdidas: ex.vezesPerdidas,
      numerosPerdidos: ex.numerosPerdidos, conferencias: ex.conferencias, conferenciasCertas: ex.conferenciasCertas,
      esquecimentosDoComputador: ex.esquecimentosDoComputador, demonstracoes: ex.demonstracoes,
    };
    if (JSON.stringify(esperado) !== JSON.stringify(recebido)) return falha('a mensagem do AVA não bate com o modelo', { esperado, recebido });
    const origem = (ex.cobertasPorOrigem?.dado ?? 0) + (ex.cobertasPorOrigem?.soma ?? 0) + (ex.cobertasPorOrigem?.dif ?? 0);
    if (origem !== M.c.size) return falha('cobertasPorOrigem não soma as cobertas', ex.cobertasPorOrigem);
    if (!dif && (ex.cobertasPorOrigem?.dif ?? 0) > 0) return falha('o Fácil cobriu pela diferença', ex.cobertasPorOrigem);
    // A tela final: o título do desfecho e as estrelas da regra do jogo (config.estrelas: vitória 5; derrota e
    // empate no teto, um quinto da meta de 9 por estrela sobre a nota), e NENHUM texto de números.
    await garantir();
    const tela = await jg(`const est = window.__achar(c, (n) => typeof n.quantidade === 'number' && typeof n.total === 'number');
      const textos = []; const v = (n) => { if (typeof n.texto === 'string') textos.push(n.texto); for (const f of n.filhos || []) v(f); }; v(c);
      return { estrelas: est?.quantidade ?? null, textos };`);
    const estrelasEsperadas = vit && !ex.empateNoTeto ? 5 : Math.floor(Math.max(0, Math.min(1, (r?.acertos ?? 0) / 9)) * 5);
    const tituloEsperado = vit ? 'Muito bem!' : 'Quase lá!';
    if (tela.estrelas !== estrelasEsperadas || !tela.textos.includes(tituloEsperado) || tela.textos.some((t) => /n[úu]mero/i.test(t))) {
      return falha('a tela final não bate com a regra (título, estrelas, sem números)', { tela, estrelasEsperadas, tituloEsperado, acertos: r?.acertos, teto: ex.empateNoTeto });
    }
    return { ok: true, vitoria: vit, c: M.c.size, p: M.p.size, rodadas: M.rodada, extras: M.extras, erros: M.erros, perdidas: M.vezesPerdidas, gestos };
  };

  const resumo = [];
  const errosAntesB = erros.length;
  const avisosAntesB = avisos.length;
  const perfis = Object.keys(PERFIS);
  for (const nivel of [1, 2, 3]) {
    for (let k = 0; k < POR_NIVEL; k++) {
      const perfilNome = perfis[k % perfis.length];
      const t0 = Date.now();
      if (!(await abrirPartida(nivel))) { checar(`nível ${nivel}, partida ${k + 1}: abriu`, false, await cena()); continue; }
      const r = await partidaMonitorada(nivel, perfilNome);
      const seg = Math.round((Date.now() - t0) / 1000);
      checar(`nível ${nivel}, partida ${k + 1} (${perfilNome}): ${r.ok ? `${r.vitoria ? 'venceu' : 'perdeu'} ${r.c} × ${r.p}, ${r.rodadas} rodadas, ${r.erros} erros, ${r.perdidas} vezes perdidas, ${r.gestos} gestos, ${seg}s` : 'divergiu do modelo'}`,
        r.ok, r.ok ? '' : `${r.onde}: ${JSON.stringify(r.det)}`);
      if (!r.ok) await captura(`B-falha-n${nivel}-p${k + 1}`);
      resumo.push({ nivel, perfilNome, ...r, seg });
    }
  }
  const guardaB = avisos.slice(avisosAntesB).filter((x) => /watchdog|cão de guarda|travad|resgat/i.test(x));
  checar('maratona: nenhum erro de JavaScript', erros.length === errosAntesB, erros.slice(errosAntesB, errosAntesB + 3).join(' | '));
  checar('maratona: o Watchdog não disparou', guardaB.length === 0, guardaB.slice(0, 3).join(' | '));
  const oks = resumo.filter((x) => x.ok);
  nota(`maratona: ${oks.filter((x) => x.vitoria).length} vitórias em ${oks.length}; ${oks.reduce((s, x) => s + x.gestos, 0)} gestos; `
    + `rodadas extras em ${oks.filter((x) => x.extras > 0).length}; vezes perdidas por 3 erros: ${oks.reduce((s, x) => s + x.perdidas, 0)}; `
    + `tempo médio ${Math.round(oks.reduce((s, x) => s + x.seg, 0) / Math.max(1, oks.length))}s`);

  // =========================================================== C. RAJADAS
  console.log('\nC. Toques em rajada');
  if (await abrirPartida(2)) {
    await jg(`c.__rolou = 0; const r0 = c._rolar.bind(c); c._rolar = (q, f) => { c.__rolou++; return r0(q, f); }; c.dadosDeTeste = [[5, 4], [6, 6]]; c.regras.rolarMs = 500; c.esqueceDeTeste = false; return 1;`);
    for (let i = 0; i < 8; i++) await tocarNo('c.dados', 10);
    await esperarAte("c.fase === 'cobrir'", 5000);
    checar('8 toques seguidos nos dados: rola UMA vez', await jg('return c.__rolou === 1 && c.dados.faces.join() === "5,4";'), JSON.stringify(await jg('return { rolou: c.__rolou, faces: c.dados.faces };')));
    for (let i = 0; i < 6; i++) await tocarNo(CASA(9), 10);
    await esperarAte('!c._voando', 3000);
    checar('6 toques seguidos numa casa certa (9): cobre UMA vez, nenhum erro', await jg('return c.cobertas.c[9] && c.erros === 0 && c.vez.cobertasVez.length === 1;'),
      JSON.stringify(await jg('return { erros: c.erros, vez: c.vez.cobertasVez };')));
    await tocarNo(CASA(7), 10);
    await tocarNo(CASA(7), 10);
    const duplo = await jg('return c.erros;');
    nota(`toque DUPLO rápido numa casa errada conta ${duplo} erro(s) — com o limite de 3 erros por vez, um toque duplo acidental gasta 2 das 3 chances (decisão: aceitar, ou ignorar o 2º toque na mesma casa errada em menos de ~0,4 s)`);
    await jg('c.erros = 0; c.vez.errosVez = 0; return 1;');
    for (let i = 0; i < 6; i++) await tocarNo('c.botaoPronto', 10);
    await assentar();
    const pr = await jg('return { erros: c.erros, errosVez: c.vez.errosVez, grau: c.vez.dicaGrau, fase: c.fase };');
    checar('6 toques seguidos no PRONTO (faltando 1, 4 e 5): no máximo a dica e a demonstração, a vez NÃO passa sozinha pela rajada',
      pr.errosVez <= 2 && pr.fase === 'cobrir', JSON.stringify(pr));
    if (pr.errosVez === 2) nota('a rajada no PRONTO gastou 2 dos 3 erros da vez (a dica e a demonstração): os toques durante a demonstração são ignorados');
    for (const v of [1, 4, 5]) { await tocarNo(CASA(v)); await esperarAte('!c._voando', 3000); }
    await tocarNo('c.botaoPronto');
    checar('a vez termina e passa ao computador', await esperarAte("c.fase === 'cpu' || c.fase === 'rolando' || c.fase === 'conferir'", 5000));
    const antesCpu = await jg('return { cob: c.cobertas.c.filter(Boolean).length, erros: c.erros, rolou: c.__rolou };');
    for (let i = 0; i < 5; i++) { await tocarNo(CASA(2), 10); await tocarNo('c.dados', 10); }
    await esperarAte("c.fase === 'conferir'", 8000);
    const depoisCpu = await jg('return { cob: c.cobertas.c.filter(Boolean).length, erros: c.erros, rolou: c.__rolou };');
    checar('toques nas casas e nos dados durante a vez do computador não mexem em nada da criança',
      depoisCpu.cob === antesCpu.cob && depoisCpu.erros === antesCpu.erros && depoisCpu.rolou <= antesCpu.rolou + 1, JSON.stringify({ antesCpu, depoisCpu }));
    for (let i = 0; i < 5; i++) await tocarNo('c.botaoFaltou', 10);
    await esperar(200);
    checar('5 toques seguidos em FALTOU UM: UMA conferência', await jg('return c.stats.conferencias === 1;'), JSON.stringify(await jg('return c.stats;')));
  } else checar('rajadas: abriu a partida', false);

  // =========================================================== D. EMPATE ATÉ O TETO
  console.log('\nD. Empate até o teto de rodadas extras');
  if (await abrirPartida(1)) {
    await jg(`c.dadosDeTeste = Array.from({ length: 16 }, () => [6, 6]); c.regras.computadorEsquece = 0; return 1;`);
    const fim = Date.now() + 120000;
    while (Date.now() < fim) {
      const st = await estadoCena();
      if (st.cena === 'ResultScreen') break;
      if (st.fase === 'dado') await tocarNo('c.dados');
      else if (st.fase === 'cobrir') {
        if (!st.cobC.includes(6)) await tocarNo(CASA(6));
        await esperarAte('!c._voando', 2000);
        await tocarNo('c.botaoPronto');
      } else if (st.fase === 'conferir') await tocarNo('c.botaoTudo');
      else await esperar(40);
    }
    const r = await aval('window.__fim');
    checar('6 e 6 para todos: 1 × 1 em todas as rodadas → 5 rodadas extras e, empatado no teto, a criança vence',
      r && r.vitoria === true && r.extras?.empateNoTeto === true && r.extras?.rodadasExtras === 5 && r.extras?.rodadas === 8 && r.acertos === 1,
      JSON.stringify(r && { v: r.vitoria, a: r.acertos, ex: r.extras }));
    await esperarAte("c.constructor.name === 'ResultScreen'", 5000);
    await garantir();
    const telaTeto = await jg(`const est = window.__achar(c, (n) => typeof n.quantidade === 'number' && typeof n.total === 'number');
      const textos = []; const v = (n) => { if (typeof n.texto === 'string') textos.push(n.texto); for (const f of n.filhos || []) v(f); }; v(c);
      return { estrelas: est?.quantidade ?? null, textos };`);
    checar('empate no teto: a tela final dá a regra comum (nota 1 → 0 estrelas), não as 5 da vitória, e não escreve números',
      telaTeto.estrelas === 0 && !telaTeto.textos.some((t) => /n[úu]mero/i.test(t)), JSON.stringify(telaTeto));
  } else checar('teto: abriu a partida', false);

  // =========================================================== E. PAUSA E AJUDA EM CADA FASE
  console.log('\nE. Pausa e ajuda em cada fase, e COMEÇAR DE NOVO');
  if (await abrirPartida(2)) {
    const pausarEConferir = async (nome, corpoEstado) => {
      await tocarNo("window.__achar(c, (n) => n.icone === 'pausa' && n.visivelMundo)");
      const a = await jg(`return ${corpoEstado};`);
      await esperar(700);
      const b = await jg(`return ${corpoEstado};`);
      await tocarNo(BTN('/^continuar$/i'));
      checar(`pausa com ${nome}: nada anda pausado`, JSON.stringify(a) === JSON.stringify(b), JSON.stringify({ a, b }));
    };
    await jg(`c.regras.rolarMs = 1500; c.regras.esperaRetornoMs = 2500; c.dadosDeTeste = [[6, 2], [5, 4]]; c.esqueceDeTeste = 9; return 1;`);
    await tocarNo('c.dados');
    await pausarEConferir('os dados rolando', '{ fase: c.fase, rolando: c.dados.rolando, pend: !!c._pendente }');
    checar('depois da pausa, os dados param e a vez de cobrir começa', await esperarAte("c.fase === 'cobrir' && c.dados.faces.join() === '6,2'", 5000));
    // Pausa com uma peça no dedo: a peça volta e nada é coberto.
    const m0 = await centro('c.monte');
    const a = await paraTela(m0.x, m0.y);
    const meio = await paraTela(640, 450);
    await mouse('mousePressed', a, { buttons: 1 });
    await mouse('mouseMoved', meio, { buttons: 1 });
    await jg('c.pausar(); return 1;');
    await mouse('mouseReleased', meio, { buttons: 0 });
    checar('pausa com a peça no dedo: o arrasto é desfeito, nada coberto', await jg('return !c._arrasto && c.cobertas.c.filter(Boolean).length === 0;'));
    // O painel da pausa abre com uma animação de 240 ms: tocar no CONTINUAR antes dela acabar erra o botão.
    await esperar(400);
    await tocarNo(BTN('/^continuar$/i'));
    checar('CONTINUAR fecha a pausa', await esperarAte('!c.pausada', 2000));
    await jg('c.regras.demonstraMs = 1500; c.regras.vooMs = 600; return 1;');
    await tocarNo('c.botaoPronto');
    await tocarNo('c.botaoPronto');
    await esperarAte("c.fase === 'demonstrando' && c.camadaPecas.filhos.length === 1", 3000);
    await pausarEConferir('a demonstração no ar', '{ fase: c.fase, x: Math.round(c.camadaPecas.filhos[0]?.x ?? -1), y: Math.round(c.camadaPecas.filhos[0]?.y ?? -1) }');
    checar('depois da pausa, a demonstração termina e as casas ficam marcadas', await esperarAte("c.fase === 'cobrir' && c.fileiraC.casas[2].indicada", 15000),
      JSON.stringify({ st: await estadoCena(), avisos: await jg('return c.__avisos;'), stats: await jg('return c.stats;') }));
    await jg('c.regras.demonstraMs = 60; c.regras.vooMs = 600; return 1;');
    for (const v of [2, 4, 6, 8]) { await tocarNo(CASA(v)); await esperarAte('!c._voando', 3000); }
    await tocarNo('c.botaoPronto');
    await esperarAte("c.fase === 'cpu' && c._voando", 8000);
    await pausarEConferir('o voo do cubinho do computador', '{ fase: c.fase, x: Math.round(c.camadaPecas.filhos[0]?.x ?? -1), cobP: c.cobertas.p.filter(Boolean).length }');
    checar('o computador termina e pede a conferência', await esperarAte("c.fase === 'conferir'", 10000));
    await tocarNo("window.__achar(c, (n) => n.icone === 'tutorial' && n.visivelMundo)");
    await esperar(300);
    if (!(await tocarNo("window.__achar(c, (n) => n.icone === 'fechar' && n.visivelMundo)"))) await tocarNo(BTN('/voltar|fechar|continuar/i'));
    checar('a ajuda na conferência devolve COBRIU TUDO e FALTOU UM', await jg("return c.fase === 'conferir' && c.botaoTudo.visible && c.botaoFaltou.visible && !c.pausada;"));
    await tocarNo('c.botaoFaltou');
    await pausarEConferir('o retorno da conferência', '{ fase: c.fase, rodada: c.rodada }');
    checar('a rodada 2 começa depois da pausa no retorno', await esperarAte("c.fase === 'dado' && c.rodada === 2", 8000));
    await tocarNo("window.__achar(c, (n) => n.icone === 'pausa' && n.visivelMundo)");
    await tocarNo(BTN('/começar de novo/i'));
    checar('COMEÇAR DE NOVO: partida nova e limpa (rodada 1, nada coberto, sem fantasma, sem peça solta)',
      await esperarAte("c.constructor.name === 'GameScene' && c.fase === 'dado' && c.rodada === 1", 6000)
        && await jg('return c.cobertas.c.filter(Boolean).length === 0 && c.cobertas.p.filter(Boolean).length === 0 && c.erros === 0 && c.camadaPecas.filhos.length === 0 && c.fileiraP.casas.filter(Boolean).every((k) => !k.fantasma);'));
  } else checar('pausa: abriu a partida', false);

  // =========================================================== F. TROCA DE ABA
  console.log('\nF. Troca de aba no meio do voo de uma peça');
  if (await abrirPartida(1)) {
    await jg(`${RAPIDO} c.regras.vooMs = 1500; c.dadosDeTeste = [[5, 4]]; return 1;`);
    await tocarNo('c.dados');
    await esperarAte("c.fase === 'cobrir'", 4000);
    await tocarNo(CASA(9));
    const outra = (await cdp.enviar('Target.createTarget', { url: 'about:blank' })).targetId;
    await cdp.enviar('Target.activateTarget', { targetId: outra });
    await esperar(2500);
    const oculta = await aval('document.visibilityState').catch(() => '?');
    await cdp.enviar('Target.activateTarget', { targetId });
    checar(`o voo atravessa a troca de aba (visibilidade: ${oculta}) e a casa 9 fica coberta`, await esperarAte('c.cobertas.c[9] && !c._voando', 8000));
    await tocarNo(CASA(5));
    checar('depois de voltar, o toque ainda funciona', await esperarAte('c.cobertas.c[5] && !c._voando', 5000));
    await cdp.enviar('Target.closeTarget', { targetId: outra }).catch(() => {});
  } else checar('troca de aba: abriu a partida', false);

  // =========================================================== G. VAZAMENTO
  console.log('\nG. Vazamento: 10 recomeços seguidos');
  if (await abrirPartida(1)) {
    const medir = () => aval(`import('./engine/core/Tween.js').then((m) => { const c = window.jogo.cena;
      let ouvintes = 0; for (const s of window.jogo.input?._ouvintes?.values?.() ?? c.input?._ouvintes?.values?.() ?? []) ouvintes += s.size;
      return { tweens: m.Tween._ativos.size, ouvintes, pecas: document.querySelectorAll('canvas').length }; })`);
    const m1 = await medir();
    for (let i = 0; i < 10; i++) {
      await jg(`${RAPIDO} c.dadosDeTeste = [[5, 4]]; return 1;`);
      await tocarNo('c.dados');
      await esperarAte("c.fase === 'cobrir'", 3000);
      await tocarNo(CASA(9));
      await esperar(50);
      await jg("c.irPara('jogando', { nivel: c.nivel }); return 1;");
      await esperarAte("c.fase === 'dado' && c.rodada === 1", 4000);
    }
    await esperar(400);
    const m2 = await medir();
    checar(`10 recomeços (com peças no ar): animações ativas ${m1.tweens} → ${m2.tweens}, ouvintes do Input ${m1.ouvintes} → ${m2.ouvintes}, canvas ${m1.pecas} → ${m2.pecas}`,
      m2.tweens <= m1.tweens + 2 && m2.ouvintes <= m1.ouvintes && m2.pecas === m1.pecas, JSON.stringify({ m1, m2 }));
  } else checar('vazamento: abriu a partida', false);

  const guarda = avisos.filter((x) => /watchdog|cão de guarda|travad|resgat/i.test(x));
  checar('em todo o teste: nenhum erro de JavaScript', erros.length === 0, erros.slice(0, 4).join(' | '));
  checar('em todo o teste: o Watchdog não disparou', guarda.length === 0, guarda.slice(0, 3).join(' | '));
} catch (err) {
  falharam++;
  problemas.push(`o teste quebrou: ${err.stack ?? err}`);
  console.error(err);
  if (erros.length) console.error('Erros da página:\n  ' + erros.slice(0, 8).join('\n  '));
} finally {
  try { chrome.kill(); } catch { /* já fechado */ }
  await esperar(400);
  await rm(perfil, { recursive: true, force: true }).catch(() => {});
}

console.log(`\n${'='.repeat(56)}\n${passaram} passaram, ${falharam} falharam  (${Math.round((Date.now() - t0Geral) / 1000)} s)`);
if (notas.length) { console.log('\nNotas:'); for (const n of notas) console.log(`  · ${n}`); }
if (falharam) {
  console.log('\nO que falhou:');
  for (const p of problemas) console.log(`  · ${String(p).slice(0, 900)}`);
  process.exit(1);
}
console.log('Capturas em .capturas/cubra-nove-carga/');
