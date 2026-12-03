import { Scene } from '../core/Scene.js';
import { Node } from '../core/Node.js';
import { TextNode } from '../core/TextNode.js';
import { Tween, Easing } from '../core/Tween.js';
import { ESTADOS } from '../core/Estados.js';
import { Background } from '../ui/Background.js';
import { Panel } from '../ui/Panel.js';
import { Button } from '../ui/Button.js';
import { Mascot, mascoteVisivel } from '../ui/Mascot.js';
import { desenharIcone } from '../theme/icons.js';
import { cores, tipografia, espaco } from '../theme/tokens.js';

/**
 * Estrelas — a nota visual da partida, sempre em CINCO.
 *
 * Só existe na tela: **não vai para o AVA**. Quanto a partida vale em XP ou
 * nota é decisão do servidor (METODO A3), e o jogo não deve nem calcular isso.
 * As estrelas são retorno imediato para a criança, não avaliação.
 */
class Estrelas extends Node {
  /**
   * @param {number} quantidade estrelas preenchidas
   * @param {{total?: number, tamanho?: number}} opcoes
   *   `total` é quantas estrelas a fileira desenha (padrão `Estrelas.TOTAL`).
   */
  constructor(quantidade, opcoes = {}) {
    const total = Math.max(1, Math.round(opcoes.total ?? Estrelas.TOTAL));
    const tamanho = opcoes.tamanho ?? Estrelas.ALTURA_PADRAO;
    super({ largura: Estrelas.larguraDe(total, tamanho), altura: tamanho, ...opcoes });
    this.total = total;
    this.tamanho = tamanho;
    // Recorta: preenchida a mais que o total desenharia fora da fileira.
    this.quantidade = Math.max(0, Math.min(Math.round(quantidade) || 0, total));
    this._escalas = new Array(total).fill(0);
  }

  /**
   * Largura que a fileira vai ocupar. Existe porque quem centraliza precisa do
   * número ANTES de instanciar (o Node só sabe sua largura depois de criado).
   */
  static larguraDe(total, tamanho = Estrelas.ALTURA_PADRAO) {
    return tamanho * total + 12 * (total - 1);
  }

  /**
   * Lado da estrela, e portanto a altura da fileira. Público porque quem
   * centraliza o bloco "título + estrelas" precisa do número antes de instanciar.
   */
  static ALTURA_PADRAO = 76;

  /**
   * Quantas estrelas a fileira tem — **cinco, em qualquer jogo e qualquer meta**.
   *
   * Cinco porque é a escala que a criança já reconhece de fora do jogo, e fixo
   * porque uma fileira de tamanho variável obriga a ler DOIS números (quantas
   * acesas de quantas) antes de saber se foi bem. Com o total sempre igual, a
   * quantidade de ouro na tela é a mensagem inteira.
   */
  static TOTAL = 5;

  animar() {
    // O atraso encolhe conforme a fileira cresce: com 220 ms fixos, cinco
    // estrelas levariam 1,5 s para terminar de aparecer, e uma criança de 4 anos
    // já teria tocado em algum botão antes do fim da comemoração.
    const atraso = Math.min(220, 700 / this.total);
    for (let i = 0; i < this.total; i++) {
      if (i < this.quantidade) {
        const alvo = { v: 0 };
        Tween.de(alvo)
          .esperar(atraso * i)
          .entao({ v: 1 }, 380, Easing.costasSaida);
        this._alvos ??= [];
        this._alvos.push({ i, alvo });
      } else {
        this._escalas[i] = 1; // a vazia já aparece, em contorno
      }
    }
    return this;
  }

  atualizar(dt) {
    super.atualizar(dt);
    for (const item of this._alvos ?? []) this._escalas[item.i] = item.alvo.v;
  }

  desenhar(ctx) {
    const passo = this.tamanho + 12;
    for (let i = 0; i < this.total; i++) {
      const ganha = i < this.quantidade;
      ctx.save();
      ctx.translate(i * passo + this.tamanho / 2, this.tamanho / 2);
      if (!ganha) {
        ctx.save();
        ctx.globalAlpha *= 0.35;
        ctx.translate(-this.tamanho / 2, -this.tamanho / 2);
        desenharIcone(ctx, 'estrela', this.tamanho, cores.tintaSuave, 2);
        ctx.restore();
      } else {
        const e = this._escalas[i];
        ctx.scale(e, e);
        ctx.translate(-this.tamanho / 2, -this.tamanho / 2);
        desenharIcone(ctx, 'estrela', this.tamanho, cores.atencao, 2);
      }
      ctx.restore();
    }
  }
}

