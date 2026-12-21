# Dominó das Frações — especificação

Jogo da coleção **Numerandus** (`Games/numerandus/domino-das-fracoes/`), slug `domino-das-fracoes`.
Frações para o **5º e o 6º ano**: a mesma fração em número e em desenho, frações equivalentes e comparação.

Regras, layout e retorno foram decididos num protótipo jogável antes do código (artifact "Dominó das Frações",
03/12/2026), uma parte por vez, com o retorno do humano a cada uma. Mobile primeiro, em paisagem.

---

## 1. A referência

**O vídeo** `Desktop\Nova pasta\WhatsApp Video 2026-11-22 at 23.10.44 (1).mp4` (1 min 22 s, 474×850, narrado): um
dominó de 28 pedras sobre uma mesa cinza, com uma caixa de madeira escrita "Dominó". Não há projeto Remotion.

**Transcrição** (Whisper, conferida contra os quadros do vídeo; acentos restaurados):

> Que legal, aqui eu vou brincar de dominó. Só que esse dominó segue todas as regras normais, com tudo; é o
> dominó diferente, é o dominó da fração, ok? Pode jogar até quatro jogadores, pode jogar só dois, pode jogar cada
> um com sete pedras, pode jogar com sete pedras e deixar o restante para compra. As regras são exatamente as
> mesmas. Eu vou tirar essas pedras aqui para ficar só dois jogadores, pro vídeo ser bem rapidinho. Eu vou sair,
> vou colocar aqui essa pedra para sair. É a vez do outro jogador: ele tem que jogar aqui um sexto, ou tem que
> jogar aqui três quartos. Quando eu pego aqui, deixa eu ver se ele tem um sexto ou três quartos… Achei, ele tem a
> pedrinha um sexto, então encaixou bem aqui. E assim o outro joga, tentando encaixar aqui e aqui, vai jogando até
> que o último termina suas pedras e bate o jogo, como o dominó tradicional. Só que aqui eu vou brincar e vou
> aprender com frações jogando dominó.

**A foto das pedras** (03/12/2026): cada pedra tem UMA metade com o número (numerador sobre denominador) e UMA
com o desenho. O desenho depende do denominador: metades, terços e quartos em círculo; quintos em pentágono;
sextos em hexágono. A foto também tem pedras de inteiro ("1/1", "2/2"), que ainda não entraram nos níveis.

## 2. O jogo

A criança joga contra o computador (no vídeo, de 2 a 4 jogadores). Cada pedra junta dois valores; encaixa a
pedra que tem uma metade com o valor da ponta.

- **Partida de 3 rodadas** (decisão do humano no protótipo, com base no modo "Bloquear" do paciencia.co). Em cada
  rodada as 28 pedras são embaralhadas e **distribuídas uma a uma** (uma animação: saem de um monte e voam
  alternando entre as mãos; as da criança viram de face para cima ao chegar). 7 para cada um; as outras 14 ficam
  fora da rodada.
- **Sem compra do monte** (decisão do humano): quem não tem pedra que sirva toca em **PASSAR**. PASSAR só acende
  quando nenhuma pedra serve.
- **Fim da rodada**: quando alguém **bate** (esvazia a mão) ou quando **tranca** (os dois passam seguidos). Vence a
  rodada quem tiver **menos pedras na mão** (quem bateu tem zero). Pedras iguais: a rodada é empate. Quando
  **tranca**, as pedras que sobraram para o computador se viram, **crescem** (de 26 × 54 para 64 × 132 px, ~2,5 vezes: as frações se leem no celular, pedido do humano em 04/12/2026) e ficam à mostra no alto, para a criança contar
  antes de escolher "Próxima rodada".
- **Fim da partida**: vence quem levar mais rodadas. Empatado depois das 3, até 2 **rodadas extras**; empatado nelas,
  a partida empata e fica com a criança (como na Roleta, "empatado no teto, a criança leva").
- **Estrelas** no alto à esquerda, uma por rodada: dourada = da criança, azul = do computador, cinza = empate,
  contorno = em jogo, apagada = a que vem.
