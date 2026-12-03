# Roleta da Multiplicação — especificação

Jogo da coleção **Numerandus** (`Games/numerandus/roleta-da-multiplicacao/`), slug `roleta-da-multiplicacao`.
Multiplicação de frações para o **5º e o 6º ano**: a primeira faixa da coleção acima dos 8 anos.

Regras, layout e retorno foram decididos num protótipo jogável antes do código (artifact "Roleta da
Multiplicação", 18/11/2026). As medidas da roleta saíram dele.

---

## 1. A referência

Vídeo de instrução `Desktop\roleta_multiplicação\ROLETA DA MULTIPLICAÇÃO DE FRAÇÕES.mov` (43 s, 1920×1080,
narrado). Não há projeto Remotion.

**O material:** uma roleta de papelão sobre uma toalha branca, com quatro anéis. De dentro para fora:

1. o miolo com um "+" (o pino);
2. o anel **menor**, com 12 frações roxas precedidas de "×", que gira;
3. o anel **maior**, com 12 frações verdes, que gira;
4. o anel **azul**, fixo, com um "=" amarelo e um furo redondo na frente de cada fatia.

Ao lado, um monte de fichas de EVA coloridas (verde, amarelo, rosa, azul) com os resultados.

**Transcrição** (Whisper, conferida contra os quadros do vídeo):

> E agora, a nossa querida roleta da multiplicação de fração. Aqui na multiplicação de fração, a regrinha:
> numerador com numerador, denominador com denominador. 9 vezes 7, 63; 3 vezes 6, 18: 63 sobre 18. 8 vezes 6,
> 48; 5 vezes 2 vai dar 10: está na 48 sobre 10. 7 vezes 5, 35; 6 vezes 4, 24: 35 sobre 24. E assim eu vou
> preenchendo aqui tudo. Se eu estiver brincando na sala de aula, uma dupla contra outra dupla, estou com o
> cronômetro na mão, para ver quem vai terminar mais rápido, e ser um jogo emocionante, brincando, aprendendo.

O que o vídeo fixa:

- **a regra:** numerador com numerador, denominador com denominador;
- **o resultado não é simplificado:** 48/10, não 24/5;
- **a dinâmica:** dupla contra dupla, com cronômetro.

---

## 2. A jogada

Uma **rodada** é um giro e os 12 furos cobertos.

1. **O giro.** A roda menor gira (duas voltas e mais 1 a 11 fatias, no sentido horário). Quando ela para, a
   roda maior gira no sentido contrário (uma volta e mais 1 a 11 fatias). As frações impressas são as mesmas
   a partida inteira; muda o alinhamento, e com ele as 12 contas. O anel azul e a faixa do "=" não giram.
2. **A vez da criança.** Ela toca numa fatia com o furo vazio. A conta da fatia aparece em destaque
   ("a × b = ?") e a bandeja traz as fichas: a certa e as falsas. Ela **arrasta** a ficha até o furo. Tocar na
   ficha também vale.
   - Soltar fora do furo: a ficha volta, sem erro.
   - Ficha errada no furo: não encaixa, volta e fica apagada; conta 1 erro e abre a ajuda.
   - Ficha certa: encaixa (verde) e a vez acaba.
   - Ela pode trocar de fatia antes de responder; os erros da vez continuam contando.
3. **A vez do computador.** Ele escolhe um furo vazio, mostra a conta e leva uma ficha laranja até o furo.
   Uma vez em 4 a ficha é **errada** (um dos erros do nível). A criança confere: **CERTO** ou **ERRADO**.
   A ficha errada **sai** e o furo fica livre, seja qual for a resposta (calar o erro não dá vantagem).
4. As vezes se alternam, começando pela criança, até os 12 furos estarem cobertos.

**Duas rodadas.** Vence quem juntar mais fichas. Empate: uma rodada extra; empatado de novo, a criança leva
(a mesma regra do Cubra Nove e do Subtraindo o Dominó).

---

## 3. As fichas falsas

Cada ficha falsa é um erro real de quem está aprendendo. Exemplo com a conta do vídeo, 9/3 × 7/6 = **63/18**:

| Tipo | Conta errada | Ficha |
|---|---|---|
| `cruzada` | multiplicou em cruz: 9 × 6 e 3 × 7 | 54/21 |
| `soma` | somou: 9 + 7 e 3 + 6 | 16/9 |
| `invertida` | o resultado de ponta-cabeça | 18/63 |
| `quase` | um número a mais ou a menos (1 a 3) no numerador **ou** no denominador | 61/18, 63/16… |

Uma ficha falsa só entra se **valer diferente** da certa: uma equivalente (21/6) seria uma resposta certa
disfarçada. Também não se repete na bandeja. A varredura do teste confere isso em 3 000 roletas por nível.

---

## 4. Níveis

| Nível | Frações | Bandeja | Erros na bandeja | Tempo | 3º erro |
|---|---|---|---|---|---|
| Fácil | 1 a 5 | 3 fichas | soma, cruzada | livre | a ficha certa fica marcada e a criança a leva |
| Médio | 1 a 9, como no vídeo | 4 fichas | cruzada, soma, invertida | livre | a vez passa |
| Difícil | 1 a 9 | 6 fichas (2 fileiras de 3) | cruzada, soma, invertida e 2 "quase" | 60 s por vez | a vez passa |

Numerador e denominador de uma fração são sempre diferentes (sem fração igual a 1).

---

## 5. A ajuda em degraus

Por vez, a cada ficha errada:

1. **1º erro:** "NUMERADOR COM NUMERADOR, DENOMINADOR COM DENOMINADOR", com os numeradores em verde e os
   denominadores em roxo na conta e na fatia da roleta.
2. **2º erro:** as duas contas soltas, sem o resultado: "FAÇA AS DUAS CONTAS: 9 × 7 = ? E 3 × 6 = ?".
3. **3º erro:**
   - Médio e Difícil: **a vez passa**. A conta aparece resolvida e o furo fica livre.
   - Fácil: a vez **não** passa. A ficha certa fica marcada (contorno âmbar com um pulso lento) e a
     criança a leva até o furo. O jogo nunca põe a ficha por ela.

---

## 6. O relógio do Difícil

Exceção à regra "nunca use cronômetro" do `METODO-JOGOS-NUMERANDUS.md` (pedido do humano, 18/11/2026: o
vídeo usa cronômetro, e o público é de 5º e 6º ano).

- **Só no Difícil**, só na vez da criança: 60 s, a partir do começo da vez.
- Uma barra que esvazia devagar, com os segundos em letra pequena; fica âmbar nos últimos 15 s. Sem
  número piscando, sem tique-taque.
- Para na pausa e na ajuda (anda pelo `dt` da cena).
- Acabou: "O TEMPO ACABOU: A VEZ PASSA.", a conta aparece resolvida e o furo fica livre.
- O tempo esgotado **não** conta como erro: a vez já passou.

---

## 7. A nota e o AVA

- **Meta** (`totalPerguntas`): 6 fichas por rodada (metade dos furos), 12 em duas rodadas.
- **`acertos`** (RE-02): vitória = fichas da criança (até a meta) − erros, nunca abaixo de 0; derrota = as
  fichas (até a meta).
- **`erros`**: fichas erradas levadas ao furo. Conferir mal e o tempo esgotado **não** são erro.
- **Estrelas** (`config.estrelas`): vitória 5; derrota e empate no teto pela regra comum.
- **`extras`**: `fichasCrianca`, `fichasComputador`, `fichasErradas`, `errosPorTipo` (`cruzada`, `soma`,
  `invertida`, `quase`), `dicas`, `fichasMarcadas`, `vezesPerdidas`, `temposEsgotados`, `girosDaVista`, `conferencias`,
  `conferenciasCertas`, `errosDoComputador`, `errosPegos`, `rodadas`, `rodadasExtras`, `empateNoTeto`,
  `tempoPorVez`.

`errosPorTipo` diz ao professor **qual** erro a criança comete: multiplicar em cruz e somar pedem
intervenções diferentes.

---

## 8. Layout (1280 × 720)

- A **roleta** à esquerda, raio 316, centro (352, 368). Tocar em qualquer ponto da fatia escolhe o furo dela.
  (Era 300; subiu para 316 em 01/12/2026 para dar mais espaço às fichas dentro dos furos e a tudo na roleta.)
- O **painel** à direita (x 700 a 1244): o placar (um cartão para cada um, o de quem joga com contorno azul), o
  relógio do Difícil, a conta num cartão branco, o aviso, e a bandeja (fichas de 104 px) ou os botões CERTO e
  ERRADO.
- **As rodadas em estrelas** (pedido do humano, 01/12/2026, no lugar do texto "RODADA 1 DE 2"), no **canto
  superior esquerdo da tela**, longe do painel (a 1ª versão as pôs no topo do painel): uma estrela por
  rodada combinada. Mesmo com 3 estrelas e a atual no pico do pulinho, sobram 14 px até a roleta, a borda
  esquerda e o topo (conferido por conta). A que já foi é cheia e dourada; a **atual** é cheia, com brilho, um pouco maior e dá um
  pulinho (cresce 35% e volta em 0,6 s) quando a rodada começa; a que ainda virá é só o contorno cinza. Na
  **rodada extra** aparece uma 3ª estrela, **laranja**, para não se confundir com as combinadas. Sem texto, sem
  leitura. O aviso grande que anuncia a rodada ("RODADA 1", "RODADA EXTRA!", com a fala) continua em texto.
- Os sinais da roleta (+, ×, =) são **traços**, não letras: o "+" de fonte ficava fora do centro.
- **Como na roleta de verdade** (ajuste de 01/12/2026, pela foto da referência e por uma montagem do humano):
  os números giram junto com o anel e são **lidos ao longo do raio, de dentro para fora**. Na fatia do topo, a
  fração fica de lado (a barra na vertical, o numerador à esquerda); o "×" vem **depois** da fração, no lado
  de fora (na fatia do topo, acima dela); o "=" amarelo tem os dois traços ao longo do raio, lado a lado,
  logo abaixo do furo. **O "×" é fixo** (um em cada fatia, da base da roleta, pedido do humano em 01/12/2026): só as frações das duas rodas giram, e passam por baixo dos "×". **Nenhum número fica de cabeça para baixo** (pedido do humano, 01/12/2026): as frações da metade
  esquerda são viradas 180° (lidas de fora para dentro), então o texto fica sempre de lado ou em pé. Nessas
  fatias o "×" vem antes da fração, porque ele é fixo no anel de fora. **Sem animação de ajuste** (pedido do
  humano, 01/12/2026: uma 1ª versão espalhava a virada por 30° de giro; foi tirada): enquanto a roleta gira, o
  texto acompanha a fatia e, ao cruzar o topo e o fundo (onde ele está de lado), vira 180° de uma vez
  (`anguloDoTexto`, testada: nenhum ângulo de cabeça para baixo, e a única variação além do acompanhamento é a
  virada de exatamente 180°, com o texto de lado). **Nas setas da roleta**, a virada acontece só no **primeiro
  instante** de cada giro, nos dois sentidos (pedido do humano, 01/12/2026: "siga a mesma lógica do botão da
  esquerda"): as frações do topo e do fundo têm de virar em algum ponto, e com um intervalo fixo a seta da
  esquerda virava no começo (onde ninguém vê) e a da direita no último instante, quando a roleta já está parando,
  e parecia "o número mudando". Agora o sentido do último giro (`sentidoVista`) escolhe o intervalo do ângulo do
  texto: a fração que chega ao topo ou ao fundo chega sem virar, e a que sai vira no primeiro instante. Em
  repouso o topo e o fundo ficam de lado, para um lado ou para o outro conforme o último giro. A conta em
  destaque no painel continua em pé.
- **Hover e seleção** (pedido do humano, 01/12/2026): ao passar o **mouse** sobre uma fatia vazia (quando dá
  para escolher), ela ganha um azul-claro com contorno azul, o furo dela um contorno branco, e o cursor vira
  mão. Só mouse: no toque não há "passar por cima". A fatia **selecionada** fica em **azul cheio**, com as
  linhas dos anéis em branco e os números em **branco** (o "=" amarelo lê bem no azul); na ajuda do 1º erro, o
  numerador e o denominador dela ficam em verde-claro e lilás-claro (contraste de 6:1 sobre o azul).
  **Foco na fatia escolhida** (sugestão do humano, 01/12/2026): enquanto há uma fatia selecionada, o **resto da
  roleta** (o disco todo menos essa fatia) fica com um **véu cinza leve** (18% de opacidade; era 30%, e o humano pediu "levemente mais claro"), inclusive as fichas
  já postas. A fatia sob o mouse continua sem véu, para mostrar que ainda dá para trocar de fatia. O véu some
  quando a vez acaba e a seleção é limpa. É um recorte par-ímpar (disco menos as fatias) desenhado antes dos
  contornos, que ficam por cima, inteiros. Sem fatia selecionada (o giro das rodas, o tutorial), não há véu.
- **O tutorial** (que também é a ajuda dentro da partida, RE-05) tem **6 passos** desde 01/12/2026, quando as
  setas entraram (sugestão do humano: "agora temos a ajuda das setas, o tutorial tem de explicar"):
  1 a roleta gira; **2 "Gire a roleta"** (novo: "Os números estão de lado? Toque nas setas para girar a roleta
  inteira"; o dedinho toca a seta horária, que ganha cor, e a roleta inteira gira uma fatia; depois toca a
  anti-horária e ela volta, com "PARA OS DOIS LADOS."). **Nenhum número vira de repente nem fica de cabeça para
  baixo nesse passo** (humano, 01/12/2026: "os números estão mudando"): a 1ª versão repetia o giro horário com o
  sentido fixo, e 4 frações viravam bruscamente a cada toque. Agora o giro de volta é pelo outro lado e o sentido
  troca 0,01 s depois de a roleta começar a andar, como na partida (`vistaDoPassoSetas`, testada quadro a quadro);
  3 escolha uma conta; 4 arraste a ficha certa; 5 confira o computador;
  6 quem juntar mais fichas vence ("... **As estrelas mostram a rodada**", com as duas estrelas no canto, a 2ª
  acendendo no meio do passo). As falas foram renumeradas (`tutorialTela1` a `tutorialTela6`) antes de existirem as gravações. A seta do tutorial usa a mesma função de desenho da partida (`desenharSetaCurva`), só um pouco
  maior em proporção para se ver na miniatura.
- **O retorno na própria roleta** (revisão do feedback, 01/12/2026: o retorno ficava todo no painel, mas o olho
  da criança está na roleta). Como no Cubra Nove, nada pisca; tudo acontece uma vez e some em 0,9 s:
  - **Acertou** (a ficha no furo): um **anel verde** se abre em volta da ficha e apaga, o contorno da fatia
    fica verde e some junto, e a ficha dá um **pouso** (cresce 18% e volta em 0,35 s). O **número do placar**
    cresce 30% e volta (0,5 s) quando sobe, o da criança ou o do computador.
  - **Errou** (a ficha errada no furo): um **anel coral** e o contorno da fatia em coral, e o **furo balança
    de leve** (duas idas e vindas de 5 px em 0,4 s, ao longo da tangente, para ficar dentro do anel azul).
  - **Conferiu o computador:** o mesmo anel no furo dele: verde se a criança conferiu bem, coral (com o
    balanço da ficha) se conferiu mal.
  Os anéis usam tons claros (verde-menta e coral-claro): o verde e o coral escuros do resto do jogo somem sobre o
  azul da roleta (contraste de ~1,6:1). O retorno anda pelo tempo da cena, então para na pausa e na ajuda. O
  texto do painel continua: o retorno na roleta se soma a ele, não o substitui.
- **A ficha dentro do furo** (ajuste de 01/12/2026): a ficha tinha o tamanho exato do anel azul e encostava nas
  duas bordas, com o número grudado nela. Agora tem raio 19 (o anel tem 44 de largura: sobram ~3 px de cada
  lado), o número é menor (11) e fica a mais de 5 px da borda da ficha, mesmo com dois algarismos ("81/72").
- **As setas que giram a roleta inteira** (pedido do humano, 01/12/2026: para o aluno que se incomoda com a
  posição dos números, "ainda está meio torto"): **duas setas curvas** que acompanham a borda da roleta, no canto
  de cima à direita, como no desenho do humano: uma aponta para a esquerda (anti-horário) e a outra para baixo
  (horário), as pontas para fora e os rabos juntos. **Sem cor quando paradas** (cinza-ardósia, mas **100% opacas**,
  com contorno branco grosso: 5,6:1 sobre a toalha), **coloridas ao clicar** (azul cheio, como a fatia
  selecionada, e a cor fica por 0,45 s depois do clique, para o giro de 0,32 s mostrar o retorno) e, com o mouse
  por cima, num azul vivo no meio do caminho (pedido do humano, 01/12/2026). Desativadas (rodas girando, arrasto,
  pausa), esmaecidas. (Histórico: a 1ª versão eram dois botões redondos com ícone; depois, setas azuis cheias
  paradas; depois, esmaecidas paradas, que ficaram pouco visíveis. O humano pediu opacas, coloridas ao clicar e
  100% visíveis.)
  **Tamanho** (história: a 1ª versão tinha corpo de 18 px e cabeça de 34; foi para 28 e 52, para o celular; o
  humano pediu "diminua um pouco mais" e ficou em **22 px de espessura e cabeça de 40**, ~20% menor): comprimento
  de 19° da volta, a 38 px da borda da roleta (a ponta de dentro da cabeça fica a 18 px dela). **O desenho
  diminuiu, a faixa de toque não**: ela é invisível, tem ~90 px de largura, da borda da roleta até 56 px além do
  eixo da seta, e a 844×390 (o jogo reduzido a ~0,54) viram ~49 px, acima dos 44 px que um dedo precisa. As
  posições foram conferidas por conta contra a borda da tela (38 px de folga), o disco (18 px) e o painel
  (24 px); as duas faixas de toque não se sobrepõem (5° de vão). Cada toque gira a roleta inteira **uma
  fatia (30°)**, com uma animação de 0,32 s, só na tela: os furos, as contas, as fichas e a nota não mudam.
  O toque, o arrasto e o voo das fichas já levam a posição em conta (`furoSob` e `centroDoFuro` com `vista`).
  O número continua sem ficar de cabeça para baixo **na tela**, qualquer que seja a posição
  (`rotacaoDoTexto`: ângulo na tela menos a vista); a ficha no furo e o "+" do miolo ficam sempre em pé (o "+"
  girado a 45° pareceria um "×"). As setas ficam desativadas (cinza) enquanto as rodas giram, durante um
  arrasto ou o voo de uma ficha, e na pausa. A posição vale nas duas rodadas da partida e volta ao normal na
  próxima (não é lembrada no aparelho: um aparelho compartilhado não deve entregar a roleta virada a outro
  aluno). O número de giros vai ao AVA em `girosDaVista`: muitos giros podem indicar desconforto com a leitura.
- **Um anel só para os "×"** (pedido do humano, 01/12/2026): fixo, entre as duas rodas, com as próprias divisórias.
  O "×" vem logo depois da fração da roda menor, no lado de fora, e todos os anéis têm respiro.
- Raios (roleta de 252), de dentro para fora: miolo 34; **roda menor** 34–104 (fração em 90, tamanho 17);
  **anel dos "×"** 104–130 (× em 117, meio-lado 4,5, fixo); **roda maior** 130–176 (fração em 153, tamanho 30);
  faixa do "=" 176–204 (sinal em 190, traços de 18 de comprimento); anel azul 204–248 (furo em 226). Respiro
  medido por conta, em qualquer ângulo: o "×" fica a 6,1 px das duas linhas do anel dele (pedido do humano,
  01/12/2026: a 1ª versão deixava 3,6 px); a fração da roda menor, a 5,9 px das divisórias; a da roda maior, a
  8,9 px das divisórias e 9,8 px das bordas. A fração da roda menor é a mais apertada, porque cabe na largura da
  fatia, que estreita para dentro.

---

## 9. Decisões do protótipo (18/11/2026)

| Decisão | Por quê |
|---|---|
| Público de 5º e 6º ano, com frações | Fiel ao vídeo |
| Contra o computador, que a criança confere | O padrão da coleção; no vídeo, dupla contra dupla |
| Arrastar a ficha até o furo, em todos os níveis | O gesto do material; no Difícil o teclado foi descartado |
| As duas rodas giram, a menor primeiro | Deixa o sorteio visível, como o brinquedo |
| Sem botão de girar | A roleta só gira no começo da rodada |
| Cronômetro só no Difícil | Ver seção 6 |
| Fichas com espessura de EVA (falso 3D) | Pedido no protótipo |
| 2 rodadas, a ficha errada do computador só sai, opções por conta | Propostas do protótipo, assumidas na implementação; ajustáveis em `config.js` |

## 10. Em aberto

- **Narração:** existem "sua vez", "vez do computador", "muito bem" e a do **tutorial inteiro, passos 1 a 6** (gravada
  em 03/12/2026; os arquivos `tutorial-01..04` e `06` NÃO seguem a numeração dos passos, o vínculo é pelo
  conteúdo; o passo 1 é o `tutoria-001`). Faltam as da partida (lista no README do jogo).
- **Bandeja misturada no Difícil:** as fichas de várias casas juntas, como o monte do vídeo. Não testada.
- **Pegar o erro do computador valer ficha:** hoje a ficha errada só sai.
- **Os 60 s do Difícil:** um ponto de partida; medir com alunos.