/**
 * LinhaTempo — ícone de relógio + "TEMPO mm:ss", centrado como UM BLOCO.
 *
 * Existe porque um `Icone` e um `TextNode` lado a lado, cada um na sua
 * própria coordenada fixa, só ficam centrados por coincidência: a largura do
 * texto muda ("TEMPO 0:04" e "TEMPO 12:31" não pesam igual), e coordenadas
 * fixas centralizam para UM valor só, ficando visivelmente deslocadas para
 * qualquer outro (foi o defeito visto: "0:04" descentralizado no jogo real).
 * Aqui os dois se desenham juntos, num só `desenhar()`, medindo o texto de
 * verdade (`ctx.measureText`) antes de posicionar — por isso o grupo inteiro
 * fica centrado em `this.x` não importa quantos dígitos o tempo tenha.
 */
class LinhaTempo extends Node {
  constructor(texto, opcoes = {}) {
    const tamanhoIcone = opcoes.tamanhoIcone ?? 24;
    super({ largura: 0, altura: tamanhoIcone, ...opcoes });
    this.texto = texto;
    this.tamanhoIcone = tamanhoIcone;
    this.tamanhoTexto = opcoes.tamanhoTexto ?? tipografia.apoio;
    this.peso = opcoes.peso ?? tipografia.pesoForte;
    this.cor = opcoes.cor ?? cores.tintaSuave;
    this.espaco = opcoes.espaco ?? 10;
  }

  desenhar(ctx) {
    ctx.font = `${this.peso} ${this.tamanhoTexto}px system-ui, -apple-system, "Segoe UI", Arial, sans-serif`;
    const larguraTexto = ctx.measureText(this.texto).width;
    const larguraTotal = this.tamanhoIcone + this.espaco + larguraTexto;
    const inicioX = -larguraTotal / 2;

    ctx.save();
    ctx.translate(inicioX, 0);
    desenharIcone(ctx, 'relogio', this.tamanhoIcone, this.cor, 2.2);
    ctx.restore();

    ctx.save();
    ctx.fillStyle = this.cor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.texto, inicioX + this.tamanhoIcone + this.espaco, this.tamanhoIcone / 2);
    ctx.restore();
  }
}

/**
 * Quantas das cinco estrelas este resultado acende — **um quinto da meta por
 * estrela**, sobre a pontuação que a mesma tela mostra e que vai para o AVA.
 *
 * Está separada da tela, e exportada, por um motivo prático: é a única regra da
 * `ResultScreen` que produz um NÚMERO, e um número se prova sem navegador.
 * Enquanto ela morava dentro de `aoEntrar`, a única verificação possível era
 * abrir o jogo e contar estrelas na captura.
 *
 * @param {{acertos?: number, totalPerguntas?: number}} resultado o payload do AVA
 * @returns {number} 0 a `Estrelas.TOTAL`
 */
export function estrelasDoResultado(resultado) {
  const meta = Number(resultado?.totalPerguntas) || 0;
  const pontos = Number(resultado?.acertos) || 0;
  // Sem meta declarada não há fração de meta, e inventar uma nota seria pior do
  // que não dar nenhuma: a fileira vazia ao menos não afirma nada falso.
  if (meta <= 0) return 0;
  const fracao = Math.max(0, Math.min(1, pontos / meta));
  return Math.floor(fracao * Estrelas.TOTAL);
}

/**
 * As estrelas que a tela acende: a regra comum (`estrelasDoResultado`), a menos que o jogo declare a dele
 * em `config.estrelas(resultado, padrao)`.
 *
 * O gancho existe para jogos em que a regra comum não combina com o desfecho. No Cubra Nove vence quem
 * cobre MAIS casas, não quem completa a meta, e a nota da vitória ainda desconta os erros (RE-02): uma
 * vitória podia acender 0 estrelas enquanto uma derrota acendia 2. Lá, vitória dá 5 (pedido do humano,
 * 17/11/2026). A NOTA do AVA não muda: o gancho só decide o desenho da fileira.
 *
 * Sem o gancho (todos os outros jogos), nada muda. Um gancho que falhe ou devolva algo que não é número
 * cai na regra comum; o valor é arredondado e preso entre 0 e `Estrelas.TOTAL`.
 *
 * @param {object} resultado o payload do AVA
 * @param {object} [config] a configuração do jogo
 * @returns {number} 0 a `Estrelas.TOTAL`
 */