- **Quem começa** a rodada: no **Fácil**, a criança, sempre. No **Médio** e no **Difícil**, quem tem a **carroça de
  maior valor** (carroça = pedra com os dois lados de mesmo valor); se só um tem carroça, ele; se ninguém tem, a
  maior fração da mão. **Quem começa abre com a pedra que decidiu a comparação** (21/12/2026): o computador abre
  com ela; a criança é OBRIGADA a abrir com ela, mas o jogo **não diz qual é**: achar a maior carroça (ou a maior
  fração) da própria mão é a atividade. Quando a criança começa, o quadro só diz que a maior carroça (ou fração) está
  com ela e pede para procurá-la; as pedras não são mostradas. Quando o computador começa, o quadro mostra as duas
  pedras lado a lado e a frase da comparação ("7/8 é maior que 3/4: o computador começa"). Soltar outra pedra na
  abertura devolve a pedra tremendo, com o aviso "Essa não é a maior carroça da sua mão" (ou "não tem a maior
  fração", sem carroça); **não conta erro**. Sem carroça, qualquer pedra com a maior fração da mão abre (duas podem
  ter a mesma). O computador sempre confere a mão dele: se ele tem a maior carroça, é ele quem começa. Se a criança
  deixar o tempo da abertura acabar (Difícil), o computador abre com a pedra da comparação dele. No Fácil a
  criança começa sempre e abre com a pedra que quiser.

## 3. A mesa

Como se joga o dominó de mesa (pedido do humano, com a foto de um dominó comum):

- A primeira pedra fica no meio, deitada; as outras **encostam metade com metade**.
- **A criança escolhe a direção** em cada ponta: a ponta mostra até três **espaços** (reto, e virar para um lado ou
  para o outro), com a seta da direção. Reto tracejado; curva pontilhada. Na curva, a pedra encosta no **lado** da
  última metade.
- Só aparecem os espaços em que a pedra **cabe** (sem passar do limite da mesa nem montar em outra). Quando um
  espaço de uma ponta cai em cima de um espaço da outra, fica só um (o reto ganha da curva). Uma ponta sem espaço
  fica fechada.
- **Toda pedra ocupa exatamente o espaço mostrado**: a carroça NÃO entra atravessada (pedido do humano: atravessada,
  ela sobrava meia pedra para fora do espaço numa curva).
- **A pedra encaixa na direção do espaço**: ela só entra se **uma das metades** tiver o valor da ponta; a metade que
  serve encosta na ponta. Quem vira a peça é a criança: se a metade que fica do lado da ponta (a pedra cai no espaço como está na mão, sem inverter) não vale o mesmo da
  ponta, a prévia fica vermelha e a peça não entra (14/12/2026); o jogo nunca gira sozinho nem mostra o lado certo. Em todos os níveis (04/12/2026), a criança também pode virar a peça com um toque na
  peça escolhida (sem botão de girar): ver a seção 4.
- **Enquadramento automático**: as pedras começam grandes (meia pedra = 1/5 da altura da mesa) e só encolhem quando a
  fila cresce, numa transição suave. O topo da mesa fica reservado para a etiqueta de retorno.
- **Pedras antigas esmaecem** (14/12/2026; ajustado em 21/12/2026): na fila, só a pedra de cada ponta (a que vai receber a próxima) fica nítida; as de trás ficam a 40% de opacidade (a transição é suave), para o foco ficar na pedra da vez. Uma pedra que deixou de ser a da ponta continua nítida por 2,5 s e só então esmaece, para a criança ver o que acabou de entrar. Antes eram as 2 mais próximas de cada ponta, e a vizinha da ponta ainda competia com ela. As pontas e os espaços não mudam.
- **Câmera** (pedido do humano): no computador, a roda do mouse amplia no ponto do cursor, os botões − e + ampliam,
  e arrastar o fundo da mesa move; no celular, pinça com dois dedos e um dedo no fundo da mesa move. O botão ⤢ volta
  ao enquadramento automático. Os gestos vêm direto dos eventos do canvas (o Input do motor é de um dedo por vez); o
  arrasto de pedra continua no Input do motor.
