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
  `invertida`, `quase`), `dicas`, `fichasMarcadas`, `vezesPerdidas`, `temposEsgotados`, `conferencias`,
  `conferenciasCertas`, `errosDoComputador`, `errosPegos`, `rodadas`, `rodadasExtras`, `empateNoTeto`,
  `tempoPorVez`.

`errosPorTipo` diz ao professor **qual** erro a criança comete: multiplicar em cruz e somar pedem
intervenções diferentes.

---

## 8. Layout (1280 × 720)

- A **roleta** à esquerda, raio 300, centro (348, 372). Tocar em qualquer ponto da fatia escolhe o furo dela.
- O **painel** à direita (x 700 a 1244): a rodada e o placar (um cartão para cada um, o de quem joga com
  contorno azul), o relógio do Difícil, a conta num cartão branco, o aviso, e a bandeja (fichas de 104 px) ou
  os botões CERTO e ERRADO.
- Os sinais da roleta (+, ×, =) são **traços**, não letras: o "+" de fonte ficava fora do centro.
- As frações da roda menor ficam centradas na fatia, com o "×" na ponta de dentro: com a fração ao lado do
  "×", ela encostava nas divisórias (folga mínima medida de 3 px em qualquer ângulo, inclusive girando).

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

- **Narração:** só "sua vez", "vez do computador" e "muito bem" existem (lista no README do jogo).
- **Bandeja misturada no Difícil:** as fichas de várias casas juntas, como o monte do vídeo. Não testada.
- **Pegar o erro do computador valer ficha:** hoje a ficha errada só sai.
- **Os 60 s do Difícil:** um ponto de partida; medir com alunos.