export function estrelasDaTela(resultado, config) {
  const padrao = estrelasDoResultado(resultado);
  if (typeof config?.estrelas !== 'function') return padrao;
  let n;
  try {
    n = Number(config.estrelas(resultado ?? {}, padrao));
  } catch (err) {
    console.error('[motor] config.estrelas falhou; a tela usa a regra comum:', err);
    return padrao;
  }
  if (!Number.isFinite(n)) return padrao;
  return Math.max(0, Math.min(Estrelas.TOTAL, Math.round(n)));
}

/**
 * ResultScreen — fim de partida: vitória ou derrota.
 *
 * É o ponto ÚNICO de registro no AVA. O `Game` dispara o `AvaBridge` ao entrar
 * neste estado e o re-arma ao sair — o que implementa a borda de subida/descida
 * do METODO.md (B3.5): uma partida levada ao fim conta uma vez, um replay conta
 * de novo, e ficar parado nesta tela nunca duplica o registro.
 *
 * Sucede o `FeedbackSOS` dos originais (um MovieClip "Acerto"/"Erro" com
 * sim/não), com duas correções: a derrota também é reconhecida com dignidade
 * (mostra o quanto o aluno avançou, em vez de só "errou"), e "não" não fecha a
 * janela do navegador — volta ao menu, que é o que funciona dentro do iframe.
 */
