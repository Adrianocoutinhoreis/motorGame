#!/usr/bin/env node
/**
 * teste-caos-cubra-nove.mjs — a 2ª rodada de caça a erros no Cubra Nove, com gesto real. Ataca o que o
 * `teste-carga-cubra-nove.mjs` não toca (lá os tempos são acelerados e cada gesto espera a cena assentar):
 *
 *   H. TEMPO REAL: partidas inteiras nos três níveis com os tempos de verdade e uma criança IMPACIENTE,
 *      que toca nas casas, nos dados, no PRONTO e arrasta do monte enquanto os dados rolam, o elogio
 *      aparece, o computador joga e o retorno da conferência está na tela. Espiões na cena registram cada
 *      troca de fase e cada mudança de `erros`: só valem as trocas do grafo da partida, e erro só conta na
 *      fase 'cobrir'. As esperas reais (elogio, a vez que passa, o retorno) são medidas.
 *   I. TOQUE COM VÁRIOS DEDOS: o 2º dedo numa casa ERRADA e no PRONTO durante o arrasto, o sistema
 *      cancelando o toque (touchCancel) no meio do arrasto, dois dedos tocando duas casas certas juntos.
 *   J. REDIMENSIONAR NO MEIO: a janela muda com a peça no dedo (e o arrasto termina na casa certa da tela
 *      nova), 12 redimensionamentos durante o voo do computador, e o celular girando (em pé ⇄ deitado)
 *      no meio de um arrasto por toque.
 *   K. MACACO: toques e arrastos aleatórios (mouse e toque) por todas as telas — menu, níveis, tutorial,
 *      partida, pausa, ajuda, resultado — com a janela mudando de tamanho. Nada pode quebrar, o Watchdog
 *      não pode disparar e nenhuma fase "ocupada" pode ficar parada.
 *   L. MEMÓRIA: 12 partidas seguidas pelo JOGAR DE NOVO do resultado: o heap (depois do coletor de lixo),
 *      as animações vivas, o número de canvas e UMA mensagem ao AVA por partida.
 *
 * Precisa de `node tools/serve.mjs 8099` rodando.
 *   node tools/teste-caos-cubra-nove.mjs [porta] [segundosDeMacaco]
 */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = Number(process.argv[2]) || 8099;
const MACACO_S = Number(process.argv[3]) || 150;
/** `SO=IJ node tools/teste-caos-cubra-nove.mjs` roda só as seções pedidas (H, I, J, K, L, M; H inclui a auditada). */
const roda = (sec) => !process.env.SO || process.env.SO.toUpperCase().includes(sec);
const PORTA_CDP = 9384;
const SAIDA = path.join(RAIZ, '.capturas', 'cubra-nove-caos');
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
const entre = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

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
  else { falharam++; problemas.push(`${nome} — ${det}`); console.log(`  FALHOU  ${nome}\n          ${String(det).slice(0, 700)}`); }
};
const nota = (t) => { notas.push(t); console.log(`  nota ${t}`); };

/** O grafo da partida: de cada fase, para onde ela pode ir. */
const GRAFO = {
  dado: ['rolando'],
  rolando: ['cobrir', 'cpu'],
  cobrir: ['demonstrando', 'fimVez', 'fim'],
  demonstrando: ['cobrir'],
  fimVez: ['cpu'],
  cpu: ['rolando', 'conferir', 'fim'],
  conferir: ['retorno'],
  retorno: ['dado', 'fim'],
  fim: [],
};
const OCUPADAS = ['rolando', 'demonstrando', 'fimVez', 'cpu', 'retorno'];