- **Enquadramento e câmera que desliza (21/12/2026)**: o enquadramento automático cobre a fila e os espaços **retos**
  das pontas, com folga vertical de 0,5 u. Os espaços de **curva** (pedras em pé, de altura 2) pediam altura demais e
  encolhiam a pedra à metade já com 6 pedras na mesa; sem eles, a pedra fica ~20% maior no celular deitado (mediana
  de 400 partidas simuladas do Difícil: 44 → 54 u, com 8 pedras ou mais; 48 × 24 → 58 × 29 px num celular de 844 × 390).
  Ao **escolher uma pedra** (toque ou começo do arrasto), a câmera **desliza** o mínimo (só o deslocamento, sem zoom)
  para os espaços onde ela encaixa ficarem à vista, abaixo da etiqueta; se os das duas pontas não cabem juntos, mostra
  por inteiro os da ponta que pede o menor deslize. Quando a pedra é posta, devolvida ou a vez passa, ela volta sozinha
  ao enquadramento, mas só se foi o jogo que a deslocou: se o dedo ou os botões assumiram a câmera, ela fica onde estão.
  Numa fileira reta o limite é a largura e nada muda.

## 4. A jogada da criança

- **A mão (teste de 14/12/2026)**: as pedras ficam **deitadas**, numa fileira só, como na mesa (a constante `MAO_DEITADA`, em `GameScene.js`, volta ao formato em pé trocando por `false`). Pedido do humano: em pé, cada metade tinha ~58 px e a faixa de 1064 px de largura ficava meio vazia; deitadas, 7 pedras ocupam a faixa e cada metade passa a ter ~70 px (cerca de 20% maior). O tamanho é o de 7 pedras e não muda enquanto a mão esvazia. **Mão maior (21/12/2026)**: a faixa passou a ter a largura toda da tela (1240 px), porque o PASSAR saiu de ao lado dela, e cada pedra passa de ~139 × 74 para ~164 × 88 px (cerca de 18% maior; ~89 px de largura num celular de 844 × 390). **O PASSAR agora só aparece quando precisa** (nenhuma pedra encaixa), grande (210 × 80), no meio de baixo da mesa; com jogada na mão ele nem é desenhado. Quando ele acende não há pedra para jogar, então cobrir um espaço da mesa não atrapalha; fica longe dos botões − + ⤢. O desenho do passo 4 do tutorial segue essa disposição. A faixa fica mais baixa (112 px) e a mesa ganha 30 px de altura (484). Na distribuição, a pedra do monte gira 90° no ar até pousar deitada.
- **Texto da fração maior (21/12/2026)**: o número da fração ocupa quase toda a altura da metade da pedra (a letra passou de 34% para 46% do lado da metade, ~35% maior), em todo o jogo: mão, mesa, quadros e tutorial. No celular deitado a fração da mão era a coisa mais difícil de ler.
- **Arrastar** a pedra da mão até um espaço. Durante o arraste, o espaço sob a pedra fica verde e a pedra aparece
  nele como vai ficar (contorno verde se serve, vermelho se não).