export class ResultScreen extends Scene {
  aoEntrar() {
    this.estado = ESTADOS.RESULTADO;
    const { largura: L, altura: A, config } = this;

    const resultado = this.game.dados.resultado ?? {
      acertos: 0, erros: 0, totalPerguntas: 0, nivel: 1, vitoria: false,
    };
    /**
     * Empate — terceiro estado, além de vitória/derrota.
     *
     * O contrato do AVA continua BINÁRIO: `vitoria` nunca ganha um terceiro
     * valor (docs/CONTRATO-AVA.md). Um jogo com adversário (o Jogo da Velha é
     * o primeiro) manda `vitoria: false` mais `extras.empate: true` — é só
     * esse sinalizador, dentro do `payload` cru que já carrega campos por
     * jogo (`blocosEmpilhados` etc.), que esta tela lê para escolher entre
     * "perdeu" e "empatou". Nenhum jogo hoje manda `extras.empate`, então
     * este ramo nunca é tomado por eles — comportamento inalterado.
     */
    const empatou = !!resultado.extras?.empate;
    const venceu = !empatou && !!resultado.vitoria;
    // Ver o comentário abaixo, junto do `Background`: temas de INTERIOR não
    // ganham céu de vitória/derrota, usam a própria cor do tema nos três
    // desfechos. Esta declaração tinha sumido de uma edição anterior — sem
    // ela, qualquer jogo que NÃO defina `config.corCeuTopo`/`corCeuBase`
    // (a maioria) cairia num `ReferenceError` (`temaInterior is not defined`)
    // bem aqui, na primeira linha da tela de resultado.
    const temaInterior = ['quadro', 'bingo', 'quarto', 'trilhas', 'espaco', 'mesa', 'feltro', 'tabuleiro', 'cabo', 'madeira', 'roleta'].includes(config.tema ?? 'construcao');

    // Mesmo canteiro de obras do menu e da partida, em vez de um céu vazio.
    // A tela de resultado é a última coisa que a criança vê da atividade; com
    // céu limpo e nada mais, ela parecia pertencer a outro jogo. Com a cidade,
    // o chão e os andaimes atrás, ela fecha o lugar onde a torre foi construída.
    //
    // O céu segue distinguindo os três desfechos — na derrota fica encoberto,
    // não cinza-morto: perder não pode parecer castigo (docs/DESIGN.md). No
    // empate o céu é claro, como na vitória, mas SEM sol: nem festa, nem
    // tempestade — um empate contra a CPU não é um fracasso.
    //
    // **Exceto nos temas de INTERIOR** ('quadro', 'bingo', 'quarto'): o azul
    // de vitória/o cinza de derrota são o vocabulário de um céu ao ar livre
    // (campo, canteiro de obras), e um quadro-negro, uma sala de bingo ou um
    // quarto de leitura não têm céu — trocar para ele na tela final quebraria
    // a continuidade com a parede/lousa do menu e da partida. Ali o
    // `Background` usa a PRÓPRIA cor do tema nos três desfechos (é o padrão
    // dele para cada tema, sem passar `corCeuTopo`/`corCeuBase`), e quem segue
    // diferenciando vitória de derrota é o título, a cor dele e as estrelas.
    // O sol NÃO entra aqui: o `Background` recusa o sol nesses temas mesmo
    // quando `mostrarSol: true` é passado (pedido do humano) — nenhum deles
    // tem sol, nem na vitória.
    this.adicionar(new Background({
      largura: L,
      altura: A,
      tema: config.tema ?? 'construcao',
      corCeuTopo: config.corCeuTopo ?? (temaInterior ? undefined : ((venceu || empatou) ? cores.ceuProfundo : '#94A3B8')),
      corCeuBase: config.corCeuBase ?? (temaInterior ? undefined : ((venceu || empatou) ? cores.ceu : '#CBD5E1')),
      mostrarSol: venceu,
      mostrarDecoracoes: config.mostrarDecoracoes ?? true,
      mostrarChao: config.mostrarChao ?? (config.tema !== 'cabo'),
    }));

    // O painel precisa deixar espaço para a fileira de botões ABAIXO dele sem
    // sair da área lógica: painel + margem + botão (88) tem de caber em `A`.
    const larguraPainel = Math.min(760, L - espaco.xl * 2);
    const alturaPainel = Math.min(430, A - espaco.xl * 2 - 120);

    // O BLOCO INTEIRO (painel + respiro + botões) é quem centraliza na tela,
    // não o painel sozinho. Estava `painel.y = (A - alturaPainel) / 2`, que
    // centraliza só o painel e finge que os botões abaixo dele não ocupam
    // espaço — o grupo inteiro nascia empurrado pra cima, com uma sobra de
    // céu enorme no topo e os botões quase colados no chão embaixo (visto no
    // print: 145px de folga em cima contra 25px embaixo). Reservando a altura
    // do botão E do respiro ANTES de centralizar, o grupo fica com a mesma
    // folga dos dois lados.
    const ALTURA_BOTAO = 88;
    const alturaBlocoTotal = alturaPainel + espaco.lg + ALTURA_BOTAO;
    const yBlocoTopo = (A - alturaBlocoTotal) / 2;

    const painel = new Panel({
      largura: larguraPainel,
      altura: alturaPainel,
      x: (L - larguraPainel) / 2,
      y: yBlocoTopo,
    });
    this.adicionar(painel);

    // ----------------------------------------------------- cabeçalho + nota
    //
    // Título, estrelas e placar são UM bloco, centrado no painel. Antes o título
    // nascia colado no topo (`espaco.lg`) e o placar era ancorado em
    // `alturaPainel * 0.55` — dois pontos independentes, então mexer em um
    // desequilibrava o outro. Agora as três alturas saem de um cálculo só.
    //
    // O tempo (quando `config.mostrarTempo` está ligado) entra ACIMA do
    // título, não abaixo do placar — é o que a criança viu primeiro nascer no
    // HUD durante a partida (o mesmo ícone de relógio), então aqui ele abre a
    // tela, e o título "MUITO BEM!" continua sendo a peça central, sem
    // disputar espaço com um número secundário logo abaixo dele.
    const mostrarTempo = !!(config.mostrarTempo && Number.isFinite(resultado.tempoSegundos));
    const PASSO_TITULO = tipografia.titulo * 1.5;
    const PASSO_ESTRELAS = Estrelas.ALTURA_PADRAO + espaco.md;
    const PASSO_TEMPO = mostrarTempo ? tipografia.apoio * 1.8 : 0;
    // A linha do placar ("3 CARTÕES") é opcional: `config.mostrarPlacarTexto:
    // false` a esconde (só as estrelas ficam) e o bloco continua centrado.
    // Padrão `true` — nenhum jogo existente muda.
    const mostrarPlacarTexto = config.mostrarPlacarTexto !== false;
    const ALTURA_BLOCO = PASSO_TEMPO + PASSO_TITULO + PASSO_ESTRELAS
      + (mostrarPlacarTexto ? tipografia.subtitulo * 1.3 : 0);
    const yTopoBloco = (alturaPainel - ALTURA_BLOCO) / 2;
    const yTitulo = yTopoBloco + PASSO_TEMPO;

    const titulo = empatou ? 'Empatou!' : (venceu ? 'Muito bem!' : 'Quase lá!');
    painel.adicionar(new TextNode(titulo, {
      x: larguraPainel / 2,
      y: yTitulo,
      tamanho: tipografia.titulo,
      peso: tipografia.pesoForte,
      // Âmbar para o empate, e não mais um segundo azul quase igual ao da
      // derrota (`cores.primariaEscura` × `cores.primaria` só divergiam no
      // código-fonte, não no olho). Com o tema 'quadro' também tirando a
      // diferença de céu entre os dois (ver acima), a cor do título passou a
      // ser a única pista visual restante — precisa realmente destoar.
      cor: empatou ? cores.atencao : (venceu ? cores.acerto : cores.primaria),
      alinhamento: 'center',
    }));

    // **Cinco estrelas, sempre**, preenchidas pelo PERCENTUAL DA META que a
    // pontuação alcançou — um quinto da meta por estrela.
    //
    // Três desenhos moraram aqui, e vale registrar todos para o quarto não
    // repetir nenhum:
    //
    //  1. Eram sempre TRÊS, vindas de `ScoreSystem.estrelas`, que derivava dos
    //     erros. A fileira era o medidor de vidas com outra roupa: dava para
    //     completar a meta e ver uma estrela só.
    //  2. Passaram a ser uma por pergunta preenchida pelo ACERTO BRUTO — e aí
    //     encheram sempre. Como vencer exige acertar a meta inteira, toda
    //     vitória virava nota máxima: "5 de 5" com duas quedas pelo caminho.
    //  3. Uma por pergunta preenchida pela PONTUAÇÃO, com queda para a nota de
    //     0 a 3 acima de 6 perguntas — porque 20 estrelas não caberiam no
    //     painel. Isso deu DUAS escalas no mesmo lugar: o Jogo dos Blocos
    //     mostrava 5 estrelas e o Jogo das Formas 3, sem que nada na tela
    //     explicasse por quê, e cada jogo com meta grande tinha de calcular a
    //     própria nota (havia duas fórmulas de "0 a 3" divergentes no repo).
    //
    // Agora a fileira tem tamanho fixo e o cálculo é UM, aqui, sobre os mesmos
    // campos que a tela já mostra e que vão para o AVA — o jogo não passa mais
    // nota nenhuma. Meta 5 dá exatamente o que dava antes (um ponto = uma
    // estrela), então o piloto não muda de comportamento.
    //
    // `Math.floor` de propósito: a quinta estrela exige a meta INTEIRA. Com
    // arredondamento, 90% da meta acenderia as cinco e a tela voltaria a dizer
    // "nota máxima" para uma partida incompleta, que é o defeito que a regra
    // RE-02 existe para impedir. O preço é o outro extremo: abaixo de 20% da
    // meta a fileira fica vazia. É aceitável porque a linha de baixo diz o
    // progresso na unidade ("2 pontos"), e porque o desenho anterior era mais
    // severo — zerava abaixo de 30%.
    const pontos = Number(resultado.acertos) || 0;
    // Um jogo pode declarar a própria regra em `config.estrelas` (ver `estrelasDaTela`).
    const estrelasCheias = estrelasDaTela(resultado, config);

    const estrelasNode = new Estrelas(estrelasCheias, {
      total: Estrelas.TOTAL,
      x: (larguraPainel - Estrelas.larguraDe(Estrelas.TOTAL)) / 2,
      y: yTitulo + PASSO_TITULO,
    });
    painel.adicionar(estrelasNode.animar());

    // -------------------------------------------------------------- placar
    //
    // **O placar diz a UNIDADE, não uma fração.** Esta linha dizia
    // "${acertos} de ${totalPerguntas}", e no Jogo das Formas isso produzia
    // **"13 de 12"** — uma fração impossível, anunciada como conquista.
    //
    // Não era erro de conta: a pontuação pode PASSAR da meta, porque um combo
    // resolve vários blocos de uma vez e o bloco-estrela vale 2 (REGRAS do jogo,
    // seção 4.4). Vencer é *atingir* a meta, não *empatar* com ela.
    //
    // O defeito era o "de N": ele promete que N é o máximo. Onde o total é o teto
    // exato — o Jogo dos Blocos, meta 5, cinco blocos e nada mais — a fração
    // fechava; onde não é, ela mente. Dizer "13 PONTOS" é verdade nos dois casos,
    // e é o que uma criança de 4 a 7 anos entende sem precisar comparar dois
    // números.
    //
    // A meta não desaparece da vida da criança: ela é anunciada na escolha de
    // nível ("3 formas · 12 pontos") e acompanhada pela barra durante a partida.
    // No fim, o que a tela precisa fazer é comemorar o que foi feito.
    //
    // Para o AVA nada muda: `acertos`, `erros` e `totalPerguntas` seguem indo
    // inteiros e crus na mensagem. Quanto a partida vale é do servidor (METODO A3).
    //
    // `pontos` está declarado junto com o cálculo das estrelas, acima: é o mesmo
    // número alimentando as duas leituras, e separá-los era o caminho curto para
    // a fileira dizer uma coisa e a linha dizer outra.
    //
    // A UNIDADE ("ponto"/"pontos") é opcionalmente trocável por
    // `config.unidadePlacar: { singular, plural }` — sem isso no config, o
    // comportamento de todo jogo continua exatamente o mesmo de antes. Existe
    // porque nem todo jogo pontua de verdade: o Bingo soma ACERTOS (respostas
    // certas), não pontos por combo/bônus, e "8 pontos" mentia sobre o que os
    // 8 eram. A REGRA (RE-03: a unidade, não uma fração) não muda — só a
    // palavra que nomeia essa unidade.
    const unidade = config.unidadePlacar ?? { singular: 'ponto', plural: 'pontos' };
    if (mostrarPlacarTexto) {
      painel.adicionar(new TextNode(
        `${pontos} ${pontos === 1 ? unidade.singular : unidade.plural}`,
        {
          x: larguraPainel / 2,
          y: yTitulo + PASSO_TITULO + PASSO_ESTRELAS,
          tamanho: tipografia.subtitulo,
          peso: tipografia.pesoForte,
          cor: cores.tinta,
          alinhamento: 'center',
        },
      ));
    }

    /**
     * Tempo da partida — LINHA OPCIONAL, `config.mostrarTempo` (padrão
     * `false`): sem isso no config, nenhum jogo muda de comportamento. Nasceu
     * do Jogo da Ordenação, onde quanto tempo o aluno levou é uma informação
     * relevante (não há derrota nem meta de tempo, então o placar sozinho diz
     * pouco sobre o desempenho). Não é REGRA nova — é dado opcional que só o
     * jogo que pedir mostra, igual `unidadePlacar` acima.
     *
     * **Ícone + rótulo, não só o número.** A primeira versão desta linha era
     * só "0:07" sem contexto. O relógio (mesmo ícone do cronômetro ao vivo da
     * partida) mais a palavra "TEMPO" fecham essa lacuna.
     *
     * **Acima do título, não abaixo do placar** (pedido do humano): usa
     * `PASSO_TEMPO`/`yTopoBloco`, já reservados no cálculo do bloco acima —
     * por isso o título e as estrelas não precisam saber que esta linha existe.
     */
    if (mostrarTempo) {
      const total = Math.max(0, Math.round(resultado.tempoSegundos));
      const min = Math.floor(total / 60);
      const seg = total % 60;
      const tempoTexto = `TEMPO ${min}:${String(seg).padStart(2, '0')}`;
      const tamanhoIconeTempo = 24;
      const yTempo = yTopoBloco + PASSO_TEMPO * 0.55;
      painel.adicionar(new LinhaTempo(tempoTexto, {
        x: larguraPainel / 2,
        y: yTempo - tamanhoIconeTempo / 2,
        tamanhoIcone: tamanhoIconeTempo,
        cor: cores.tintaSuave,
      }));
    }

    // ------------------------------------------------------------- mascote
    // Agora que há chão atrás, o mascote se apoia nele: 0.82 é a linha do
    // horizonte do `Background` no tema construção, e descontar meia altura põe
    // os pés nela. Sem isso a arte (um busto recortado na coxa) ficava flutuando
    // no céu. É o mesmo acoplamento manual já anotado para a base da torre em
    // `GameScene`: se o horizonte mudar no motor, isto precisa acompanhar.
    const tamanhoMascote = 230;
    this.mascote = mascoteVisivel(config, 'resultado') ? new Mascot({
      tamanho: tamanhoMascote,
      x: L / 2 - larguraPainel / 2 - 24,
      y: A * 0.82 - tamanhoMascote / 2,
      expressao: empatou ? 'pensando' : (venceu ? 'comemorando' : 'triste'),
      imagem: this.loader.imagem(config.mascote?.asset),
    }) : null;
    if (this.mascote) this.adicionar(this.mascote);

    // ------------------------------------------------------------- botões
    const niveis = config.niveis ?? [];

    // Larguras NATURAIS (320 + 220 + 220, como sempre foi). Em toda tela
    // LARGA (1280, o padrão da coleção inteira) a fileira de 3 botões cabe
    // folgada e o fator abaixo dá exatamente `1` — nada muda. Só encolhe
    // numa tela mais estreita (ex.: formato retrato), onde 760px de botões
    // lado a lado vazariam pra fora do palco.
    const especificacoes = [
      {
        rotulo: 'JOGAR DE NOVO', icone: 'reiniciar', largura: 320, variante: 'primario',
        aoTocar: () => this.irPara('jogando', { nivel: this.game.dados.nivel }),
      },
      ...(niveis.length > 1 ? [{
        rotulo: 'NÍVEIS', largura: 220, variante: 'secundario', aoTocar: () => this.irPara('niveis'),
      }] : []),
      {
        rotulo: 'MENU', icone: 'casa', largura: 220, variante: 'suave', aoTocar: () => this.irPara('menu'),
      },
    ];

    const larguraDisponivel = L - espaco.xl * 2;
    const somaGaps = (especificacoes.length - 1) * espaco.md;
    const somaNatural = especificacoes.reduce((s, e) => s + e.largura, 0);
    const fatorEncolher = Math.min(1, (larguraDisponivel - somaGaps) / somaNatural);

    const botoes = especificacoes.map((esp) => new Button({
      rotulo: esp.rotulo,
      icone: esp.icone,
      largura: Math.round(esp.largura * fatorEncolher),
      // O texto (`tamanhoTexto`) não encolhe sozinho com a largura do botão —
      // sem isso, "JOGAR DE NOVO" vazava pro lado numa tela estreita, mesmo
      // com a largura do BOTÃO já corrigida. Em tela larga `fatorEncolher`
      // é `1`, então o tamanho continua exatamente `tipografia.corpo`.
      tamanhoTexto: Math.round(tipografia.corpo * fatorEncolher),
      altura: 88,
      variante: esp.variante,
      audio: this.audio,
      somToque: config.audio?.clique,
      aoTocar: esp.aoTocar,
    }));

    const larguraTotal = botoes.reduce((s, b) => s + b.largura, 0) + (botoes.length - 1) * espaco.md;
    let cursorX = (L - larguraTotal) / 2;
    const yBotoes = yBlocoTopo + alturaPainel + espaco.lg;

    for (const botao of botoes) {
      // Button ancora no centro: soma metade da largura ao posicionar.
      botao.x = cursorX + botao.largura / 2;
      botao.y = yBotoes + botao.altura / 2;
      cursorX += botao.largura + espaco.md;
      this.adicionar(botao);

      botao.alpha = 0;
      Tween.de(botao).esperar(500).entao({ alpha: 1 }, 300, Easing.suaveSaida);
    }

    // ------------------------------------------------------------- áudio
    const somFim = empatou
      ? config.audio?.empate
      : (venceu ? config.audio?.vitoria : config.audio?.derrota);
    if (somFim) this.audio.efeito(somFim);
    const falaFim = empatou
      ? config.audio?.falaEmpate
      : (venceu ? config.audio?.falaVitoria : config.audio?.falaDerrota);
    // Sem fala declarada no config, a tela fica em silêncio: o efeito acima
    // já toca (quando existir), e o motor não sintetiza voz.
    const textoFala = empatou
      ? 'Empatou! Foi por pouco!'
      : (venceu ? 'Muito bem! Você conseguiu!' : 'Quase! Vamos tentar de novo?');
    this.audio.falar(falaFim ?? null, { texto: textoFala });
  }

}
