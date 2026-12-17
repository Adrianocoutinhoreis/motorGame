import {
  Scene, Node, TextNode, ScoreSystem, Button, IconButton, SoundToggle, PauseScreen, HelpScreen,
  Background, Tween, Easing, ESTADOS, rand, cores,
} from '../../engine/index.js';

/**
 * Caminho das Cores — copiar o CARTÃO nas 5 trilhas, como no brinquedo do
 * vídeo de referência (`assets/`, fora do pacote): uma prancha de MDF com as
 * peças numa BANDEJA-GRADE em cima, uma ripa com UMA abertura à esquerda, um
 * corredor e 5 trilhas embaixo. A peça sai da grade pela abertura, corre o
 * corredor e desce a trilha até o fundo — esse é o "caminho" do nome.
 *
 * As peças são as do brinquedo: 5 cores × 4 formas, cada combinação uma vez
 * só, SEM peça sobrando. Cada peça do monte tem exatamente um lugar certo no
 * tabuleiro — a criança pode chegar lá por eliminação.
 *
 * ETAPA 1 — a BANDEJA é uma GRADE DESLIZANTE (tipo "jogo dos 15"): a peça só
 * anda para uma casa VIZINHA vazia (cima, baixo, esquerda ou direita). A casa
 * de baixo, na coluna 0, é a PORTA fixa: entrar nela é sair da bandeja. A
 * grade é um retângulo cheio, sem sobra, que começa com a porta + PELO MENOS
 * uma casa livre (as que faltam pra fechar o retângulo) e ganha mais um
 * vazio a cada peça que sai; ela NUNCA se recompacta, então o aluno vê a
 * bandeja esvaziando de verdade. Arrastar é o gesto principal; tocar também
 * funciona (o toque na peça acende as casas vazias em linha reta, até a
 * primeira ocupada, e o próximo toque escolhe qualquer uma delas).
 *
 * ETAPA 2 — ao sair pela porta, a peça para no CORREDOR e o aluno a guia na
 * horizontal (arrastando ou tocando na trilha) até a coluna que quiser. Largar
 * sobre uma trilha livre encaixa a peça na posição vazia mais baixa. Enquanto
 * houver peça no corredor, a bandeja fica travada: uma coisa de cada vez.
 *
 * TIRAR — tocar na peça do TOPO de uma trilha faz ela subir pro corredor.
 * Dali vale o mesmo de qualquer peça do corredor (outra trilha, ou a mesma),
 * e mais uma saída: tocar na PORTA (que pulsa com seta pra cima) ou arrastar
 * a peça pra cima devolve ela à bandeja, na casa vazia mais perto da porta.
 *
 * Nada é validado no encaixe. CONFIRMAR só acende com as 5 trilhas cheias e
 * compara o tabuleiro inteiro com o cartão. Errar nunca desconta (RE-02) e a
 * ajuda cresce em degraus, contados só NESTE cartão:
 *   1º erro — as peças fora do lugar ganham um anel e balançam;
 *   2º erro — também acende a coluna do cartão de cada trilha com erro;
 *   3º erro em diante — o tabuleiro se monta sozinho (holofote + cascata) e
 *                       volta pro que a criança tinha.
 *
 * O cartão tem a mesma largura da prancha e cada coluna dele o mesmo x da
 * trilha correspondente: no celular fica em cima, com a coluna N exatamente
 * sobre a trilha N; no computador fica ao lado, embaixo dos botões e das
 * estrelas, com o CONFIRMAR logo abaixo. Os números 1-5 embaixo dos dois
 * reforçam a ligação.
 */

const FORMAS = ['quadrado', 'triangulo', 'circulo', 'pentagono'];
// As 5 cores do brinquedo, na ordem do cartão do vídeo.
const CORES = [
  cores.ludica.vermelho, cores.ludica.laranja, cores.ludica.verde, cores.ludica.amarelo, cores.ludica.azul,
];

const ERROS_PARA_DEMONSTRACAO = 3;
// Demonstração (3º erro): mesmos tempos do Material Dourado.
const ATRASO_ENTRE_PECAS = 190;
const DURACAO_POP = 360;
const DURACAO_SAIDA = 320;
const ESPERA_MONTADA = 1100;
const ESPERA_AVANCO = 1300;

/** Velocidade da peça percorrendo o caminho, em px/s. */
const VELOCIDADE_CAMINHO = 1100;
/** Quanto o dedo precisa andar pra um toque virar arrasto. */
const LIMIAR_ARRASTO = 12;
/** Folga entre as células da grade da bandeja. */
const GRID_GAP = 6;

const COR_MDF = '#C8A27A';
const COR_MDF_ESCURO = '#B48C63';
const COR_RIPA = '#F4EFE6';
const COR_DOURADO = '#E0AB1B';
/** Setas das trilhas livres: contrasta com o MDF, ao contrário do dourado. */
const COR_SETA = '#C2410C';

// ------------------------------------------------------------- desempenho

/**
 * Desenha `pintar(ctx)` a partir de uma imagem guardada em `cache`, refeita
 * só quando a escala da tela, a fração de pixel da posição ou `chave` mudam.
 *
 * O motor repinta a tela inteira a cada quadro, e o que pesava no celular era
 * repintar o que nunca muda: a prancha e o cartão têm sombras desfocadas
 * grandes (`shadowBlur` 14-16), e rasterizar desfoque é caro. Medido em
 * celular simulado (CPU 4×, DPR 2), essas sombras eram ~17 ms de ~65 ms por
 * quadro.
 *
 * A imagem é feita em pixels do APARELHO, com a mesma transformação que o
 * desenho direto teria, e colada sem escala numa posição inteira: o resultado
 * é o mesmo desenho, pixel a pixel. `margemPx` (em pixels do aparelho) é a
 * folga em volta de `largura` × `altura` para a sombra caber. Com rotação ou
 * inclinação na transformação, desenha direto, sem cache.
 */