const navegador = NAVEGADORES.find((c) => existsSync(c));
if (!navegador) { console.error('nenhum Chrome/Edge encontrado'); process.exit(2); }
mkdirSync(SAIDA, { recursive: true });
const perfil = path.join(os.tmpdir(), `cubra-nove-caos-${Date.now()}`);
const chrome = spawn(navegador, [
  '--headless=new', `--remote-debugging-port=${PORTA_CDP}`, `--user-data-dir=${perfil}`,
  '--no-first-run', '--disable-gpu', '--mute-audio', '--window-size=1280,860', '--autoplay-policy=no-user-gesture-required',
  '--js-flags=--expose-gc',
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
      if (m.params.type === 'error') erros.push(`console.error: ${txt.slice(0, 220)}`);
      else if (m.params.type === 'warning') avisos.push(txt.slice(0, 220));
    }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') erros.push(`log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`.slice(0, 220));
    if (m.method === 'Runtime.exceptionThrown') erros.push(`EXCECAO: ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception?.description ?? ''}`.slice(0, 260));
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
  const toque = (type, pts) => cdp.enviar('Input.dispatchTouchEvent', { type, touchPoints: pts.map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 2, radiusY: 2, force: 1 })) }, s);
  const tocarTela = async (c, pausa = 60) => {
    await mouse('mousePressed', c, { buttons: 1 });
    await esperar(25);
    await mouse('mouseReleased', c, { buttons: 0 });
    await esperar(pausa);
  };
  const tocarLogico = async (lx, ly, pausa = 70) => tocarTela(await paraTela(lx, ly), pausa);
  const centro = (busca) => jg(`const no = (${busca}); if (!no) return null;
    const p = no.localParaGlobal((no.largura ?? 0) / 2, (no.altura ?? 0) / 2); return { x: p.x, y: p.y };`);
  const tocarNo = async (busca, pausa) => {
    await garantir();
    const c = await centro(busca);
    if (!c) return false;
    await tocarLogico(c.x, c.y, pausa);
    return true;
  };
  const arrastarTela = async (a, b, passos = 6, pausaPasso = 12) => {
    await mouse('mousePressed', a, { buttons: 1 });
    await esperar(20);
    for (let k = 1; k <= passos; k++) {
      await mouse('mouseMoved', { x: Math.round(a.x + (b.x - a.x) * k / passos), y: Math.round(a.y + (b.y - a.y) * k / passos) }, { buttons: 1 });
      await esperar(pausaPasso);
    }
    await mouse('mouseReleased', b, { buttons: 0 });
    await esperar(60);
  };
  const arrastar = async (de, para, passos) => arrastarTela(await paraTela(de.x, de.y), await paraTela(para.x, para.y), passos);
  const CASA = (v) => `c.fileiraC.casas[${v}]`;
  const soltarNaCasa = async (v) => { const p = await centro(CASA(v)); return { x: p.x, y: p.y + 24 }; };
  const BTN = (re) => `window.__achar(c, (n) => typeof n.rotulo === 'string' && ${re}.test(n.rotulo) && n.visivelMundo)`;
  const RAPIDO = `Object.assign(c.regras, { rolarMs: 60, vooMs: 60, cpuEsperaMs: 60, demonstraMs: 60, esperaFimVezMs: 300, esperaPerdeuMs: 150, esperaRetornoMs: 150 });`;
  /**
   * Espiões na cena: cada troca de fase (`c.__log`), cada mudança de `erros` fora da fase 'cobrir'
   * (`c.__errosFora`), cada casa aplicada fora dela (`c.__aplicarFora`) e a mensagem do resultado.
   */
  const ESPIAR = `
    let fase = c.fase; let errosV = c.erros; c.__log = []; c.__errosFora = []; c.__aplicarFora = [];
    Object.defineProperty(c, 'fase', { configurable: true, get: () => fase, set: (x) => { if (x !== fase) c.__log.push({ de: fase, para: x, t: performance.now() }); fase = x; } });
    Object.defineProperty(c, 'erros', { configurable: true, get: () => errosV, set: (x) => { if (fase !== 'cobrir') c.__errosFora.push({ fase, de: errosV, para: x }); errosV = x; } });
    const ap = c._aplicar.bind(c); c._aplicar = (v, r) => { if (fase !== 'cobrir') c.__aplicarFora.push({ fase, v, r }); return ap(v, r); };
    window.__fim = null; const ir = c.irPara.bind(c); c.irPara = (n, d) => { if (n === 'resultado') window.__fim = d?.resultado ?? null; return ir(n, d); };`;
  const cena = () => jg('return c.constructor.name;').catch(() => '?');
  const tamanho = async (w, h, mobile) => {
    await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile }, s);
    await cdp.enviar('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 }, s);
  };

  const abrirPartida = async (nivel, { rapido = true } = {}) => {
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
    await jg(`${rapido ? RAPIDO : ''} ${ESPIAR} return 1;`);
    return true;
  };
  /** As trocas de fase fora do grafo, os erros e as casas fora da fase 'cobrir'. */
  const auditar = () => jg(`const G = ${JSON.stringify(GRAFO)};
    return { ruins: c.__log.filter((x) => !(G[x.de] || []).includes(x.para)).map((x) => x.de + '→' + x.para),
      errosFora: c.__errosFora, aplicarFora: c.__aplicarFora, log: c.__log.map((x) => ({ de: x.de, para: x.para, t: Math.round(x.t) })) };`);

  // =========================================================== H. TEMPO REAL
  console.log('\nH. Tempo real, com uma criança impaciente tocando em tudo fora da vez');
  const duracoes = { fimVez: [], retorno: [], perdeu: [] };
  for (const nivel of roda('H') ? [1, 2, 3] : []) {
    const antes = erros.length;
    if (!(await abrirPartida(nivel, { rapido: false }))) { checar(`tempo real, nível ${nivel}: abriu`, false, await cena()); continue; }
    const t0 = Date.now();
    let impacientes = 0;
    let gestos = 0;
    const alvosFora = async () => {
      // Um gesto qualquer na hora errada: casa, dados, o lugar do PRONTO, os botões da conferência, ou um arrasto do monte.
      const g = um(['casa', 'casa', 'dados', 'centro', 'monte', 'esquerda', 'direita']);
      impacientes++;
      if (g === 'casa') await tocarNo(CASA(entre(1, 9)), 20);
      else if (g === 'dados') await tocarNo('c.dados', 20);
      else if (g === 'centro') await tocarLogico(640, 405 + entre(-60, 60), 20);
      else if (g === 'esquerda') await tocarLogico(493, 450, 20);
      else if (g === 'direita') await tocarLogico(787, 450, 20);
      else await arrastar(await centro('c.monte'), await soltarNaCasa(entre(1, 9)), 4);
    };
    for (const prazo = Date.now() + 360000; Date.now() < prazo;) {
      const st = await jg(`if (c.constructor.name !== 'GameScene') return { cena: c.constructor.name };
        return { cena: 'GameScene', fase: c.fase, alvos: c.vez && c.fase === 'cobrir' ? c._alvos() : [], esquecido: c.vez?.esquecido ?? null,
          cobertas: c.cobertas.c.map((x, i) => (x ? i : 0)).filter(Boolean), voando: c._voando };`).catch(() => ({ cena: '?' }));
      if (st.cena === 'ResultScreen') break;
      if (st.cena !== 'GameScene') { await esperar(100); continue; }
      if (OCUPADAS.includes(st.fase)) {
        if (sorte(0.55)) await alvosFora(); else await esperar(entre(60, 260));
        continue;
      }
      if (st.fase === 'dado') { await esperar(entre(150, 1200)); await tocarNo('c.dados'); gestos++; continue; }
      if (st.fase === 'cobrir') {
        if (st.voando) { if (sorte(0.6)) await alvosFora(); continue; }
        await esperar(entre(120, 900));
        const livres = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => !st.alvos.includes(x) && !st.cobertas.includes(x));
        gestos++;
        if (!st.alvos.length) { await tocarNo('c.botaoPronto'); continue; }
        if (sorte(0.12) && livres.length) await tocarNo(CASA(um(livres)));
        else if (sorte(0.12)) await tocarNo('c.botaoPronto');
        else if (sorte(0.5)) await arrastar(await centro('c.monte'), await soltarNaCasa(um(st.alvos)), entre(3, 9));
        else await tocarNo(CASA(um(st.alvos)));
        continue;
      }
      if (st.fase === 'conferir') {
        await esperar(entre(200, 1500));
        const certo = sorte(0.75);
        const faltou = certo ? st.esquecido !== null : st.esquecido === null;
        // Toque DUPLO de vez em quando: a conferência só pode contar uma vez.
        await tocarNo(faltou ? 'c.botaoFaltou' : 'c.botaoTudo', 15);
        if (sorte(0.3)) await tocarNo(faltou ? 'c.botaoTudo' : 'c.botaoFaltou', 15);
        gestos++;
        continue;
      }
      await esperar(80);
    }
    const seg = Math.round((Date.now() - t0) / 1000);
    const fimOk = (await cena()) === 'ResultScreen';
    const r = await aval('window.__fim');
    checar(`tempo real, nível ${nivel}: a partida termina (${seg}s, ${gestos} gestos, ${impacientes} toques impacientes)`, fimOk && !!r, JSON.stringify({ cena: await cena(), r }));
    if (r) {
      const ex = r.extras ?? {};
      checar(`tempo real, nível ${nivel}: a mensagem do AVA é coerente (acertos pela RE-02, conferências ≤ rodadas)`,
        r.acertos === (r.vitoria ? Math.max(0, ex.cobertasCrianca - r.erros) : ex.cobertasCrianca)
        && r.erros === ex.toquesErrados + ex.prontoCedo && ex.conferencias <= ex.rodadas && ex.conferenciasCertas <= ex.conferencias,
        JSON.stringify(r));
    }
    checar(`tempo real, nível ${nivel}: nenhum erro de JavaScript`, erros.length === antes, erros.slice(antes, antes + 3).join(' | '));
  }

  // Em tempo real, auditando ao vivo (a cena da partida some ao ir para o resultado: o log é lido a cada passo).
  console.log('\nH2. Tempo real auditado: cada troca de fase e cada erro, ao vivo');
  for (const nivel of roda('H') ? [1, 3] : []) {
    if (!(await abrirPartida(nivel, { rapido: false }))) { checar(`auditada, nível ${nivel}: abriu`, false); continue; }
    let ultimo = null;
    let parada = { chave: '', desde: Date.now() };
    let presa = null;
    for (const prazo = Date.now() + 360000; Date.now() < prazo;) {
      const st = await jg(`if (c.constructor.name !== 'GameScene') return { cena: c.constructor.name };
        return { cena: 'GameScene', fase: c.fase, alvos: c.vez && c.fase === 'cobrir' ? c._alvos() : [], esquecido: c.vez?.esquecido ?? null,
          voando: c._voando, chave: c.fase + c.cobertas.p.join() + c.cobertas.c.join() + c.rodada + c.camadaPecas.filhos.length };`).catch(() => ({ cena: '?' }));
      if (st.cena !== 'GameScene') break;
      ultimo = await auditar().catch(() => ultimo);
      if (st.chave !== parada.chave) parada = { chave: st.chave, desde: Date.now() };
      else if (OCUPADAS.includes(st.fase) && Date.now() - parada.desde > 15000) { presa = st; break; }
      if (OCUPADAS.includes(st.fase) || st.voando) {
        if (sorte(0.6)) {
          const g = um(['casa', 'dados', 'centro', 'monte']);
          if (g === 'casa') await tocarNo(CASA(entre(1, 9)), 20);
          else if (g === 'dados') await tocarNo('c.dados', 20);
          else if (g === 'centro') await tocarLogico(640, 405 + entre(-60, 60), 20);
          else await arrastar(await centro('c.monte'), await soltarNaCasa(entre(1, 9)), 4);
        } else await esperar(entre(60, 200));
        continue;
      }
      if (st.fase === 'dado') { await esperar(entre(100, 700)); await tocarNo('c.dados'); continue; }
      if (st.fase === 'cobrir') {
        await esperar(entre(100, 600));
        if (!st.alvos.length || sorte(0.15)) await tocarNo('c.botaoPronto');
        else if (sorte(0.15)) await tocarNo(CASA(entre(1, 9)));
        else await tocarNo(CASA(um(st.alvos)));
        continue;
      }
      if (st.fase === 'conferir') { await esperar(entre(200, 900)); await tocarNo(sorte(0.5) ? 'c.botaoFaltou' : 'c.botaoTudo', 15); continue; }
      await esperar(60);
    }
    checar(`auditada, nível ${nivel}: nenhuma fase ocupada parada por mais de 15 s`, !presa, JSON.stringify(presa));
    checar(`auditada, nível ${nivel}: a partida chegou ao resultado`, await esperarAte("c.constructor.name === 'ResultScreen'", 8000), await cena());
    if (ultimo) {
      checar(`auditada, nível ${nivel}: ${ultimo.log.length} trocas de fase, todas dentro do grafo da partida`, ultimo.ruins.length === 0, ultimo.ruins.join(', '));
      checar(`auditada, nível ${nivel}: erro só conta na fase 'cobrir' (toques impacientes não viram erro)`, ultimo.errosFora.length === 0, JSON.stringify(ultimo.errosFora));
      checar(`auditada, nível ${nivel}: nenhuma casa aplicada fora da fase 'cobrir'`, ultimo.aplicarFora.length === 0, JSON.stringify(ultimo.aplicarFora));
      const L = ultimo.log;
      for (let i = 0; i < L.length - 1; i++) {
        const d = L[i + 1].t - L[i].t;
        if (L[i].para === 'fimVez' && L[i + 1].para === 'cpu') (L[i].de === 'cobrir' ? duracoes.fimVez : duracoes.perdeu).push(d);
        if (L[i].para === 'retorno') duracoes.retorno.push(d);
      }
    } else checar(`auditada, nível ${nivel}: auditoria lida`, false);
  }
  const faixa = (xs) => (xs.length ? `${Math.min(...xs)}–${Math.max(...xs)} ms (${xs.length}×)` : 'nenhuma');
  if (roda('H')) nota(`esperas medidas em tempo real: elogio/vez que passa → computador ${faixa([...duracoes.fimVez, ...duracoes.perdeu])}; retorno da conferência → próxima rodada ${faixa(duracoes.retorno)}`);
  const esperas = [...duracoes.fimVez, ...duracoes.perdeu, ...duracoes.retorno];
  if (roda('H')) checar('as esperas reais ficam perto do configurado (1,9 s / 2,6 s, folga de 0,6 s) — nenhum toque impaciente as encurta',
    esperas.every((d) => d >= 1800) && duracoes.retorno.every((d) => d >= 2500 && d <= 3300), faixa(esperas));

  // =========================================================== I. VÁRIOS DEDOS
  console.log('\nI. Toque com vários dedos');
  await tamanho(1024, 768, true);
  if (roda('I') && await abrirPartida(1)) {
    const t = (p, id) => ({ x: p.x, y: p.y, id });
    // I-1: o 2º dedo numa casa ERRADA (os dados 5 e 4 dão 4, 5 e 9; o 7 é errado) durante o arrasto.
    await jg('c.dadosDeTeste = [[5, 4]]; return 1;');
    await tocarNo('c.dados');
    await esperarAte("c.fase === 'cobrir'", 4000);
    const m = await paraTela(...Object.values(await centro('c.monte')));
    const meio = await paraTela(640, 500);
    const sete = await paraTela(...Object.values(await centro(CASA(7))));
    const nove = await paraTela(...Object.values(await soltarNaCasa(9)));
    const pronto = await paraTela(...Object.values(await centro('c.botaoPronto')));
    await toque('touchStart', [t(m, 1)]); await esperar(50);
    await toque('touchMove', [t(meio, 1)]); await esperar(50);
    await toque('touchStart', [t(meio, 1), t(sete, 2)]); await esperar(50);
    await toque('touchEnd', [t(sete, 2)]); await esperar(60);
    await toque('touchStart', [t(meio, 1), t(pronto, 3)]); await esperar(50);
    await toque('touchEnd', [t(pronto, 3)]); await esperar(60);
    const meioDoGesto = await jg('return { arrasto: !!c._arrasto, erros: c.erros, fase: c.fase, grau: c.vez.dicaGrau };');
    checar('2º dedo na casa ERRADA e 3º no PRONTO durante o arrasto: ignorados (nenhum erro, a peça continua no dedo)',
      meioDoGesto.arrasto && meioDoGesto.erros === 0 && meioDoGesto.grau === 0 && meioDoGesto.fase === 'cobrir', JSON.stringify(meioDoGesto));
    await toque('touchMove', [t(nove, 1)]); await esperar(50);
    await toque('touchEnd', [t(nove, 1)]);
    checar('o 1º dedo solta na casa 9: coberta, sem erro', await esperarAte('c.cobertas.c[9] && !c._voando && !c._arrasto && c.erros === 0', 3000),
      JSON.stringify(await jg('return { c9: c.cobertas.c[9], erros: c.erros, arrasto: !!c._arrasto };')));
    // I-2: o sistema cancela o toque no meio do arrasto (uma notificação, o gesto do sistema).
    await toque('touchStart', [t(m, 4)]); await esperar(50);
    await toque('touchMove', [t(meio, 4)]); await esperar(50);
    const pegou = await jg('return !!c._arrasto;');
    await toque('touchCancel', []); await esperar(400);
    const cancelado = await jg('return { arrasto: !!c._arrasto, pecas: c.camadaPecas.filhos.length, cob: c.cobertas.c.filter(Boolean).length, erros: c.erros };');
    checar('touchCancel no meio do arrasto: a peça volta ao monte e some, nada coberto, nenhum erro',
      pegou && !cancelado.arrasto && cancelado.pecas === 0 && cancelado.cob === 1 && cancelado.erros === 0, JSON.stringify({ pegou, cancelado }));
    const cinco = await paraTela(...Object.values(await centro(CASA(5))));
    await toque('touchStart', [t(cinco, 5)]); await esperar(40);
    await toque('touchEnd', [t(cinco, 5)]);
    checar('depois do cancelamento, um toque novo funciona (casa 5 coberta)', await esperarAte('c.cobertas.c[5] && !c._voando', 3000));
    // I-3: dois dedos juntos em duas casas: só o primeiro vale (o 4 cobre; nada de dois voos, nada de erro).
    const quatro = await paraTela(...Object.values(await centro(CASA(4))));
    const um1 = await paraTela(...Object.values(await centro(CASA(1))));
    await aval(`window.__pevI = []; for (const tp of ['pointerdown', 'pointerup', 'pointercancel']) window.addEventListener(tp, (e) => window.__pevI.push(tp.slice(7) + ':' + e.pointerId + ':' + e.isPrimary), true); true`);
    await toque('touchStart', [t(quatro, 6)]);
    await toque('touchStart', [t(quatro, 6), t(um1, 7)]); await esperar(30);
    await toque('touchEnd', [t(um1, 7)]);
    await toque('touchEnd', [t(quatro, 6)]);
    await esperarAte('!c._voando', 3000);
    const dois = await jg('return { c4: c.cobertas.c[4], c1: c.cobertas.c[1], erros: c.erros, pecas: c.camadaPecas.filhos.length, voando: c._voando };');
    checar('dois dedos ao mesmo tempo no 4 (certo) e no 1 (errado): só o 1º dedo conta — o 4 coberto, nenhum erro',
      dois.c4 && !dois.c1 && dois.erros === 0 && dois.pecas === 0 && !dois.voando, JSON.stringify(dois));
    // I-4: arrasto de mouse solto FORA da janela.
    await tamanho(1280, 860, false);
    await jg(`c.cobertas.c = c.cobertas.c.map(() => false); for (let v = 1; v <= 9; v++) c.fileiraC.casas[v].coberta = false; c.vez.cobertasVez = []; return 1;`);
    const m2 = await paraTela(...Object.values(await centro('c.monte')));
    await mouse('mousePressed', m2, { buttons: 1 });
    await mouse('mouseMoved', { x: 1270, y: 850 }, { buttons: 1 });
    await mouse('mouseMoved', { x: 1400, y: 950 }, { buttons: 1 }).catch(() => {});
    await mouse('mouseReleased', { x: 1400, y: 950 }, { buttons: 0 }).catch(() => {});
    await esperar(400);
    const fora = await jg('return { arrasto: !!c._arrasto, pecas: c.camadaPecas.filhos.length, cob: c.cobertas.c.filter(Boolean).length, erros: c.erros, press: j.input.pressionado };');
    checar('arrasto de mouse solto fora da janela: a peça volta, nada coberto, o Input não fica "apertado"',
      !fora.arrasto && fora.pecas === 0 && fora.cob === 0 && fora.erros === 0 && !fora.press, JSON.stringify(fora));
  } else if (roda('I')) checar('vários dedos: abriu a partida', false);

  // =========================================================== J. REDIMENSIONAR
  console.log('\nJ. Redimensionar e girar no meio do gesto');
  await tamanho(1280, 860, false);
  if (roda('J') && await abrirPartida(2)) {
    await jg('c.dadosDeTeste = [[5, 4], [3, 2]]; c.esqueceDeTeste = false; return 1;');
    await tocarNo('c.dados');
    await esperarAte("c.fase === 'cobrir'", 4000);
    // J-1: a janela muda com a peça no dedo; o resto do arrasto usa a tela NOVA.
    const a = await paraTela(...Object.values(await centro('c.monte')));
    await mouse('mousePressed', a, { buttons: 1 });
    await mouse('mouseMoved', { x: a.x - 60, y: a.y + 20 }, { buttons: 1 });
    await tamanho(900, 640, false);
    await esperar(250);
    const alvo = await paraTela(...Object.values(await soltarNaCasa(9)));
    for (let k = 1; k <= 6; k++) await mouse('mouseMoved', { x: Math.round(a.x + (alvo.x - a.x) * k / 6), y: Math.round(a.y + (alvo.y - a.y) * k / 6) }, { buttons: 1 });
    await mouse('mouseReleased', alvo, { buttons: 0 });
    checar('a janela encolhe com a peça no dedo: o arrasto termina na casa 9 da tela nova, sem erro',
      await esperarAte('c.cobertas.c[9] && !c._voando && c.erros === 0', 3000), JSON.stringify(await jg('return { cob: c.cobertas.c.map((x, i) => x ? i : 0).filter(Boolean), erros: c.erros };')));
    for (const v2 of [1, 4, 5]) { await tocarNo(CASA(v2)); await esperarAte('!c._voando', 3000); }
    await tocarNo('c.botaoPronto');
    // J-2: 12 redimensionamentos durante o voo do computador.
    await esperarAte("c.fase === 'cpu' && c._voando", 8000);
    const antes = erros.length;
    const TAMS = [[1280, 860], [700, 500], [1600, 900], [820, 1180], [1024, 600], [500, 900]];
    for (let i = 0; i < 12; i++) { const [w, h] = TAMS[i % TAMS.length]; await tamanho(w, h, false); await esperar(70); }
    await tamanho(1280, 860, false);
    checar('12 redimensionamentos com o computador jogando: ele termina e pede a conferência, sem erro',
      await esperarAte("c.fase === 'conferir'", 10000) && erros.length === antes, erros.slice(antes, antes + 3).join(' | ') || await cena());
    const geo = await jg('const st = j.stage; const r = st.canvas.getBoundingClientRect(); return { cabe: r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.top >= -1, escala: st.escala };');
    checar('depois da rajada de tamanhos, o palco cabe na janela final', geo.cabe, JSON.stringify(geo));
    await tocarNo('c.botaoTudo');
    // J-3: o celular gira no meio de um arrasto por toque.
    await esperarAte("c.fase === 'dado'", 8000);
    await tamanho(390, 844, true);
    await esperar(300);
    await jg('c.dadosDeTeste = [[2, 2]]; return 1;');
    const giro1 = await jg('return j.stage.giro;');
    await tocarNo('c.dados');
    await esperarAte("c.fase === 'cobrir'", 4000);
    const t = (p) => ({ x: p.x, y: p.y, id: 11 });
    const ma = await paraTela(...Object.values(await centro('c.monte')));
    await aval(`window.__pevJ = []; for (const tp of ['pointerdown', 'pointerup', 'pointercancel']) window.addEventListener(tp, (e) => window.__pevJ.push(tp.slice(7) + ':' + e.pointerId + '@' + Math.round(performance.now() % 100000)), true); true`);
    await toque('touchStart', [t(ma)]); await esperar(50);
    await toque('touchMove', [t({ x: ma.x + 10, y: ma.y + 10 })]); await esperar(50);
    await tamanho(844, 390, true);
    await esperar(300);
    const giro2 = await jg('return j.stage.giro;');
    // Os dados 2 e 2 dão 2 e 4; o 4 já foi coberto no J-1, então o alvo é o 2.
    const quatro = await paraTela(...Object.values(await soltarNaCasa(2)));
    await toque('touchMove', [t(quatro)]); await esperar(50);
    await toque('touchEnd', [t(quatro)]);
    const linha = [];
    for (const ms of [0, 200, 500, 1000]) {
      await esperar(ms ? ms - [0, 0, 200, 500][[0, 200, 500, 1000].indexOf(ms)] : 0);
      linha.push(`${ms}ms: ${JSON.stringify(await jg('return { pecas: c.camadaPecas.filhos.map((p) => Math.round(p.x) + "," + Math.round(p.y)), voando: c._voando, c4: c.cobertas.c[2] };'))}`);
    }
    await esperarAte('!c._voando && !c._arrasto && c.camadaPecas.filhos.length === 0', 3000);
    const gir = await jg('return { c4: c.cobertas.c[2], erros: c.erros, pecas: c.camadaPecas.filhos.length, arrasto: !!c._arrasto, press: j.input.pressionado };');
    gir.ponteiro = await aval('window.__pevJ ?? []');
    gir.linha = linha;
    checar(`o celular gira no meio do arrasto (giro ${giro1}° → ${giro2}°): a peça cai na casa 2 da tela girada, ou volta ao monte — nunca numa casa errada, nunca presa`,
      gir.erros === 0 && gir.pecas === 0 && !gir.arrasto && !gir.press && (gir.c4 || gir.ponteiro.some((x) => x.startsWith('cancel'))), JSON.stringify(gir));
    if (process.env.SO) nota(`giro: ponteiro ${gir.ponteiro.join(' ')} · ${gir.linha.join(' · ')}`);
    if (!gir.c4) nota('girar o celular no meio do arrasto: a peça voltou ao monte em vez de cair na casa (aceitável; o navegador costuma cancelar o toque ao girar)');
    await tamanho(1280, 860, false);
  } else if (roda('J')) checar('redimensionar: abriu a partida', false);

  // =========================================================== K. MACACO
  console.log(`\nK. Macaco: ${MACACO_S} s de toques e arrastos aleatórios por todas as telas`);
  if (roda('K')) {
    await tamanho(1280, 860, false);
    await cdp.enviar('Page.navigate', { url: JOGO_URL }, s);
    await esperarAte("c && c.constructor.name === 'MenuScreen'", 15000);
    const antes = erros.length;
    const avAntes = avisos.length;
    const TAMS = [[1280, 860, false], [1024, 768, true], [390, 844, true], [844, 390, true], [1920, 1080, false]];
    const visitas = {};
    const fases = {};
    let parada = { chave: '', desde: Date.now() };
    let telaDesde = { nome: '', t: Date.now() };
    let presa = null;
    let gestos = 0;
    let tMax = 0;
    let proxTam = Date.now() + 15000;
    let touch = false;
    let W = 1280; let H = 860;
    const fimMacaco = Date.now() + MACACO_S * 1000;
    let ultimaAmostra = 0;
    while (Date.now() < fimMacaco) {
      if (Date.now() > proxTam) {
        const [w, h, mob] = um(TAMS);
        await tamanho(w, h, mob);
        W = w; H = h; touch = mob;
        proxTam = Date.now() + entre(10000, 20000);
      }
      if (Date.now() - ultimaAmostra > 700) {
        ultimaAmostra = Date.now();
        const st = await aval(`import('./engine/core/Tween.js').then((m) => { const c = window.jogo.cena; const n = c?.constructor?.name ?? '?';
          return { n, fase: c?.fase ?? null, pausada: !!c?.pausada, tw: m.Tween._ativos.size, canvas: document.querySelectorAll('canvas').length,
            chave: n + (c?.fase ?? '') + (c?.cobertas ? c.cobertas.p.join() + c.cobertas.c.join() + c.rodada + c.camadaPecas.filhos.length + c._voando : '') }; })`).catch(() => null);
        if (st) {
          visitas[st.n] = (visitas[st.n] ?? 0) + 1;
          if (st.fase) fases[st.fase] = (fases[st.fase] ?? 0) + 1;
          tMax = Math.max(tMax, st.tw);
          if (st.chave !== parada.chave) parada = { chave: st.chave, desde: Date.now() };
          else if (st.n === 'GameScene' && OCUPADAS.includes(st.fase) && !st.pausada && Date.now() - parada.desde > 15000) { presa = st; break; }
          if (st.canvas !== 1) { presa = { ...st, motivo: 'canvas' }; break; }
          if (st.n !== telaDesde.nome) telaDesde = { nome: st.n, t: Date.now() };
          // Para o macaco passar bastante tempo na partida: parado demais numa tela de navegação, ele "acha" o botão.
          if (Date.now() - telaDesde.t > 9000 && st.n !== 'GameScene') {
            await garantir();
            const b = st.n === 'MenuScreen' ? BTN('/^jogar$/i') : st.n === 'LevelSelectScreen' ? `window.__achar(c, (n) => n.nivel && n.nivel.id === ${entre(1, 3)})`
              : st.n === 'ResultScreen' ? BTN('/jogar de novo/i') : BTN('/^jogar$|voltar ao jogo/i');
            await tocarNo(b).catch(() => {});
            telaDesde.t = Date.now();
          }
          // Na pausa ou na ajuda por muito tempo: fecha.
          if (st.pausada && Date.now() - parada.desde > 6000) {
            await garantir();
            await (tocarNo(BTN('/^continuar$|voltar ao jogo/i')).then((ok) => ok || tocarNo("window.__achar(c, (n) => n.icone === 'fechar' && n.visivelMundo)"))).catch(() => {});
          }
        }
      }
      const p = { x: entre(0, W - 1), y: entre(0, H - 1) };
      const g = Math.random();
      gestos++;
      try {
        if (touch) {
          if (g < 0.7) { await toque('touchStart', [{ ...p, id: 1 }]); await esperar(entre(10, 120)); await toque('touchEnd', [{ ...p, id: 1 }]); }
          else if (g < 0.9) {
            const q = { x: entre(0, W - 1), y: entre(0, H - 1) };
            await toque('touchStart', [{ ...p, id: 1 }]);
            for (let k = 1; k <= 4; k++) { await toque('touchMove', [{ x: Math.round(p.x + (q.x - p.x) * k / 4), y: Math.round(p.y + (q.y - p.y) * k / 4), id: 1 }]); await esperar(15); }
            if (sorte(0.15)) await toque('touchCancel', []); else await toque('touchEnd', [{ ...q, id: 1 }]);
          } else {
            const q = { x: entre(0, W - 1), y: entre(0, H - 1) };
            await toque('touchStart', [{ ...p, id: 1 }]);
            await toque('touchStart', [{ ...p, id: 1 }, { ...q, id: 2 }]);
            await toque('touchEnd', [{ ...p, id: 1 }]);
            await toque('touchEnd', [{ ...q, id: 2 }]);
          }
        } else if (g < 0.75) await tocarTela(p, 0);
        else {
          const q = { x: entre(0, W - 1), y: entre(0, H - 1) };
          await arrastarTela(p, q, entre(2, 6), 8);
        }
      } catch (e) { erros.push(`gesto do macaco falhou no CDP: ${e.message}`); }
      await esperar(entre(20, 260));
    }
    // Tudo solto no fim: nenhum dedo nem botão "preso".
    await mouse('mouseReleased', { x: 5, y: 5 }, { buttons: 0 }).catch(() => {});
    const guarda = avisos.slice(avAntes).filter((x) => /watchdog|cão de guarda|travad|resgat/i.test(x));
    const incomum = avisos.slice(avAntes).filter((x) => /transição de estado incomum/i.test(x));
    nota(`macaco: ${gestos} gestos; amostras por tela ${JSON.stringify(visitas)}; por fase ${JSON.stringify(fases)}; no máximo ${tMax} animações vivas`);
    checar('macaco: nenhuma fase ocupada parada por mais de 15 s e um canvas só', !presa, JSON.stringify(presa));
    checar('macaco: nenhum erro de JavaScript', erros.length === antes, erros.slice(antes, antes + 4).join(' | '));
    checar('macaco: o Watchdog não disparou', guarda.length === 0, guarda.slice(0, 3).join(' | '));
    checar('macaco: nenhuma transição de estado incomum no motor', incomum.length === 0, incomum.slice(0, 3).join(' | '));
    checar('macaco: as animações vivas não crescem sem parar (menos de 400)', tMax < 400, String(tMax));
    checar('macaco: passou pela partida', (visitas.GameScene ?? 0) > 5, JSON.stringify(visitas));
    await captura('K-fim-do-macaco');
    if (presa) await captura('K-presa');
  }

  // =========================================================== L. MEMÓRIA
  console.log('\nL. Memória: 12 partidas seguidas pelo JOGAR DE NOVO');
  await tamanho(1280, 860, false);
  if (roda('L') && await abrirPartida(1)) {
    await aval(`window.__msgs = []; (() => { const a = window.jogo.ava; const e = a._enviar.bind(a); a._enviar = (m) => { window.__msgs.push(m); return e(m); }; })(); true`);
    const heap = async () => {
      await cdp.enviar('HeapProfiler.collectGarbage', {}, s).catch(() => {});
      await esperar(200);
      await cdp.enviar('HeapProfiler.collectGarbage', {}, s).catch(() => {});
      return Math.round((await cdp.enviar('Runtime.getHeapUsage', {}, s)).usedSize / 1024);
    };
    const medir = () => aval(`import('./engine/core/Tween.js').then((m) => ({ tweens: m.Tween._ativos.size, canvas: document.querySelectorAll('canvas').length, nos: (() => { let n = 0; const v = (x) => { n++; for (const f of x.filhos || []) v(f); }; v(window.jogo.stage.raiz); return n; })() }))`);
    const jogarRapido = async () => {
      await jg(`${RAPIDO} return 1;`);
      for (const prazo = Date.now() + 90000; Date.now() < prazo;) {
        const st = await jg(`if (c.constructor.name !== 'GameScene') return { cena: c.constructor.name };
          return { cena: 'GameScene', fase: c.fase, alvos: c.fase === 'cobrir' && c.vez ? c._alvos() : [], esquecido: c.vez?.esquecido ?? null, voando: c._voando };`);
        if (st.cena === 'ResultScreen') return true;
        if (st.cena !== 'GameScene') { await esperar(80); continue; }
        if (st.fase === 'dado') await tocarNo('c.dados', 30);
        else if (st.fase === 'cobrir' && !st.voando) { if (st.alvos.length) await tocarNo(CASA(st.alvos[0]), 30); else await tocarNo('c.botaoPronto', 30); }
        else if (st.fase === 'conferir') await tocarNo(st.esquecido !== null ? 'c.botaoFaltou' : 'c.botaoTudo', 30);
        else await esperar(40);
      }
      return false;
    };
    await jogarRapido();
    await esperarAte("c.constructor.name === 'ResultScreen'", 5000);
    await esperar(800);
    const h1 = await heap();
    const m1 = await medir();
    let completas = 1;
    for (let i = 0; i < 11; i++) {
      await garantir();
      await esperar(600);
      await tocarNo(BTN('/jogar de novo/i'));
      if (!(await esperarAte("c.constructor.name === 'GameScene' && c.fase === 'dado'", 6000))) { checar(`JOGAR DE NOVO ${i + 2}: abriu a partida`, false, await cena()); break; }
      if (await jogarRapido()) completas++;
      await esperarAte("c.constructor.name === 'ResultScreen'", 5000);
      await esperar(800);
    }
    const h2 = await heap();
    const m2 = await medir();
    const msgs = await aval('window.__msgs.filter((m) => m && m.type === "JOGO_CONCLUIDO").length');
    checar(`12 partidas pelo JOGAR DE NOVO: ${completas} completas, ${msgs} mensagens JOGO_CONCLUIDO ao AVA (uma por partida)`, completas === 12 && msgs === 12, JSON.stringify({ completas, msgs }));
    nota(`memória depois do coletor: ${h1} KB → ${h2} KB (${h2 - h1 >= 0 ? '+' : ''}${h2 - h1} KB em 11 partidas); nós na árvore ${m1.nos} → ${m2.nos}; animações ${m1.tweens} → ${m2.tweens}`);
    checar('memória: o heap não cresce mais de 3 MB em 11 partidas, e a árvore de nós e as animações voltam ao mesmo tamanho',
      h2 - h1 < 3072 && m2.nos === m1.nos && m2.tweens <= m1.tweens + 2 && m2.canvas === 1, JSON.stringify({ h1, h2, m1, m2 }));
  } else if (roda('L')) checar('memória: abriu a partida', false);

  // =========================================================== M. A VEZ QUE PASSA E O VENCEDOR
  // Médio e Difícil: perder a vez pelos 3 erros só tira os números que FALTAVAM naquela vez; as peças que a
  // criança já pôs ficam, e no fim da rodada vence quem tem mais casas cobertas (os erros não entram nessa
  // conta). Fácil: o 3º erro NÃO passa a vez — o jogo mostra onde as peças vão e ela mesma as põe.
  console.log('\nM. Os 3 erros: no Médio a vez passa sem tirar a vitória de quem tem mais peças; no Fácil o jogo mostra e ela põe');
  /**
   * Uma partida com os dados combinados, jogada por toque. `vezes[k]` é o que a criança faz na k-ésima vez:
   * `['c', v]` toca a casa v, `['p']` toca PRONTO. Acabado o roteiro da vez, se ela ainda é da criança, o
   * robô cobre o que falta e toca PRONTO. O computador nunca esquece.
   */
  const partidaRoteirizada = async (nivel, dados, vezes) => {
    if (!(await abrirPartida(nivel))) return { erro: 'não abriu' };
    // Espião das frases do centro: é por ele que se sabe que a vez passou ("TRÊS ERROS: A VEZ PASSA.").
    await jg(`c.dadosDeTeste = ${JSON.stringify(dados)}; c.regras.computadorEsquece = 0;
      c.__avisos = []; const av = c._avisar.bind(c); c._avisar = (t, x) => { c.__avisos.push((t || '') + ':' + (x || '')); return av(t, x); }; return 1;`);
    const porVez = [];
    let k = 0;
    const assentado = "!c._voando && c.fase !== 'demonstrando'";
    for (const prazo = Date.now() + 90000; Date.now() < prazo;) {
      const st = await jg(`if (c.constructor.name !== 'GameScene') return { cena: c.constructor.name };
        return { cena: 'GameScene', fase: c.fase, voando: c._voando };`);
      if (st.cena === 'ResultScreen') break;
      if (st.cena !== 'GameScene') { await esperar(60); continue; }
      if (st.fase === 'dado') await tocarNo('c.dados', 30);
      else if (st.fase === 'cobrir' && !st.voando) {
        const antes = await jg('return c.cobertas.c.filter(Boolean).length;');
        const dem0 = await jg('return c.stats.demonstracoes;');
        let depoisDoRoteiro = null;
        for (const [g, v2] of vezes[k] ?? []) {
          if ((await jg('return c.fase;')) !== 'cobrir') break;
          await tocarNo(g === 'c' ? CASA(v2) : 'c.botaoPronto', 30);
          await esperarAte(assentado, 6000);
        }
        if ((await jg('return c.fase;')) === 'cobrir') {
          depoisDoRoteiro = await jg(`return { indicadas: c.fileiraC.casas.filter(Boolean).filter((x) => x.indicada).map((x) => x.n), erros: c.erros };`);
          for (let i = 0; i < 12 && (await jg('return c.fase;')) === 'cobrir'; i++) {
            const alvos = await jg('return c._alvos();');
            await tocarNo(alvos.length ? CASA(alvos[0]) : 'c.botaoPronto', 30);
            await esperarAte(assentado, 6000);
          }
        }
        await esperarAte("c.fase !== 'cobrir'", 4000);
        porVez.push(await jg(`return { rodada: c.rodada, antes: ${antes}, depois: c.cobertas.c.filter(Boolean).length,
          perdeu: (c.__avisos || []).includes('erro:TRÊS ERROS: A VEZ PASSA.'), demonstrou: c.stats.demonstracoes - ${dem0},
          depoisDoRoteiro: ${JSON.stringify(depoisDoRoteiro)},
          fantasmas: c.fileiraC.casas.filter(Boolean).filter((x) => x.fantasma).map((x) => x.n) };`));
        await jg('c.__avisos = []; return 1;');
        k++;
      } else if (st.fase === 'conferir') await tocarNo('c.botaoTudo', 30);
      else await esperar(40);
    }
    return { porVez, r: await aval('window.__fim') };
  };
  if (roda('M')) {
    // M-1 (Médio): perde a vez DUAS vezes (casas erradas na 2ª rodada, PRONTO cedo na 3ª) e ainda vence, 6 × 3.
    //   R1 criança 5+4 → cobre 1, 4, 5, 9 (4)      computador 1+1 → 1, 2 (2)
    //   R2 criança 3+3 → cobre o 3, erra 7, 8, 2 → a vez passa sem o 6 (5)   computador 1+2 → 3 (3)
    //   R3 criança 6+2 → cobre o 2, PRONTO 3 vezes → a vez passa sem o 6 e o 8 (6)   computador 1+1 → nada (3)
    const m1 = await partidaRoteirizada(2, [[5, 4], [1, 1], [3, 3], [1, 2], [6, 2], [1, 1]],
      [[['c', 1], ['c', 4], ['c', 5], ['c', 9], ['p']], [['c', 3], ['c', 7], ['c', 8], ['c', 2]], [['c', 2], ['p'], ['p'], ['p']]]);
    const ex1 = m1.r?.extras ?? {};
    checar('M-1 (Médio): a vez passou 2 vezes, e as peças já postas FICARAM (4 → 5 → 6), com o fantasma no que faltou',
      m1.porVez?.length === 3 && m1.porVez[1].perdeu && m1.porVez[2].perdeu && m1.porVez[1].depois === 5 && m1.porVez[2].depois === 6
        && JSON.stringify(m1.porVez[1].fantasmas) === '[6]' && JSON.stringify(m1.porVez[2].fantasmas) === '[6,8]', JSON.stringify(m1.porVez));
    checar('M-1 (Médio): com 6 × 3 no fim da 3ª rodada, a CRIANÇA VENCE mesmo tendo perdido a vez 2 vezes',
      m1.r?.vitoria === true && ex1.cobertasCrianca === 6 && ex1.cobertasComputador === 3 && ex1.vezesPerdidas === 2 && ex1.rodadas === 3,
      JSON.stringify(m1.r && { v: m1.r.vitoria, a: m1.r.acertos, e: m1.r.erros, ex: ex1 }));
    if (m1.r) nota(`M-1: venceu 6 × 3 com ${m1.r.erros} erros → nota (acertos) ${m1.r.acertos} pela RE-02 (vitória = cobertas − erros, mínimo 0)`);

    // M-2 (Médio): perde a vez na ÚLTIMA rodada, ainda na frente: vence 6 × 4.
    //   R1 5+4 → 1, 4, 5, 9 (4) | 1+1 → 1, 2 (2);  R2 3+3 → 3, 6 (6) | 1+2 → 3 (3);  R3 6+1 → erra 2, 8, 2 → passa sem o 7 (6) | 2+2 → 4 (4)
    const m2 = await partidaRoteirizada(2, [[5, 4], [1, 1], [3, 3], [1, 2], [6, 1], [2, 2]],
      [[['c', 1], ['c', 4], ['c', 5], ['c', 9], ['p']], [['c', 3], ['c', 6], ['p']], [['c', 2], ['c', 8], ['c', 2]]]);
    const ex2 = m2.r?.extras ?? {};
    checar('M-2 (Médio): perde a vez na última rodada com 6 × 4: a criança vence ao fim da rodada (nota 6 − 3 erros = 3)',
      m2.porVez?.[2]?.perdeu && m2.r?.vitoria === true && ex2.cobertasCrianca === 6 && ex2.cobertasComputador === 4 && m2.r.acertos === 3,
      JSON.stringify({ porVez: m2.porVez, r: m2.r && { v: m2.r.vitoria, a: m2.r.acertos, e: m2.r.erros, c: ex2.cobertasCrianca, p: ex2.cobertasComputador } }));

    // M-3 (Médio, contraprova): perde a vez e o computador tem MAIS peças → o computador vence, 7 × 4.
    //   R1 1+1 → erra 5, 6, 7 → passa (0) | 5+4 → 1, 4, 5, 9 (4);  R2 1+2 → 1, 2, 3 (3) | 1+1 → 2 (5);  R3 2+2 → 4 (4) | 3+3 → 3, 6 (7)
    const m3 = await partidaRoteirizada(2, [[1, 1], [5, 4], [1, 2], [1, 1], [2, 2], [3, 3]],
      [[['c', 5], ['c', 6], ['c', 7]], [['c', 1], ['c', 2], ['c', 3], ['p']], [['c', 4], ['p']]]);
    const ex3 = m3.r?.extras ?? {};
    checar('M-3 (Médio, contraprova): perdeu a vez e o computador tem mais peças, 4 × 7 → o computador vence; a nota é das casas cobertas (4)',
      m3.porVez?.[0]?.perdeu && m3.r?.vitoria === false && ex3.cobertasCrianca === 4 && ex3.cobertasComputador === 7 && m3.r.acertos === 4,
      JSON.stringify({ porVez: m3.porVez, r: m3.r && { v: m3.r.vitoria, a: m3.r.acertos, c: ex3.cobertasCrianca, p: ex3.cobertasComputador } }));

    // M-4 (Fácil): 3 casas erradas NÃO passam a vez. Os dados 5+4 dão 4, 5 e 9: cobre o 4, erra 7, 8 e 1 →
    // o jogo mostra onde vão o 5 e o 9 (marcados em âmbar) e ela mesma os cobre.
    const m4 = await partidaRoteirizada(1, [[5, 4], [1, 1]], [[['c', 4], ['c', 7], ['c', 8], ['c', 1]]]);
    const v4 = m4.porVez?.[0] ?? {};
    checar('M-4 (Fácil): 3 casas erradas → a vez NÃO passa; o jogo mostra e marca as casas que faltam (5 e 9), nada coberto por ele',
      !v4.perdeu && v4.demonstrou === 1 && JSON.stringify(v4.depoisDoRoteiro?.indicadas) === '[5,9]' && v4.depoisDoRoteiro?.erros === 3 && v4.fantasmas?.length === 0,
      JSON.stringify(v4));
    checar('M-4 (Fácil): ela mesma cobre o 5 e o 9 e termina a vez com as 3 casas (4, 5, 9); nenhuma vez perdida na partida',
      v4.depois === 3 && m4.r && (m4.r.extras?.vezesPerdidas ?? -1) === 0 && m4.r.extras?.numerosPerdidos === 0, JSON.stringify({ v4, ex: m4.r?.extras }));

    // M-5 (Fácil): 3 PRONTOs cedo → a dica, a demonstração e, no 3º, a demonstração DE NOVO; a vez continua.
    const m5 = await partidaRoteirizada(1, [[6, 2], [1, 1]], [[['p'], ['p'], ['p']]]);
    const v5 = m5.porVez?.[0] ?? {};
    checar('M-5 (Fácil): 3 PRONTOs cedo → a vez NÃO passa: mostrou 2 vezes, e ela cobre o 2, o 6 e o 8 ela mesma',
      !v5.perdeu && v5.demonstrou === 2 && JSON.stringify(v5.depoisDoRoteiro?.indicadas) === '[2,6,8]' && v5.depois === 3
        && (m5.r?.extras?.vezesPerdidas ?? -1) === 0, JSON.stringify({ v5, ex: m5.r?.extras }));
  }

  const guarda = avisos.filter((x) => /watchdog|cão de guarda|travad|resgat/i.test(x));
  checar('em todo o teste: nenhum erro de JavaScript', erros.length === 0, erros.slice(0, 5).join(' | '));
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
console.log('Capturas em .capturas/cubra-nove-caos/');