- **Tocar** numa pedra a escolhe (ela sobe); tocar num espaço a põe ali. É a alternativa ao arrasto.
- **Erro** = soltar uma pedra num espaço de uma ponta cujo valor ela não tem: a pedra volta tremendo, a ponta fica
  com contorno vermelho por um instante e a etiqueta diz o valor da ponta ("A ponta vale 3/4 e essa pedra não tem
  esse valor"; no Médio e no Difícil, "Lembre: 1/2, 2/4 e 3/6 valem o mesmo"). Soltar fora dos espaços não é erro.
- **Fácil**: depois de 3 tentativas erradas seguidas (valor errado ou metade errada), o jogo mostra UMA combinação: a pedra que serve **sobe e desce** na mão, brilha em verde e ganha um dedinho apontando; o espaço dela fica em destaque com anéis verdes que se abrem, com a mensagem do valor da ponta (só no Fácil).
- **Difícil**: 30 s por vez, numa barra no ALTO da mesa (pedido do humano). Acabou o tempo, a vez passa (conta como
  passar).
- **Giro manual (todos os níveis, 04/12/2026)**: tocar numa pedra a escolhe (ela sobe e as outras ficam
  esmaecidas, sem poluir a mão); a escolhida cresce 30% (mais evidente no celular); tocar nela de novo a vira com um giro de 180° NO PLANO, no sentido horário (14/12/2026), como quem vira um dominó
  sobre a mesa: as metades trocam de lado e os números ficam sempre de pé; a metade de cima (da esquerda, na mão
  deitada) é a que encosta na ponta. O estado lógico vale desde o toque: dá para escolher o espaço
  durante o giro. Se a metade virada não valer o mesmo, a peça não entra e o jogo pede para virar (14/12/2026; sem contar
  erro de valor); o erro de valor só acontece quando **nenhuma** metade tem o valor da ponta.

Retirados a pedido do humano no protótipo: o contorno amarelo pulsando nas pontas; o contorno verde no encaixe que
acabou de acontecer; o giro manual da pedra — que voltou (360°) para todos os níveis, como acima.

## 5. O computador

Joga uma pedra que serve, sem estratégia: segue reto quando dá; senão, vira para um lado que caiba. Não compra;
sem pedra que sirva, passa. Nunca erra. A mão dele fica no alto, virada (só o número de pedras aparece); quando a
rodada tranca, as pedras se viram, crescem (64 × 132 px, de tamanho parecido ao das da mão da criança) e ficam à mostra para a contagem da criança. A pedra dele voa da mão até o espaço
e vira de face no meio do voo.

## 6. Os níveis

| Nível | Valores | Como encaixa | Ajuda e tempo | Quem começa |
|---|---|---|---|---|
| Fácil | 1/6 · 1/4 · 1/3 · 1/2 · 2/3 · 3/4 · 5/6, uma cor por valor | mesmo valor (o desenho de 3/4 com o número 3/4) | 3 tentativas erradas: mostra uma pedra e o espaço dela | a criança |
| Médio | os mesmos, em formas equivalentes (2/4, 3/6, 2/6, 4/6), tudo vermelho | por equivalência | nenhuma | a maior carroça |
| Difícil | oitavos: 1/8 · 1/4 · 3/8 · 1/2 · 5/8 · 3/4 · 7/8, com 2/8, 4/8, 6/8 (e 2/4, 3/6) | por equivalência | nenhuma; 30 s por vez | a maior carroça |

Cores do Fácil, em matizes bem distantes (o 3/4 verde-azulado parecia o azul do 1/4, retorno do humano): 1/6
vermelho, 1/4 azul, 1/3 verde, 1/2 laranja, 2/3 roxo, 3/4 marrom, 5/6 rosa.

## 7. A nota e o AVA

**Acerto** = pedra encaixada. **Erro** = pedra solta num espaço de uma ponta que ela não serve. **Meta** = 7 pedras por
rodada combinada (21). Nota (RE-02): vitória = pedras − erros; derrota = pedras (no teto da meta).

`extras`: `rodadasCrianca`, `rodadasComputador`, `rodadasEmpatadas`, `rodadas`, `rodadasExtras`, `empateNoTeto`,
`pedrasEncaixadas`, `errosDeValor`, `passes`, `temposEsgotados`, `dicas`, `computadorComecou`, `usouCamera`,
`tempoPorVez`.

## 8. Em aberto

- **Narração**: existem "sua vez", "vez do computador" e "muito bem" (da coleção) e o **tutorial inteiro**
  (`tutorialTela1` a `5`, gravado em 14/12/2026, ainda não ouvido). Faltam as falas de rodada e de retorno.
- **Empates de rodada**: na simulação do protótipo, 27% das rodadas empataram em pedras. Uma saída seria desempatar
  pela soma das frações que sobraram (mais difícil); por enquanto, empate.
- **Pedras de inteiro** da foto ("1/1", "2/2"): fora dos níveis.
- **Pergunta no começo da rodada**: o quadro de quem começa poderia perguntar "qual carroça vale mais?" antes de
  mostrar a resposta. Não decidido.
- **Celular de verdade**: a pinça e o arraste com o dedo não foram testados num aparelho.