function desenharComCache(ctx, cache, largura, altura, margemPx, chave, pintar) {
  const m = ctx.getTransform();
  if (m.b !== 0 || m.c !== 0 || m.a <= 0 || m.d <= 0) { pintar(ctx); return; }
  const x0 = m.e - margemPx;
  const y0 = m.f - margemPx;
  const ix = Math.floor(x0);
  const iy = Math.floor(y0);
  const fx = x0 - ix;
  const fy = y0 - iy;
  const id = `${m.a}|${m.d}|${fx.toFixed(3)}|${fy.toFixed(3)}|${chave}`;
  if (cache.id !== id) {
    const l = Math.ceil(largura * m.a + margemPx * 2 + fx) + 1;
    const a = Math.ceil(altura * m.d + margemPx * 2 + fy) + 1;
    const tela = cache.tela ?? document.createElement('canvas');
    tela.width = l;
    tela.height = a;
    const c = tela.getContext('2d');
    c.setTransform(m.a, 0, 0, m.d, margemPx + fx, margemPx + fy);
    pintar(c);
    cache.tela = tela;
    cache.id = id;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(cache.tela, ix, iy);
  ctx.restore();
}

/**
 * O fundo do tema 'trilhas' é uma cor só (`corCeuTopo` = `corCeuBase`), mas
 * o `Background` do motor o pinta como degradê de tela inteira, que custava
 * ~12 ms por quadro no celular simulado. Nesse tema, com as duas cores iguais
 * e sem decorações nem chão, o motor não desenha mais nada além desse céu
 * (sem sol nem nuvens, por ser tema de interior): pinta a mesma cor lisa.
 * Em qualquer outro caso, segue o desenho do motor. A
 * sangria do letterbox continua sendo pintada pelo `Background`.
 */
class FundoLiso extends Background {
  desenhar(ctx) {
    const liso = this.tema === 'trilhas' && this.corCeuTopo === this.corCeuBase
      && !this.mostrarDecoracoes && !this.mostrarChao;
    if (!liso) {
      super.desenhar(ctx);
      return;
    }
    ctx.fillStyle = this.corCeuTopo;
    ctx.fillRect(0, 0, this.largura, this.altura);
  }
}

/**
 * Sorteia um cartão. `monocor`: cada trilha tem UMA cor (as 5 cores, em
 * ordem embaralhada) e as formas variam de ordem — o cartão usado no vídeo.
 * `misturada`: as combinações cor+forma espalhadas pelas colunas — os outros
 * cartões que aparecem no começo do vídeo.
 */
function gerarCartela(nivel) {
  if (nivel.cartela === 'misturada') {
    const todas = [];
    for (const cor of CORES) for (const forma of FORMAS) todas.push({ forma, cor });
    const embaralhadas = rand.embaralhar(todas);
    return Array.from({ length: nivel.trilhas }, (_, t) => (
      embaralhadas.slice(t * nivel.profundidade, (t + 1) * nivel.profundidade)
    ));
  }
  const coresTrilhas = rand.embaralhar([...CORES]).slice(0, nivel.trilhas);
  return coresTrilhas.map((cor) => (
    rand.embaralhar([...FORMAS]).slice(0, nivel.profundidade).map((forma) => ({ forma, cor }))
  ));
}

// ------------------------------------------------------------------ formas

/** Traça uma forma geométrica centrada na origem, cabendo num quadrado de lado `tam`. */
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
    default: { // 'pentagono'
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

function desenharFormaCheia(ctx, forma, cor, tam) {
  tracarForma(ctx, forma, tam);
  ctx.fillStyle = cor;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, tam * 0.025);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.stroke();
}

// ------------------------------------------------------------------- peças

/**
 * Uma peça. Vive na grade da bandeja (`linha`/`coluna` ≥ 0), no corredor
 * (`linha`/`coluna` = -1, `GameScene._pecaCorredor` aponta pra ela), em voo
 * (`emVoo`) ou numa trilha (`trilha` + `indiceTrilha`). `realce` é o retorno
 * visual do CONFIRMAR: `'revisar'` (anel tracejado pulsando até ela sair da
 * trilha) ou `'ok'` (brilho verde que some sozinho).
 */
class Peca extends Node {
  constructor(forma, cor, tam) {
    super({ largura: tam, altura: tam, regX: tam / 2, regY: tam / 2, interativo: true });
    this.forma = forma;
    this.cor = cor;
    this.tam = tam;
    this.linha = -1;
    this.coluna = -1;
    this.trilha = null;
    this.indiceTrilha = -1;
    this.emVoo = false;
    this.arrastando = false;
    this.selecionada = false;
    this.realce = null;
    this.brilhoOk = 0;
    this._t = Math.random() * 10;
  }

  atualizar(dt) {
    super.atualizar(dt);
    this._t += dt;
  }

  desenhar(ctx) {
    const m = this.tam / 2;
    ctx.save();
    ctx.translate(m, m);
    // Peça escolhida fica pulando de leve: a criança não esquece o que escolheu.
    if (this.selecionada) ctx.translate(0, -Math.abs(Math.sin(this._t * 5)) * this.tam * 0.1);

    if (this.selecionada) {
      const pulso = 0.5 + 0.5 * Math.sin(this._t * 5);
      ctx.beginPath();
      ctx.arc(0, 0, m * 1.18, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.35 + pulso * 0.25})`;
      ctx.fill();
    }

    const elevada = this.arrastando || this.selecionada || this.emVoo;
    ctx.shadowColor = elevada ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = elevada ? 14 : 5;
    ctx.shadowOffsetY = elevada ? 7 : 3;
    desenharFormaCheia(ctx, this.forma, this.cor, this.tam);
    ctx.shadowColor = 'transparent';

    if (this.brilhoOk > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, m * 1.12, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = `rgba(34, 197, 94, ${this.brilhoOk})`;
      ctx.stroke();
    }

    if (this.realce === 'revisar') {
      const pulso = 0.5 + 0.5 * Math.sin(this._t * 4);
      ctx.beginPath();
      ctx.arc(0, 0, m * 1.14, 0, Math.PI * 2);
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -this._t * 20;
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.65 + pulso * 0.35})`;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

/**
 * Uma trilha — só geometria e realce; as peças são nós próprios (filhos da
 * mesma mesa). `pecas[0]` é o fundo. `destaque` acende enquanto a peça do
 * corredor está por cima; `alvo` marca as trilhas livres enquanto há uma peça
 * no corredor esperando a escolha da coluna.
 */
class Trilha extends Node {
  constructor({ indice, x, y, largura, altura }) {
    super({ x, y, largura, altura });
    this.indice = indice;
    this.sequencia = [];
    this.pecas = [];
    this.destaque = false;
    this.alvo = false;
    this._t = 0;
  }

  completa() { return this.pecas.length > 0 && this.pecas.every((p) => p !== null); }

  /** Posição vazia mais baixa, ou -1 se cheia. */
  indiceVazio() { return this.pecas.indexOf(null); }

  /** A peça do topo da pilha (a única que sai), ou -1 se vazia. */
  indiceTopo() {
    for (let i = this.pecas.length - 1; i >= 0; i--) if (this.pecas[i]) return i;
    return -1;
  }

  atualizar(dt) {
    super.atualizar(dt);
    this._t += dt;
  }

  desenhar(ctx) {
    if (!this.destaque && !this.alvo) return;
    ctx.save();
    if (this.destaque) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.roundRect(0, 0, this.largura, this.altura, 8);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = COR_DOURADO;
      ctx.stroke();
    } else {
      const pulso = 0.5 + 0.5 * Math.sin(this._t * 4);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = `rgba(224, 171, 27, ${0.55 + pulso * 0.45})`;
      ctx.beginPath();
      ctx.roundRect(2, 2, this.largura - 4, this.altura - 4, 8);
      ctx.stroke();
      ctx.setLineDash([]);
      // Setinha no alto da trilha, apontando pra baixo: "solte aqui".
      // Laranja escuro cheio com contorno claro: o dourado claro sumia no MDF.
      const cx = this.largura / 2;
      const y = 9 + pulso * 5;
      const s = Math.min(13, this.largura * 0.2);
      ctx.beginPath();
      ctx.moveTo(cx - s, y);
      ctx.lineTo(cx + s, y);
      ctx.lineTo(cx, y + s * 1.3);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeStyle = COR_RIPA;
      ctx.stroke();
      ctx.fillStyle = COR_SETA;
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * A prancha, como no vídeo: MDF claro, moldura e ripas brancas. Uma ripa
 * horizontal separa a bandeja do corredor e tem UMA abertura, na coluna da
 * PORTA (embaixo, à esquerda da grade), marcada com borda dourada e seta — é
 * por ali que toda peça passa. Embaixo, o corredor e 5 trilhas separadas por
 * ripas, numeradas de 1 a 5.
 */
class Prancha extends Node {
  constructor(geo) {
    super({ largura: geo.boardW, altura: geo.boardH });
    this.geo = geo;
    this._cache = {};
  }

  /** Nada aqui muda durante a partida: vem da imagem guardada. */
  desenhar(ctx) {
    desenharComCache(ctx, this._cache, this.largura, this.altura, 48, '', (c) => this._pintar(c));
  }

  _pintar(ctx) {
    const g = this.geo;
    const L = this.largura;
    const A = this.altura;
    ctx.save();

    // Fundo de MDF + moldura branca.
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = COR_RIPA;
    ctx.beginPath();
    ctx.roundRect(0, 0, L, A, 10);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    const interno = { x: g.moldura, y: g.moldura, l: L - g.moldura * 2, a: A - g.moldura * 2 };
    const grad = ctx.createLinearGradient(0, interno.y, 0, interno.y + interno.a);
    grad.addColorStop(0, COR_MDF);
    grad.addColorStop(1, COR_MDF_ESCURO);
    ctx.fillStyle = grad;
    ctx.fillRect(interno.x, interno.y, interno.l, interno.a);

    // Corredor: canaleta mais escura, do tamanho interno da prancha.
    ctx.save();
    ctx.fillStyle = 'rgba(70, 45, 20, 0.16)';
    ctx.beginPath();
    ctx.roundRect(g.moldura, g.corredorY, g.internoL, g.corredorH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70, 45, 20, 0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Ripa horizontal, em dois trechos: antes e depois da abertura da porta.
    const ripa = (x, y, l, a) => {
      if (l <= 0) return;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.25)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = COR_RIPA;
      ctx.fillRect(x, y, l, a);
      ctx.restore();
    };
    const xFimAbertura = g.aberturaX + g.aberturaL;
    ripa(g.moldura, g.ripaY, g.aberturaX - g.moldura, g.ripaH);
    ripa(xFimAbertura, g.ripaY, L - g.moldura - xFimAbertura, g.ripaH);

    // A abertura: borda dourada tracejada + seta pra baixo.
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = COR_DOURADO;
    ctx.beginPath();
    ctx.moveTo(g.aberturaX + 3, g.ripaY + g.ripaH / 2);
    ctx.lineTo(xFimAbertura - 3, g.ripaY + g.ripaH / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const cx = g.aberturaX + g.aberturaL / 2;
    const cy = g.corredorY + g.corredorH * 0.45;
    const s = Math.min(18, g.corredorH * 0.3);
    ctx.fillStyle = 'rgba(224, 171, 27, 0.85)';
    ctx.beginPath();
    ctx.moveTo(cx - s, cy - s * 0.6);
    ctx.lineTo(cx + s, cy - s * 0.6);
    ctx.lineTo(cx, cy + s * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Ripas verticais entre as trilhas (do topo das trilhas até a base).
    for (let i = 1; i < g.numTrilhas; i++) {
      const x = g.trilhaX(i) - g.gapTrilha;
      ripa(x, g.trilhasY, g.gapTrilha, g.trilhasH);
    }

    // Números 1-5 embaixo de cada trilha.
    ctx.fillStyle = 'rgba(70, 45, 20, 0.75)';
    ctx.font = `800 ${Math.round(g.numeroH * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < g.numTrilhas; i++) {
      ctx.fillText(String(i + 1), g.trilhaCx(i), g.numeroY + g.numeroH / 2);
    }

    ctx.restore();
  }
}

/**
 * A grade da bandeja: uma raia fina por célula REAL (as sobras da última
 * linha não existem pro quebra-cabeça) e o destaque dourado da PORTA, fixa
 * embaixo na coluna 0. `vazias` acende as casas livres que a peça escolhida
 * pode ocupar agora — sem isso a regra "só anda pra vizinha vazia" ficaria
 * sem pista visual.
 */
class GradeBandeja extends Node {
  constructor({ x, y, largura, altura, t, gap, celulas, porta, vazias }) {
    super({ x, y, largura, altura });
    this.t = t;
    this.gap = gap;
    this.celulas = celulas ?? [];
    this.porta = porta ?? { linha: 0, coluna: 0 };
    this.vazias = vazias ?? [];
    // Com peça no corredor, a porta vira alvo ("volte pra bandeja"): pulsa
    // com uma seta pra cima; `portaDestaque` acende cheia enquanto o dedo
    // arrasta a peça do corredor pra cima.
    this.portaAlvo = false;
    this.portaDestaque = false;
    this._t = 0;
  }

  atualizar(dt) {
    super.atualizar(dt);
    this._t += dt;
  }

  desenhar(ctx) {
    const pitch = this.t + this.gap;
    const pulso = 0.5 + 0.5 * Math.sin(this._t * 4);
    ctx.save();
    for (const { linha, coluna } of this.celulas) {
      const x = coluna * pitch;
      const y = linha * pitch;
      const porta = linha === this.porta.linha && coluna === this.porta.coluna;
      ctx.beginPath();
      ctx.roundRect(x, y, this.t, this.t, 8);
      if (porta) {
        if (this.portaDestaque) ctx.fillStyle = 'rgba(253, 224, 71, 0.6)';
        else if (this.portaAlvo) ctx.fillStyle = `rgba(253, 224, 71, ${0.2 + pulso * 0.25})`;
        else ctx.fillStyle = 'rgba(224, 171, 27, 0.2)';
        ctx.fill();
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = this.portaAlvo ? -this._t * 16 : 0;
        ctx.strokeStyle = 'rgba(224, 171, 27, 0.95)';
        ctx.lineWidth = this.portaAlvo || this.portaDestaque ? 3.5 : 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        if (this.portaAlvo || this.portaDestaque) {
          // Seta pra cima: a peça do corredor pode voltar por aqui.
          const cx = x + this.t / 2;
          const s = this.t * 0.2;
          const cy = y + this.t / 2 - pulso * this.t * 0.06;
          ctx.fillStyle = COR_DOURADO;
          ctx.beginPath();
          ctx.moveTo(cx, cy - s * 1.1);
          ctx.lineTo(cx + s, cy + s * 0.5);
          ctx.lineTo(cx - s, cy + s * 0.5);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    for (const { linha, coluna } of this.vazias) {
      ctx.beginPath();
      ctx.roundRect(coluna * pitch + 2, linha * pitch + 2, this.t - 4, this.t - 4, 7);
      ctx.fillStyle = `rgba(253, 224, 71, ${0.16 + pulso * 0.18})`;
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -this._t * 16;
      ctx.strokeStyle = `rgba(224, 171, 27, ${0.7 + pulso * 0.3})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }
}

/**
 * O cartão de referência: uma coluna por trilha, com o MESMO centro x de
 * cada trilha (e, no computador, o mesmo centro y de cada posição). Cada
 * coluna é uma faixa emoldurada, como no cartão de papel do vídeo.
 * `destaqueColuna` acende a coluna da trilha sob a peça no corredor;
 * `colunasRevisar` pisca as colunas das trilhas com erro (2º erro).
 */
class Cartao extends Node {
  constructor({ largura, altura, colCx, linhaCy, larguraColuna, tamIcone, numeroY, numeroH }) {
    super({ largura, altura });
    this.colCx = colCx;
    this.linhaCy = linhaCy;
    this.larguraColuna = larguraColuna;
    this.tamIcone = tamIcone;
    this.numeroY = numeroY;
    this.numeroH = numeroH;
    this.colunas = [];
    this.destaqueColuna = -1;
    this.colunasRevisar = new Set();
    this._t = 0;
    this._cacheBase = {};
  }

  atualizar(dt) {
    super.atualizar(dt);
    this._t += dt;
  }

  desenhar(ctx) {
    // A base branca com sombra não muda: vem da imagem guardada. As colunas
    // (destaque, pisca do erro, peças do cartão) são desenhadas por cima.
    desenharComCache(ctx, this._cacheBase, this.largura, this.altura, 44, '', (c) => {
      c.save();
      c.shadowColor = 'rgba(0,0,0,0.3)';
      c.shadowBlur = 14;
      c.shadowOffsetY = 5;
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.roundRect(0, 0, this.largura, this.altura, 14);
      c.fill();
      c.restore();
    });
    ctx.save();

    const topoColuna = 8;
    const altColuna = this.numeroY - topoColuna - 4;
    this.colunas.forEach((coluna, c) => {
      const x0 = this.colCx[c] - this.larguraColuna / 2;
      const revisar = this.colunasRevisar.has(c);
      const pulso = 0.5 + 0.5 * Math.sin(this._t * 4);
      ctx.beginPath();
      ctx.roundRect(x0, topoColuna, this.larguraColuna, altColuna, 8);
      if (this.destaqueColuna === c) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
        ctx.fill();
      } else if (revisar) {
        ctx.fillStyle = `rgba(253, 224, 71, ${0.15 + pulso * 0.35})`;
        ctx.fill();
      }
      ctx.lineWidth = this.destaqueColuna === c || revisar ? 3.5 : 2;
      ctx.strokeStyle = this.destaqueColuna === c || revisar ? COR_DOURADO : 'rgba(0,0,0,0.35)';
      ctx.stroke();

      coluna.forEach((cel, i) => {
        ctx.save();
        ctx.translate(this.colCx[c], this.linhaCy[i]);
        desenharFormaCheia(ctx, cel.forma, cel.cor, this.tamIcone);
        ctx.restore();
      });

      ctx.fillStyle = 'rgba(31, 41, 55, 0.7)';
      ctx.font = `800 ${Math.round(this.numeroH * 0.62)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(c + 1), this.colCx[c], this.numeroY + this.numeroH / 2);
    });
    ctx.restore();
  }
}

/** Desenha uma estrela de 5 pontas — mesmo path do Material Dourado. */
function desenharEstrela(ctx, cx, cy, raioExterno, raioInterno, preenchida) {
  const pontos = 5;
  const passo = Math.PI / pontos;
  ctx.beginPath();
  for (let i = 0; i < pontos * 2; i++) {
    const r = i % 2 === 0 ? raioExterno : raioInterno;
    const ang = i * passo - Math.PI / 2;
    const x = cx + r * Math.cos(ang);
    const y = cy + r * Math.sin(ang);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = preenchida ? '#FBBF24' : 'rgba(255, 255, 255, 0.18)';
  ctx.strokeStyle = preenchida ? '#B8860B' : 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
}

/** Uma estrela por CARTÃO da meta do nível. */
class PainelEstrelas extends Node {
  constructor({ x, y, meta }) {
    super({ x, y });
    this.meta = meta;
    this.atual = 0;
  }

  desenhar(ctx) {
    const raioExterno = 18;
    for (let i = 0; i < this.meta; i++) {
      desenharEstrela(ctx, raioExterno + i * 44, 0, raioExterno, raioExterno * 0.42, i < this.atual);
    }
  }
}

/**
 * Véu com buraco — o holofote da demonstração: escurece a tela toda menos
 * um recorte em volta do tabuleiro (regra `evenodd`).
 */
class VeuComBuraco extends Node {
  constructor(opcoes = {}) {
    super(opcoes);
    this.cor = opcoes.cor ?? 'rgba(4, 7, 13, 0.74)';
    this.buraco = { x: 0, y: 0, largura: 0, altura: 0, raio: 0 };
  }

  desenhar(ctx) {
    const { largura: l, altura: a } = this;
    const b = this.buraco;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, l, a);
    if (b.largura > 0 && b.altura > 0) ctx.roundRect(b.x, b.y, b.largura, b.altura, b.raio);
    ctx.fillStyle = this.cor;
    ctx.fill('evenodd');
    ctx.restore();
  }
}

// ------------------------------------------------------------------- cena

export class GameScene extends Scene {
  aoEntrar() {
    this.estado = ESTADOS.JOGANDO;
    const { largura: L, altura: A, config } = this;

    // `config.js` escolheu o canvas uma vez, no carregamento: paisagem no
    // computador (cartão AO LADO do tabuleiro), retrato no celular (cartão
    // EM CIMA). O tabuleiro em si é sempre vertical.
    this._desktop = L > A;
    this.nivel = this.game.dados.nivel ?? config.niveis[0];
    this.placar = new ScoreSystem({ total: this.nivel.meta, nivel: this.nivel.id ?? 1 });

    this._tentativasErradas = 0;
    this._errosRodada = 0;
    this._rodadaIndex = 0;
    this._aguardandoAvanco = false;
    this._emVoo = 0;
    this._gesto = null;
    this._selecionada = null;
    this._pecaCorredor = null;
    this._pecas = [];
    this._grade = [];
    this._celulas = [];
    this._porta = { linha: 0, coluna: 0 };

    this.adicionar(new FundoLiso({
      largura: L,
      altura: A,
      tema: config.tema ?? 'quarto',
      corCeuTopo: config.corCeuTopo ?? '#2E2150',
      corCeuBase: config.corCeuBase ?? '#2E2150',
      mostrarDecoracoes: false,
      mostrarChao: false,
    }));

    this._montarLayout();

    // --------------------------------------------------------------- mesa
    const geo = this._geo;
    this.mesa = new Node({ x: this._mesaX, y: this._mesaY });
    this.adicionar(this.mesa);
    this.mesa.adicionar(new Prancha(geo));

    this._gradeBandeja = new GradeBandeja({
      x: geo.gradeX0,
      y: geo.gradeY0,
      largura: geo.gradeW,
      altura: geo.monteLinhas * geo.t + (geo.monteLinhas - 1) * GRID_GAP,
      t: geo.t,
      gap: GRID_GAP,
      celulas: [],
      porta: this._porta,
      vazias: [],
    });
    this.mesa.adicionar(this._gradeBandeja);

    this._trilhas = Array.from({ length: this.nivel.trilhas }, (_, i) => {
      const trilha = new Trilha({
        indice: i, x: geo.trilhaX(i), y: geo.trilhasY, largura: geo.colunaL, altura: geo.trilhasH,
      });
      this.mesa.adicionar(trilha);
      return trilha;
    });

    this.cartao = new Cartao(this._geoCartao);
    this.cartao.x = this._cartaoX;
    this.cartao.y = this._cartaoY;
    this.adicionar(this.cartao);

    // ---------------------------------------------------------------- HUD
    const h = this._hud;
    this._btnPausa = new IconButton({
      icone: 'pausa', x: h.botoes[0].x, y: h.botoes[0].y, audio: this.audio, somToque: config.audio?.clique, corContorno: 'transparent', aoTocar: () => this._pausar(),
    });
    this._btnAjuda = new IconButton({
      icone: 'tutorial', x: h.botoes[1].x, y: h.botoes[1].y, audio: this.audio, somToque: config.audio?.clique, corContorno: 'transparent', aoTocar: () => this._pedirAjuda(),
    });
    this._btnSom = new SoundToggle({
      audio: this.audio, x: h.botoes[2].x, y: h.botoes[2].y, somToque: config.audio?.clique,
    });
    this.adicionar(this._btnPausa, this._btnAjuda, this._btnSom);

    this.botaoConfirmar = new Button({
      rotulo: 'CONFIRMAR',
      largura: h.confirmar.largura,
      altura: h.confirmar.altura,
      tamanhoTexto: 28,
      variante: 'sucesso',
      x: h.confirmar.x,
      y: h.confirmar.y,
      audio: this.audio,
      somToque: config.audio?.clique,
      aoTocar: () => this._confirmar(),
    });
    this.adicionar(this.botaoConfirmar);
    this._xBaseConfirmar = this.botaoConfirmar.x;

    this._estrelas = new PainelEstrelas({ x: h.estrelas.x, y: h.estrelas.y, meta: this.nivel.meta });
    this.adicionar(this._estrelas);

    this._relogioTexto = config.mostrarCronometro === false ? null : new TextNode('0:00', {
      x: h.relogio.x, y: h.relogio.y, tamanho: 30, peso: '800', cor: '#FFFFFF',
    });
    if (this._relogioTexto) this.adicionar(this._relogioTexto);
    this._relogioSegundoMostrado = 0;

    this._veuDica = new VeuComBuraco({ largura: L, altura: A });
    this._veuDica.alpha = 0;
    this.adicionar(this._veuDica);

    this.pausa = new PauseScreen({
      largura: L,
      altura: A,
      audio: this.audio,
      config,
      mostrarSom: false,
      aoContinuar: () => { this.pausada = false; Tween.retomarTodos(); },
      aoReiniciar: () => this.irPara('jogando', { nivel: this.nivel }),
      aoSair: () => this.irPara('menu'),
    });
    this.adicionar(this.pausa);

    this.ajuda = new HelpScreen({
      cena: this,
      aoFechar: () => { this.pausada = false; Tween.retomarTodos(); },
    });
    this.adicionar(this.ajuda);

    this.placar.on('vitoria', () => this._celebrarCompleto());

    this.aoDesmontar(this.input.on('apertar', (ponto) => this._aoApertar(ponto)));
    this.aoDesmontar(this.input.on('arrastar', (ponto) => this._aoArrastar(ponto)));
    this.aoDesmontar(this.input.on('soltar', (ponto) => this._aoSoltar(ponto)));
    this.aoDesmontar(this.input.on('cancelar', () => this._cancelarGesto()));

    this._novaCartela(false);
  }

  // ------------------------------------------------------------- layout

  /**
   * Geometria do tabuleiro pra um tamanho de peça `t` e uma largura interna
   * máxima. Tudo em coordenadas da MESA (origem no canto da prancha).
   * `fatorColuna` limita a largura da trilha em relação à peça; na tela
   * deitada ela pode ser mais larga, pra bandeja caber em menos fileiras.
   * `compacta` aperta as folgas verticais (entre as peças da trilha e no
   * corredor; a faixa dos números fica, pra eles não sumirem): na tela deitada a ALTURA é o que limita o
   * tamanho da peça, e cada folga economizada vira peça maior.
   */
  _geometria(t, larguraInternaMax, totalPecas, fatorColuna = 1.45, compacta = false) {
    const nivel = this.nivel;
    const g = {
      t,
      numTrilhas: nivel.trilhas,
      moldura: 12,
      gapTrilha: 12,
      gapSlot: compacta ? 4 : 8,
      padTrilhaY: compacta ? 6 : 10,
      ripaH: 12,
      numeroH: 30,
    };
    // A trilha é um pouco mais larga que a peça; no celular estica um pouco
    // mais pra usar a largura (fica mais fácil de acertar com o dedo).
    const colunaMax = (larguraInternaMax - (g.numTrilhas - 1) * g.gapTrilha) / g.numTrilhas;
    g.colunaL = Math.min(colunaMax, t * fatorColuna);
    g.internoL = g.numTrilhas * g.colunaL + (g.numTrilhas - 1) * g.gapTrilha;
    g.boardW = g.internoL + g.moldura * 2;
    // A peça precisa de folga dentro da trilha, senão encosta nas ripas.
    g.cabe = g.colunaL >= t * 1.12;

    // Bandeja: grade deslizante SEM sobra — um retângulo cheio, toda casa
    // desenhada é de verdade. Sempre a porta + PELO MENOS uma casa livre (pra
    // ter como mover as peças); o que faltar pra fechar o retângulo vira casa
    // livre também, nunca buraco. Entre as colunas que cabem na largura, fica
    // a que precisa de menos casas (empate: a mais larga) — tela deitada:
    // Fácil 6 × 2, Médio/Difícil 8 × 3; tela em pé: 4 × 3 e 6 × 4. A grade
    // NÃO muda de tamanho na partida.
    const maxColunas = Math.max(1, Math.floor((g.internoL + GRID_GAP) / (t + GRID_GAP)));
    const minimo = totalPecas + 2;
    let melhor = null;
    for (let colunas = maxColunas; colunas >= Math.min(3, maxColunas); colunas--) {
      const casas = Math.ceil(minimo / colunas) * colunas;
      if (!melhor || casas < melhor.casas) melhor = { colunas, casas };
    }
    g.monteColunas = melhor.colunas;
    g.casasVazias = melhor.casas - totalPecas;
    g.monteLinhas = melhor.casas / melhor.colunas;
    g.gradeW = g.monteColunas * t + (g.monteColunas - 1) * GRID_GAP;
    g.gradeOffsetX = Math.max(0, (g.internoL - g.gradeW) / 2);
    g.cabe = g.cabe && g.gradeW <= g.internoL + 0.01;

    g.gradeX0 = g.moldura + g.gradeOffsetX;
    g.gradeY0 = g.moldura + 6;
    g.monteH = g.monteLinhas * t + (g.monteLinhas - 1) * GRID_GAP + 6;

    g.ripaY = g.gradeY0 + g.monteH;
    g.corredorY = g.ripaY + g.ripaH;
    g.corredorH = Math.round(t * (compacta ? 1.02 : 1.08));
    g.trilhasY = g.corredorY + g.corredorH;
    g.trilhasH = nivel.profundidade * t + (nivel.profundidade - 1) * g.gapSlot + g.padTrilhaY * 2;
    g.numeroY = g.trilhasY + g.trilhasH;
    g.boardH = g.numeroY + g.numeroH + g.moldura;

    g.aberturaX = g.gradeX0;
    g.aberturaL = t;
    g.aberturaCx = g.aberturaX + g.aberturaL / 2;
    g.trilhaX = (i) => g.moldura + i * (g.colunaL + g.gapTrilha);
    g.trilhaCx = (i) => g.trilhaX(i) + g.colunaL / 2;
    // Centro da posição `i` (0 = fundo) da trilha.
    g.slotCy = (i) => g.trilhasY + g.trilhasH - g.padTrilhaY - t / 2 - i * (t + g.gapSlot);
    g.corredorCy = g.corredorY + g.corredorH / 2;
    g.corredorMinX = g.moldura + t / 2;
    g.corredorMaxX = g.moldura + g.internoL - t / 2;

    g.gradeCellX = (coluna) => g.gradeX0 + coluna * (t + GRID_GAP);
    g.gradeCellY = (linha) => g.gradeY0 + linha * (t + GRID_GAP);
    g.gradeCellCx = (coluna) => g.gradeCellX(coluna) + t / 2;
    g.gradeCellCy = (linha) => g.gradeCellY(linha) + t / 2;
    return g;
  }

  /**
   * Cartão da tela deitada: colunas do tamanho do ícone, sem seguir a
   * largura das trilhas (a coluna `c` do cartão continua sendo a trilha `c`,
   * com o mesmo número embaixo). `tamIcone` em px lógicos.
   */
  _cartaoCompacto(tamIcone) {
    const n = this.nivel.trilhas;
    const prof = this.nivel.profundidade;
    const pad = 10;
    const gapIcone = 12;
    const larguraColuna = tamIcone + 20;
    const gapColuna = 8;
    const numeroH = 26;
    const numeroY = 10 + prof * tamIcone + (prof - 1) * gapIcone + 10;
    return {
      largura: pad * 2 + n * larguraColuna + (n - 1) * gapColuna,
      altura: numeroY + numeroH + 4,
      colCx: Array.from({ length: n }, (_, i) => pad + larguraColuna / 2 + i * (larguraColuna + gapColuna)),
      linhaCy: Array.from({ length: prof }, (_, i) => numeroY - 10 - tamIcone / 2 - i * (tamIcone + gapIcone)),
      larguraColuna,
      tamIcone,
      numeroY,
      numeroH,
    };
  }

  _montarLayout() {
    const { largura: L, altura: A } = this;
    const nivel = this.nivel;
    const total = nivel.trilhas * nivel.profundidade;
    const margem = 40;

    // Cartão compacto: ícones um pouco menores que a peça, de baixo pra cima,
    // numa coluna por trilha com o MESMO centro x da trilha.
    const cartaoMedidas = (g, gapIcone) => {
      const tamIcone = Math.round(g.t * 0.72);
      const numeroY = 10 + nivel.profundidade * tamIcone + (nivel.profundidade - 1) * gapIcone + 10;
      return { tamIcone, gapIcone, numeroY, altura: numeroY + g.numeroH + 4 };
    };
    const geoCartao = (g, cm) => ({
      largura: g.boardW,
      altura: cm.altura,
      colCx: Array.from({ length: nivel.trilhas }, (_, i) => g.trilhaCx(i)),
      linhaCy: Array.from({ length: nivel.profundidade }, (_, i) => (
        cm.numeroY - 10 - cm.tamIcone / 2 - i * (cm.tamIcone + cm.gapIcone)
      )),
      larguraColuna: g.colunaL,
      tamIcone: cm.tamIcone,
      numeroY: cm.numeroY,
      numeroH: g.numeroH,
    });

    if (this._desktop) {
      // Cartão (mesma largura da prancha) à esquerda, prancha à direita. Na
      // coluna da esquerda, de cima pra baixo: botões, estrelas+relógio, o
      // cartão e o CONFIRMAR logo embaixo dele.
      // Botões e estrelas ficam FIXOS no topo da tela (não descem junto com
      // a prancha quando ela é baixa e fica centralizada, como no Fácil); o
      // cartão começa pelo menos `alturaHud` abaixo do topo da prancha.
      const yHud = 20;
      const alturaHud = 72 + 14 + 44 + 30;
      const alturaConfirmar = 84;
      const gapConfirmar = 36;
      const gapCartao = 40;
      // Margem pequena em cima e embaixo: a altura é o que limita a prancha.
      const alturaUtil = A - 2 * 8;
      // Cartão COMPACTO, com largura própria (não mais a da prancha): no
      // celular deitado a altura é o que limita, e cada pixel de largura que o
      // cartão devolve vira prancha maior. Pedido do humano (2026-12-17).
      const cartao = this._cartaoCompacto(nivel.profundidade >= 4 ? 42 : 50);
      const larguraInternaMax = Math.min(780, L - 2 * margem - gapCartao - cartao.largura - 24);
      let geo = null;
      for (let t = 150; t >= 40; t -= 2) {
        const g = this._geometria(t, larguraInternaMax, total, 1.75, true);
        const colunaEsquerda = alturaHud + cartao.altura + gapConfirmar + alturaConfirmar;
        if (g.cabe && g.boardH <= alturaUtil && colunaEsquerda <= Math.max(g.boardH, alturaUtil)) { geo = g; break; }
      }
      geo ??= this._geometria(40, larguraInternaMax, total, 1.75, true);
      this._geo = geo;

      const larguraConjunto = cartao.largura + gapCartao + geo.boardW;
      const x0 = (L - larguraConjunto) / 2;
      this._mesaX = x0 + cartao.largura + gapCartao;
      this._mesaY = (A - geo.boardH) / 2;

      const cm = { altura: cartao.altura };
      const cartaoY = Math.max(this._mesaY, yHud) + alturaHud;
      this._cartaoX = x0;
      this._cartaoY = cartaoY;
      this._geoCartao = cartao;

      this._hud = {
        botoes: [0, 1, 2].map((i) => ({ x: x0 + i * 88, y: yHud })),
        estrelas: { x: x0 + 4, y: yHud + 72 + 14 + 22 },
        relogio: { x: x0 + 4 + this.nivel.meta * 44 + 18, y: yHud + 72 + 14 + 6 },
        confirmar: {
          largura: Math.min(cartao.largura, 300), altura: alturaConfirmar, x: x0 + (cartao.largura - Math.min(cartao.largura, 300)) / 2, y: cartaoY + cm.altura + gapConfirmar,
        },
      };
      return;
    }

    // Celular: HUD numa fileira no topo, cartão, prancha, CONFIRMAR embaixo.
    const topo = 20 + 72 + 18;
    const alturaConfirmar = 88;
    const base = A - 24 - alturaConfirmar - 18;
    const alturaUtil = base - topo;
    const larguraInternaMax = L - 2 * margem - 24;
    const gapCartao = 16;


    let geo = null;
    for (let t = 150; t >= 40; t -= 2) {
      const g = this._geometria(t, larguraInternaMax, total);
      if (g.cabe && cartaoMedidas(g, 8).altura + gapCartao + g.boardH <= alturaUtil) { geo = g; break; }
    }
    geo ??= this._geometria(40, larguraInternaMax, total);
    this._geo = geo;

    const cm = cartaoMedidas(geo, 8);
    const alturaConjunto = cm.altura + gapCartao + geo.boardH;
    const y0 = topo + (alturaUtil - alturaConjunto) / 2;
    const x0 = (L - geo.boardW) / 2;
    this._cartaoX = x0;
    this._cartaoY = y0;
    this._mesaX = x0;
    this._mesaY = y0 + cm.altura + gapCartao;
    this._geoCartao = geoCartao(geo, cm);

    const larguraConfirmar = Math.min(360, L - 2 * margem);
    this._hud = {
      botoes: [0, 1, 2].map((i) => ({ x: L - margem - 72 - (2 - i) * 88, y: 20 })),
      estrelas: { x: margem, y: 20 + 22 },
      relogio: { x: margem, y: 20 + 46 },
      confirmar: {
        largura: larguraConfirmar, altura: alturaConfirmar, x: (L - larguraConfirmar) / 2, y: A - 24 - alturaConfirmar,
      },
    };
  }

  // ------------------------------------------------------------- rodadas

  /**
   * Lista, em ordem de leitura, as células REAIS de uma grade `linhas` ×
   * `colunas` com `total` casas ocupáveis. Só a última linha pode ficar
   * incompleta; as sobras viram `'VOID'` em `this._grade`.
   */
  _celulasGrade(linhas, colunas, total) {
    const celulas = [];
    let restantes = total;
    for (let l = 0; l < linhas; l++) {
      const nesta = Math.min(colunas, restantes);
      for (let c = 0; c < nesta; c++) celulas.push({ linha: l, coluna: c });
      restantes -= nesta;
    }
    return celulas;
  }

  /** Sorteia um cartão novo e põe as peças dele na grade da bandeja. */
  _novaCartela(animar = true) {
    for (const peca of this._pecas) peca.removerDoPai();
    this._pecas = [];
    this._selecionada = null;
    this._gesto = null;
    this._pecaCorredor = null;
    this._emVoo = 0;
    this._limparAlvosTrilhas();
    if (this._gradeBandeja) this._gradeBandeja.vazias = [];

    const colunas = gerarCartela(this.nivel);
    const dados = colunas.flat();
    this.cartao.colunas = colunas;
    this.cartao.colunasRevisar.clear();
    this.cartao.destaqueColuna = -1;
    for (const [i, trilha] of this._trilhas.entries()) {
      trilha.sequencia = colunas[i];
      trilha.pecas = new Array(colunas[i].length).fill(null);
      trilha.alvo = false;
      trilha.destaque = false;
    }

    const g = this._geo;
    this._porta = { linha: g.monteLinhas - 1, coluna: 0 };
    this._celulas = this._celulasGrade(g.monteLinhas, g.monteColunas, dados.length + g.casasVazias);
    this._grade = Array.from({ length: g.monteLinhas }, () => new Array(g.monteColunas).fill('VOID'));
    for (const cel of this._celulas) this._grade[cel.linha][cel.coluna] = null;

    // A porta começa vazia, e mais `casasVazias - 1` casas sorteadas (sempre
    // pelo menos uma, pra dar pra mover as peças).
    const livres = rand.embaralhar(this._celulas.filter((cel) => !this._mesmaCelula(cel, this._porta)));
    const ocupadas = livres.slice(g.casasVazias - 1);
    rand.embaralhar(dados).forEach((dado, k) => {
      const peca = new Peca(dado.forma, dado.cor, g.t);
      const cel = ocupadas[k];
      peca.linha = cel.linha;
      peca.coluna = cel.coluna;
      this._grade[cel.linha][cel.coluna] = peca;
      peca.x = g.gradeCellCx(cel.coluna);
      peca.y = g.gradeCellCy(cel.linha);
      this._pecas.push(peca);
      this.mesa.adicionar(peca);
      if (animar) {
        peca.scaleX = 0; peca.scaleY = 0;
        Tween.de(peca).esperar(k * 25).entao({ scaleX: 1, scaleY: 1 }, 280, Easing.costasSaida);
      }
    });

    this._gradeBandeja.celulas = this._celulas;
    this._gradeBandeja.porta = this._porta;
    this._gradeBandeja.vazias = [];

    this._errosRodada = 0;
    this._atualizarConfirmar();
  }

  // --------------------------------------------------------------- gestos

  _podeMexer() {
    return !this.pausada && !this.placar.encerrado && !this._aguardandoAvanco;
  }

  _mesmaCelula(a, b) {
    return a.linha === b.linha && a.coluna === b.coluna;
  }

  _celulaExiste({ linha, coluna }) {
    if (linha < 0 || linha >= this._grade.length) return false;
    if (coluna < 0 || coluna >= this._grade[linha].length) return false;
    return this._grade[linha][coluna] !== 'VOID';
  }

  _celulaVazia(celula) {
    return this._celulaExiste(celula) && this._grade[celula.linha][celula.coluna] === null;
  }

  _adjacente(peca, celula) {
    return Math.abs(peca.linha - celula.linha) + Math.abs(peca.coluna - celula.coluna) === 1;
  }

  _vizinhasVazias(peca) {
    const vazias = [];
    for (const [dl, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const cel = { linha: peca.linha + dl, coluna: peca.coluna + dc };
      if (this._celulaVazia(cel)) vazias.push(cel);
    }
    return vazias;
  }

  /**
   * Todas as casas vazias que a peça alcança em LINHA RETA (cima, baixo,
   * esquerda, direita), até a primeira ocupada — é o que o toque acende e
   * aceita, igual ao que o arrasto já deixa deslizar. Nunca dobra em "L".
   */
  _alcancaveis(peca) {
    const casas = [];
    for (const [dl, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      let cel = { linha: peca.linha + dl, coluna: peca.coluna + dc };
      while (this._celulaVazia(cel)) {
        casas.push(cel);
        cel = { linha: cel.linha + dl, coluna: cel.coluna + dc };
      }
    }
    return casas;
  }

  _vaziasGrade({ excetoPorta = false } = {}) {
    return this._celulas.filter((cel) => (
      (!excetoPorta || !this._mesmaCelula(cel, this._porta))
      && this._grade[cel.linha][cel.coluna] === null
    ));
  }

  /** Peça sob o ponto (só as que não estão voando), a de cima primeiro. */
  _pecaSobPonto(local) {
    for (let i = this.mesa.filhos.length - 1; i >= 0; i--) {
      const no = this.mesa.filhos[i];
      if (!(no instanceof Peca) || no.emVoo || !no.visible) continue;
      if (Math.abs(local.x - no.x) <= no.tam / 2 && Math.abs(local.y - no.y) <= no.tam / 2) return no;
    }
    return null;
  }

  /** Trilha cuja coluna (do corredor pra baixo) contém o ponto local. */
  _trilhaSobPonto(local) {
    const g = this._geo;
    if (local.y < g.corredorY || local.y > g.numeroY + g.numeroH) return null;
    return this._trilhas.find((tr) => (
      local.x >= tr.x - g.gapTrilha / 2 && local.x <= tr.x + tr.largura + g.gapTrilha / 2
    )) ?? null;
  }

  /** Célula real mais próxima do ponto (com tolerância pra dedo de criança). */
  _celulaSobPonto(local) {
    const g = this._geo;
    let melhor = null;
    let menor = Infinity;
    for (const cel of this._celulas) {
      const d = Math.hypot(local.x - g.gradeCellCx(cel.coluna), local.y - g.gradeCellCy(cel.linha));
      if (d < menor) { menor = d; melhor = cel; }
    }
    return melhor && menor <= g.t * 0.8 ? melhor : null;
  }

  _aoApertar(ponto) {
    if (!this._podeMexer() || this._gesto || this._emVoo > 0) return;
    const local = this.mesa.globalParaLocal(ponto.x, ponto.y);
    const peca = this._pecaSobPonto(local);

    if (this._pecaCorredor) {
      if (peca === this._pecaCorredor && !peca.emVoo) {
        this._gesto = {
          tipo: 'corredor', peca, inicio: local, moveu: false, xInicio: peca.x,
        };
        return;
      }
      const celula = local.y < this._geo.ripaY ? this._celulaSobPonto(local) : null;
      if (celula && this._mesmaCelula(celula, this._porta)) {
        this._gesto = { tipo: 'corredorPorta', inicio: local, moveu: false };
        return;
      }
      const trilha = local.y >= this._geo.trilhasY ? this._trilhaSobPonto(local) : null;
      if (trilha) {
        this._gesto = {
          tipo: 'corredorAlvo', trilha, inicio: local, moveu: false,
        };
        return;
      }
      this._gesto = { tipo: 'bloqueado', inicio: local, moveu: false };
      return;
    }

    if (!peca) {
      this._gesto = { tipo: 'vazio', inicio: local, moveu: false };
      return;
    }
    if (peca.trilha) {
      this._gesto = {
        tipo: 'trilha', peca, inicio: local, moveu: false,
      };
      return;
    }
    this._gesto = {
      tipo: 'grade', peca, inicio: local, moveu: false,
    };
  }

  _aoArrastar(ponto) {
    const gesto = this._gesto;
    if (!gesto || this.pausada) return;
    const local = this.mesa.globalParaLocal(ponto.x, ponto.y);

    if (gesto.tipo === 'grade') {
      const peca = gesto.peca;
      if (!gesto.moveu) {
        if (Math.hypot(local.x - gesto.inicio.x, local.y - gesto.inicio.y) < LIMIAR_ARRASTO) return;
        gesto.moveu = true;
        gesto.deslocX = peca.x - gesto.inicio.x;
        gesto.deslocY = peca.y - gesto.inicio.y;
        this._desselecionar();
        peca.arrastando = true;
        peca.paraFrente();
        Tween.removerDe(peca);
        Tween.para(peca, { scaleX: 1.12, scaleY: 1.12, rotation: 0 }, 120, Easing.suaveSaida);
        this._gradeBandeja.vazias = this._vizinhasVazias(peca);
      }
      peca.x = local.x + gesto.deslocX;
      peca.y = local.y + gesto.deslocY;
      // Acende só a casa onde a peça vai parar se for solta agora; sem
      // destino (dedo ainda perto do começo), mostra as vizinhas vazias.
      const destino = this._destinoArrasto(peca, local, gesto.inicio);
      this._gradeBandeja.vazias = destino ? [destino] : this._vizinhasVazias(peca);
      return;
    }

    if (gesto.tipo === 'corredor') {
      const peca = gesto.peca;
      if (!gesto.moveu) {
        if (Math.hypot(local.x - gesto.inicio.x, local.y - gesto.inicio.y) < LIMIAR_ARRASTO) return;
        gesto.moveu = true;
        peca.arrastando = true;
        peca.paraFrente();
        Tween.removerDe(peca);
        Tween.para(peca, { scaleX: 1.12, scaleY: 1.12 }, 120, Easing.suaveSaida);
      }
      peca.x = Math.max(this._geo.corredorMinX, Math.min(this._geo.corredorMaxX, local.x));
      peca.y = this._geo.corredorCy;
      // Dedo acima da ripa: soltar devolve a peça pra bandeja (a porta acende).
      const subindo = local.y < this._geo.ripaY;
      this._gradeBandeja.portaDestaque = subindo;
      const trilha = subindo ? null : this._trilhaSobPonto({ x: peca.x, y: peca.y });
      this._realcarTrilha(trilha && !trilha.completa() ? trilha : null);
    }
  }

  _aoSoltar(ponto) {
    const gesto = this._gesto;
    this._gesto = null;
    if (!gesto || this.pausada) return;
    const local = this.mesa.globalParaLocal(ponto.x, ponto.y);
    this._realcarTrilha(null);
    if (this._gradeBandeja) {
      this._gradeBandeja.vazias = [];
      this._gradeBandeja.portaDestaque = false;
    }

    if (gesto.tipo === 'grade') {
      const peca = gesto.peca;
      if (gesto.moveu) {
        peca.arrastando = false;
        const destino = this._destinoArrasto(peca, local, gesto.inicio);
        if (!destino || !this._moverNaGrade(peca, destino)) this._voltarParaCelula(peca);
        return;
      }
      const vazias = this._vizinhasVazias(peca);
      if (vazias.length === 0) { this._sacudir(peca); return; }
      // Sempre mostra as opções, mesmo com uma só: o próximo toque escolhe a casa.
      if (this._selecionada === peca) { this._desselecionar(); return; }
      this._selecionar(peca);
      return;
    }

    if (gesto.tipo === 'corredor') {
      const peca = gesto.peca;
      peca.arrastando = false;
      if (!gesto.moveu) this._voltarCorredor(peca, gesto.xInicio);
      else if (local.y < this._geo.ripaY) this._devolverParaBandeja(peca);
      else this._soltarCorredor(peca);
      return;
    }

    if (gesto.tipo === 'corredorPorta') {
      if (!gesto.moveu && this._pecaCorredor) this._devolverParaBandeja(this._pecaCorredor);
      return;
    }

    if (gesto.tipo === 'corredorAlvo') {
      if (gesto.moveu) return;
      if (this._pecaCorredor && !gesto.trilha.completa()) this._enviarParaTrilha(this._pecaCorredor, gesto.trilha);
      else if (this._pecaCorredor) this._sacudir(gesto.trilha.pecas[gesto.trilha.indiceTopo()]);
      return;
    }

    if (gesto.tipo === 'trilha') {
      if (gesto.moveu) return;
      const peca = gesto.peca;
      if (peca.trilha.indiceTopo() === peca.indiceTrilha) this._levantarParaCorredor(peca);
      else this._sacudir(peca);
      return;
    }

    if (gesto.tipo === 'vazio') {
      if (gesto.moveu || !this._selecionada) return;
      const celula = this._celulaSobPonto(local);
      if (celula && this._passosLivres(this._selecionada, celula) > 0) {
        const peca = this._selecionada;
        this._desselecionar();
        this._moverNaGrade(peca, celula);
        return;
      }
      this._desselecionar();
    }
  }

  _cancelarGesto() {
    const gesto = this._gesto;
    this._gesto = null;
    this._realcarTrilha(null);
    if (this._gradeBandeja) {
      this._gradeBandeja.vazias = [];
      this._gradeBandeja.portaDestaque = false;
    }
    if (!gesto) return;
    if (gesto.tipo === 'grade' && gesto.moveu) {
      gesto.peca.arrastando = false;
      this._voltarParaCelula(gesto.peca);
    } else if (gesto.tipo === 'corredor' && gesto.moveu) {
      gesto.peca.arrastando = false;
      this._voltarCorredor(gesto.peca, gesto.xInicio);
    }
  }

  _selecionar(peca) {
    this._desselecionar();
    this._selecionada = peca;
    peca.selecionada = true;
    peca.paraFrente();
    Tween.removerDe(peca);
    Tween.para(peca, { scaleX: 1.15, scaleY: 1.15 }, 160, Easing.costasSaida);
    this._gradeBandeja.vazias = this._alcancaveis(peca);
  }

  _desselecionar() {
    const peca = this._selecionada;
    this._selecionada = null;
    if (this._gradeBandeja) this._gradeBandeja.vazias = [];
    if (!peca) return;
    peca.selecionada = false;
    if (!peca.emVoo) Tween.para(peca, { scaleX: 1, scaleY: 1 }, 140, Easing.suaveSaida);
  }

  _realcarTrilha(trilha) {
    for (const tr of this._trilhas) tr.destaque = tr === trilha && !tr.completa();
    // `dicaCartao: false` (Difícil): a coluna do cartão não acende junto.
    const dica = this.nivel.dicaCartao !== false;
    this.cartao.destaqueColuna = dica && trilha && !trilha.completa() ? trilha.indice : -1;
  }

  _limparAlvosTrilhas() {
    for (const tr of this._trilhas) tr.alvo = false;
    if (this._gradeBandeja) {
      this._gradeBandeja.portaAlvo = false;
      this._gradeBandeja.portaDestaque = false;
    }
  }

  /** Peça chegou ao corredor: as trilhas livres e a porta viram alvo. */
  _marcarAlvosCorredor() {
    for (const tr of this._trilhas) tr.alvo = !tr.completa();
    this._gradeBandeja.portaAlvo = true;
  }

  // --------------------------------------------------------------- caminho

  _voltarParaCelula(peca) {
    const g = this._geo;
    Tween.removerDe(peca);
    Tween.para(peca, {
      x: g.gradeCellCx(peca.coluna),
      y: g.gradeCellCy(peca.linha),
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
    }, 220, Easing.suaveSaida);
  }

  /**
   * Direção do arrasto (dominante) e, entre as casas vazias seguidas nela, a
   * MAIS PERTO de onde a peça foi solta — a peça para onde a criança largou,
   * não na ponta da fileira. Deslizar por várias casas vazias é uma sequência
   * de movimentos legais, então o gesto continua valendo; se a vizinha já
   * está ocupada, não há movimento.
   */
  _destinoArrasto(peca, local, inicio) {
    const dx = local.x - inicio.x;
    const dy = local.y - inicio.y;
    if (Math.hypot(dx, dy) < LIMIAR_ARRASTO) return null;
    let dl = 0;
    let dc = 0;
    if (Math.abs(dx) > Math.abs(dy)) dc = Math.sign(dx);
    else dl = Math.sign(dy);
    const livres = [];
    let linha = peca.linha;
    let coluna = peca.coluna;
    for (;;) {
      const cel = { linha: linha + dl, coluna: coluna + dc };
      if (!this._celulaVazia(cel)) break;
      livres.push(cel);
      linha = cel.linha;
      coluna = cel.coluna;
    }
    if (livres.length === 0) return null;
    const g = this._geo;
    const distancia = (cel) => Math.hypot(peca.x - g.gradeCellCx(cel.coluna), peca.y - g.gradeCellCy(cel.linha));
    return livres.reduce((melhor, cel) => (distancia(cel) < distancia(melhor) ? cel : melhor));
  }

  /**
   * Casas da peça até `destino` em linha reta, todas vazias? O arrasto pode
   * deslizar por várias de uma vez (cada passo é um movimento legal); o toque
   * só manda pra vizinha. Devolve quantas casas a peça anda (0 = não pode).
   */
  _passosLivres(peca, destino) {
    const dl = destino.linha - peca.linha;
    const dc = destino.coluna - peca.coluna;
    if ((dl !== 0 && dc !== 0) || (dl === 0 && dc === 0)) return 0;
    const passos = Math.abs(dl) + Math.abs(dc);
    for (let k = 1; k <= passos; k++) {
      const cel = { linha: peca.linha + Math.sign(dl) * k, coluna: peca.coluna + Math.sign(dc) * k };
      if (!this._celulaVazia(cel)) return 0;
    }
    return passos;
  }

  /**
   * Move uma peça pela grade até `destino` (vizinha, ou várias casas vazias
   * seguidas em linha reta); se o destino é a porta, a peça sai. Devolve
   * `false` sem mexer em nada quando o movimento não vale.
   */
  _moverNaGrade(peca, destino) {
    const passos = this._passosLivres(peca, destino);
    if (passos === 0) return false;
    const g = this._geo;
    this._grade[peca.linha][peca.coluna] = null;
    this._desselecionar();
    if (this._gradeBandeja) this._gradeBandeja.vazias = [];

    if (this._mesmaCelula(destino, this._porta)) {
      peca.linha = -1;
      peca.coluna = -1;
      this._pecaCorredor = peca;
      this._limparAlvosTrilhas();
      this._percorrer(peca, [
        {
          x: g.aberturaCx, y: g.gradeCellCy(this._porta.linha), ms: 130 + (passos - 1) * 60, easing: Easing.suaveSaida,
        },
        {
          x: g.aberturaCx, y: g.ripaY + g.ripaH / 2, ms: 90, easing: Easing.linear,
        },
        {
          x: g.aberturaCx, y: g.corredorCy, ms: 130, easing: Easing.suaveEntrada,
        },
      ], () => this._marcarAlvosCorredor());
      this._atualizarConfirmar();
      return true;
    }

    this._grade[destino.linha][destino.coluna] = peca;
    peca.linha = destino.linha;
    peca.coluna = destino.coluna;
    const pos = { x: g.gradeCellCx(destino.coluna), y: g.gradeCellCy(destino.linha) };
    Tween.removerDe(peca);
    peca.emVoo = true;
    this._emVoo += 1;
    this._atualizarConfirmar();
    Tween.de(peca)
      .entao({
        x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0,
      }, 140 + (passos - 1) * 60, Easing.suaveSaida)
      .chamar(() => {
        peca.emVoo = false;
        this._emVoo -= 1;
        this._atualizarConfirmar();
      });
    return true;
  }

  /** Anima `peca` por uma lista de pontos com velocidade constante (ou `ms` fixo). */
  _percorrer(peca, pontos, aoChegar) {
    peca.emVoo = true;
    this._emVoo += 1;
    this._atualizarConfirmar();
    peca.paraFrente();
    Tween.removerDe(peca);
    const tween = Tween.de(peca);
    let anterior = { x: peca.x, y: peca.y };
    pontos.forEach((p, i) => {
      const ms = p.ms ?? Math.max(60, (Math.hypot(p.x - anterior.x, p.y - anterior.y) / VELOCIDADE_CAMINHO) * 1000);
      const props = { x: p.x, y: p.y };
      if (p.rotacao !== undefined) props.rotation = p.rotacao;
      if (i === 0) { props.scaleX = 1; props.scaleY = 1; }
      tween.entao(props, ms, p.easing ?? Easing.linear);
      anterior = p;
    });
    tween.chamar(() => {
      peca.emVoo = false;
      this._emVoo -= 1;
      aoChegar?.();
      this._atualizarConfirmar();
    });
  }

  /**
   * A peça está no corredor: encaixa na posição vazia mais baixa da trilha
   * escolhida. Se a trilha encheu nesse meio-tempo, volta pro corredor.
   */
  _enviarParaTrilha(peca, trilha) {
    const g = this._geo;
    const indice = trilha.indiceVazio();
    if (indice < 0) { this._voltarCorredor(peca, peca.x); return; }
    trilha.pecas[indice] = peca;
    peca.trilha = trilha;
    peca.indiceTrilha = indice;
    peca.realce = null;
    this._pecaCorredor = null;
    this._limparAlvosTrilhas();
    this._realcarTrilha(null);

    const cx = g.trilhaCx(trilha.indice);
    this._percorrer(peca, [
      { x: cx, y: g.corredorCy, ms: 200, easing: Easing.suaveSaida },
      { x: cx, y: g.slotCy(indice), ms: 240, easing: Easing.suaveEntrada },
    ], () => {
      if (this.config.audio?.acerto) this.audio.efeito(this.config.audio.acerto);
      Tween.de(peca)
        .entao({ scaleX: 1.12, scaleY: 0.88 }, 70, Easing.suaveSaida)
        .entao({ scaleX: 1, scaleY: 1 }, 140, Easing.costasSaida);
    });
    this._atualizarConfirmar();
  }

  /** Solta a peça do corredor na trilha mais próxima (ou volta pro lugar). */
  _soltarCorredor(peca) {
    const g = this._geo;
    let trilha = this._trilhaSobPonto({ x: peca.x, y: g.corredorCy });
    if (!trilha) {
      let menor = Infinity;
      for (const tr of this._trilhas) {
        const d = Math.abs(peca.x - g.trilhaCx(tr.indice));
        if (d < menor) { menor = d; trilha = tr; }
      }
    }
    if (trilha && !trilha.completa()) {
      this._enviarParaTrilha(peca, trilha);
      return;
    }
    if (trilha) {
      this._sacudir(trilha.pecas[trilha.indiceTopo()]);
      this._voltarCorredor(peca, g.trilhaCx(trilha.indice));
      return;
    }
    this._voltarCorredor(peca, peca.x);
  }

  /** A peça do corredor volta pro lugar onde estava (ou pra coluna pedida). */
  _voltarCorredor(peca, xAlvo) {
    const g = this._geo;
    Tween.removerDe(peca);
    Tween.para(peca, {
      x: xAlvo, y: g.corredorCy, scaleX: 1, scaleY: 1,
    }, 180, Easing.suaveSaida);
  }

  /**
   * Tirar uma peça da trilha: só a do TOPO sai, e ela sobe até o corredor,
   * em cima da própria trilha. Dali a criança decide: outra trilha (ou a
   * mesma), como qualquer peça do corredor, ou de volta pra bandeja pela porta.
   */
  _levantarParaCorredor(peca) {
    const g = this._geo;
    const trilha = peca.trilha;
    trilha.pecas[peca.indiceTrilha] = null;
    peca.trilha = null;
    peca.indiceTrilha = -1;
    peca.realce = null;
    peca.linha = -1;
    peca.coluna = -1;
    this._pecaCorredor = peca;
    this._atualizarRevisaoCartao();
    this._percorrer(peca, [
      { x: g.trilhaCx(trilha.indice), y: g.corredorCy, ms: 260, easing: Easing.suaveSaida },
    ], () => this._marcarAlvosCorredor());
  }

  /**
   * A peça do corredor volta pra bandeja: corre até a abertura, sobe pela
   * porta e para na casa vazia MAIS PERTO da porta (nunca na própria porta),
   * pra criança não perder a peça de vista.
   */
  _devolverParaBandeja(peca) {
    const vazias = this._vaziasGrade({ excetoPorta: true });
    if (vazias.length === 0) { this._voltarCorredor(peca, peca.x); return; }
    const g = this._geo;
    const p = this._porta;
    const distancia = (cel) => Math.abs(cel.linha - p.linha) + Math.abs(cel.coluna - p.coluna);
    const celula = vazias.reduce((melhor, cel) => (distancia(cel) < distancia(melhor) ? cel : melhor));

    this._pecaCorredor = null;
    this._limparAlvosTrilhas();
    this._realcarTrilha(null);
    this._grade[celula.linha][celula.coluna] = peca;
    peca.linha = celula.linha;
    peca.coluna = celula.coluna;
    const msCorredor = Math.max(80, (Math.abs(peca.x - g.aberturaCx) / VELOCIDADE_CAMINHO) * 1000);
    this._percorrer(peca, [
      { x: g.aberturaCx, y: g.corredorCy, ms: msCorredor, easing: Easing.suaveSaida },
      {
        x: g.aberturaCx, y: g.ripaY + g.ripaH / 2, ms: 110, easing: Easing.linear,
      },
      {
        x: g.aberturaCx, y: g.gradeCellCy(this._porta.linha), ms: 120, easing: Easing.suaveSaida,
      },
      {
        x: g.gradeCellCx(celula.coluna), y: g.gradeCellCy(celula.linha), ms: 220, easing: Easing.suaveSaida,
      },
    ]);
    this._atualizarConfirmar();
  }

  _sacudir(peca) {
    if (!peca || peca.emVoo) return;
    const xBase = peca.trilha ? this._geo.trilhaCx(peca.trilha.indice) : peca.x;
    Tween.removerDe(peca);
    Tween.de(peca)
      .entao({ x: xBase - 7 }, 50, Easing.suaveSaida)
      .entao({ x: xBase + 7 }, 70, Easing.suave)
      .entao({ x: xBase - 4 }, 60, Easing.suave)
      .entao({ x: xBase }, 50, Easing.suaveSaida);
  }

  // ------------------------------------------------------------ confirmar

  _tabuleiroCheio() {
    return this._trilhas.every((trilha) => trilha.completa());
  }

  _atualizarConfirmar() {
    if (!this.botaoConfirmar) return;
    const pronto = this._tabuleiroCheio() && this._emVoo === 0 && !this._pecaCorredor
      && !this._aguardandoAvanco && !this.placar.encerrado;
    if (this.botaoConfirmar.habilitado !== pronto) this.botaoConfirmar.definirHabilitado(pronto);
    this.botaoConfirmar.pulse = pronto;
  }

  /**
   * Compara o tabuleiro inteiro com o cartão. Certo: estrela e, depois de
   * uma comemoração curta, cartão novo (ou fim do nível). Errado: ajuda em
   * degraus (ver doc da classe), sem nunca descontar.
   */
  _confirmar() {
    if (!this._podeMexer() || this._emVoo > 0 || this._pecaCorredor || !this._tabuleiroCheio()) return;
    this._desselecionar();

    const erradas = [];
    for (const trilha of this._trilhas) {
      trilha.pecas.forEach((peca, i) => {
        const esperado = trilha.sequencia[i];
        if (peca.forma !== esperado.forma || peca.cor !== esperado.cor) erradas.push(peca);
      });
    }

    if (erradas.length === 0) {
      this._acertouCartao();
      return;
    }

    this._tentativasErradas += 1;
    this._errosRodada += 1;
    if (this.config.audio?.erro) this.audio.efeito(this.config.audio.erro);

    const marcar = () => {
      for (const trilha of this._trilhas) {
        for (const peca of trilha.pecas) {
          const errada = erradas.includes(peca);
          peca.realce = errada ? 'revisar' : null;
          if (errada) {
            this._sacudir(peca);
          } else {
            peca.brilhoOk = 1;
            Tween.de(peca).esperar(500).entao({ brilhoOk: 0 }, 700, Easing.suave);
          }
        }
      }
      if (this._errosRodada >= 2) this._atualizarRevisaoCartao();
    };

    if (this._errosRodada >= ERROS_PARA_DEMONSTRACAO) this._mostrarDemonstracao(marcar);
    else marcar();
    this._atualizarConfirmar();
  }

  /** Colunas do cartão que piscam (2º erro em diante): as das trilhas que ainda têm peça marcada. */
  _atualizarRevisaoCartao() {
    this.cartao.colunasRevisar.clear();
    if (this._errosRodada < 2) return;
    for (const trilha of this._trilhas) {
      if (trilha.pecas.some((p) => p?.realce === 'revisar')) this.cartao.colunasRevisar.add(trilha.indice);
    }
  }

  _acertouCartao() {
    this._aguardandoAvanco = true;
    this._atualizarConfirmar();
    // O brilho da estrela (mesmo som do Material Dourado); o `vitoria` fica
    // só pra tela final, tocado pelo motor.
    if (this.config.audio?.progresso) this.audio.efeito(this.config.audio.progresso);

    // Comemoração: cada peça pula, trilha por trilha, de baixo pra cima.
    for (const trilha of this._trilhas) {
      trilha.pecas.forEach((peca, i) => {
        peca.realce = null;
        Tween.de(peca)
          .esperar(trilha.indice * 90 + i * 70)
          .entao({ scaleX: 1.25, scaleY: 1.25, brilhoOk: 1 }, 160, Easing.suaveSaida)
          .entao({ scaleX: 1, scaleY: 1 }, 220, Easing.costasSaida);
      });
    }
    this.cartao.colunasRevisar.clear();

    this.placar.acertar(1);
    this._rodadaIndex += 1;
    this._estrelas.atual = this._rodadaIndex;
    if (this.placar.encerrado) return;

    Tween.de(this).esperar(ESPERA_AVANCO).chamar(() => {
      for (const peca of this._pecas) Tween.para(peca, { alpha: 0, scaleX: 0.6, scaleY: 0.6 }, 260, Easing.suaveEntrada);
    }).esperar(300).chamar(() => {
      this._aguardandoAvanco = false;
      this._novaCartela(true);
    });
  }

  // ------------------------------------------------------- demonstração

  /**
   * 3º erro em diante: holofote no tabuleiro, as peças da criança somem, o
   * tabuleiro certo se monta em cascata e desmonta, e as peças dela voltam
   * exatamente como estavam. Nunca confirma sozinha. `aoTerminar` marca as
   * peças fora do lugar depois.
   */
  _mostrarDemonstracao(aoTerminar) {
    this._aguardandoAvanco = true;
    this._mostrarVeu(true);
    const g = this._geo;
    const profundidade = this.nivel.profundidade;
    const ocultas = [];
    const fantasmas = [];

    for (const trilha of this._trilhas) {
      for (const peca of trilha.pecas) { peca.visible = false; ocultas.push(peca); }
      trilha.sequencia.forEach((cel, i) => {
        const fantasma = new Peca(cel.forma, cel.cor, g.t);
        fantasma.interativo = false;
        fantasma.x = g.trilhaCx(trilha.indice);
        fantasma.y = g.slotCy(i);
        fantasma.scaleX = 0;
        fantasma.scaleY = 0;
        this.mesa.adicionar(fantasma);
        fantasmas.push(fantasma);
        Tween.de(fantasma)
          .esperar(i * ATRASO_ENTRE_PECAS)
          .chamar(() => { if (this.config.audio?.acerto) this.audio.efeito(this.config.audio.acerto); })
          .entao({ scaleX: 1, scaleY: 1 }, DURACAO_POP, Easing.costasSaida);
      });
    }

    const entrada = (profundidade - 1) * ATRASO_ENTRE_PECAS + DURACAO_POP;
    const saida = (profundidade - 1) * ATRASO_ENTRE_PECAS + DURACAO_SAIDA;
    Tween.de(this)
      .esperar(entrada + ESPERA_MONTADA)
      .chamar(() => {
        fantasmas.forEach((fantasma, k) => {
          Tween.de(fantasma)
            .esperar((k % profundidade) * ATRASO_ENTRE_PECAS)
            .entao({ scaleX: 0, scaleY: 0 }, DURACAO_SAIDA, Easing.suaveEntrada);
        });
      })
      .esperar(saida)
      .chamar(() => {
        for (const fantasma of fantasmas) fantasma.removerDoPai();
        for (const peca of ocultas) peca.visible = true;
        this._mostrarVeu(false);
        this._aguardandoAvanco = false;
        aoTerminar();
        this._atualizarConfirmar();
      });
  }

  _mostrarVeu(mostrar) {
    Tween.removerDe(this._veuDica);
    if (mostrar) {
      const pad = 16;
      this._veuDica.buraco = {
        x: this.mesa.x - pad, y: this.mesa.y - pad, largura: this._geo.boardW + pad * 2, altura: this._geo.boardH + pad * 2, raio: 20,
      };
      this._veuDica.paraFrente();
    }
    Tween.para(this._veuDica, { alpha: mostrar ? 1 : 0 }, 260, Easing.suave);
  }

  _celebrarCompleto() {
    if (this._celebracaoIniciada) return;
    this._celebracaoIniciada = true;
    Tween.de(this).esperar(1100).chamar(() => this._terminar(true));
  }

  // ------------------------------------------------------------------- HUD

  _pausar() {
    if (this.placar.encerrado) return;
    this._cancelarGesto();
    Tween.pausarTodos();
    this.pausada = true;
    this.pausa.abrir();
  }

  _pedirAjuda() {
    if (this.placar.encerrado || this.pausada) return;
    this._cancelarGesto();
    Tween.pausarTodos();
    this.pausada = true;
    this.ajuda.abrir();
  }

  _terminar(venceu) {
    this.irPara('resultado', {
      nivel: this.nivel,
      resultado: { ...this.placar.paraAva(venceu), erros: this._tentativasErradas },
    });
  }

  atualizar(dt) {
    if (this.pausada) {
      this.pausa.atualizar(dt);
      this.ajuda.atualizar(dt);
      return;
    }
    super.atualizar(dt);
    this._atualizarRelogio();
  }

  _atualizarRelogio() {
    if (!this._relogioTexto) return;
    const total = Math.floor(this.game.tempoJogando);
    if (total === this._relogioSegundoMostrado) return;
    this._relogioSegundoMostrado = total;
    this._relogioTexto.texto = `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }
}
