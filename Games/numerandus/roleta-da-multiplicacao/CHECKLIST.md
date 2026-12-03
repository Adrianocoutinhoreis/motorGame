# Checklist — Roleta da Multiplicação

> Passos para este jogo ser considerado **concluído**. Marque conforme avança.
> Um item que não se aplica deve ser **riscado com a justificativa**, nunca marcado por engano.
>
> Slug: `roleta-da-multiplicacao` · Criado em: 2026-11-18 · Motor: v1.4.2 (com o tema `'roleta'`)
>
> Marcado = **verificado**, por script ou olhando a captura. O que só um humano confere (ouvir,
> jogar com aluno, tablet de verdade) está aberto, com o motivo.

---

## 1. Definição

- [x] Objetivo pedagógico escrito em uma frase — `config.objetivo` e a especificação
- [x] Faixa etária confirmada e coerente com o design — 5º e 6º ano (10 a 12 anos), decisão do humano no protótipo
- [x] Mecânica descrita em até 3 frases — README, "O que é"
- [x] Níveis definidos — Fácil (até 5, 3 fichas), Médio (até 9, 4 fichas), Difícil (6 fichas, 60 s)
- [x] Condição de **vitória** definida e mensurável — mais fichas que o computador em 2 rodadas
- [x] Condição de **derrota** definida — o computador com mais fichas
- [x] `src/config.js` preenchido por inteiro (sem texto de exemplo sobrando)
- [x] **Regras educacionais conferidas** (`docs/REGRAS-EDUCACIONAIS.md`):
  - [x] RE-01 — todo texto da cena e do tutorial está em CAIXA ALTA (`textoEmCaixaAlta: true`)
  - [x] RE-02 — vitória = fichas − erros, derrota = fichas, até a meta (`notaDaPartida`, testada)
  - [x] RE-03 — a linha da unidade fica escondida (`mostrarPlacarTexto: false`, como no Cubra Nove); `unidadePlacar` declarado
  - [x] RE-04 — a cena **não** passa `estrelas`; a regra da fileira está no `config.estrelas`
  - [ ] RE-05 — a ajuda abre por cima da partida e o relógio do Difícil para junto: implementado como no Cubra Nove, **não testado** por script

## 2. Assets

- [x] Arte desenhada no canvas (roleta, frações, sinais em traço, fichas de EVA), coerente com a série
- [ ] Áudio de narração para **todo** conteúdo falado — **não**: a lista do que falta está no README
- [x] Efeitos de acerto, erro e pouso presentes (reaproveitados da coleção)
- [x] Todo asset está dentro de `assets/`, com caminho relativo (`verificar-independencia.mjs`)
- [x] Nenhuma fonte, imagem ou som vindo da internet (`verificar-independencia.mjs`)
- [x] Origem/licença de cada asset registrada no `README.md` (com as pendências da coleção)
- [x] Ficha de transcrição para cada um dos 13 áudios declarados (5 deles, os do tutorial, gravados em 03/12/2026)
- [ ] Transcrições **confirmadas ouvindo** — nenhuma foi ouvida (8 herdadas do Cubra Nove; 5 do tutorial só pelo Whisper)
- [ ] Narração do tutorial **completa** — passos 2 a 6 gravados; falta a do passo 1

## 3. Telas

- [x] **Menu** (captura `.capturas/roleta/01-menu.png`)
- [x] **Tutorial** com 6 passos desenhados com a roleta e as fichas da partida, inclusive o das setas que giram a roleta (capturas `50-tutorial-setas-*`, `51-tutorial-passo6`)
- [ ] **Seleção de nível** — 3 níveis declarados; não capturada
- [x] **Partida**: a roleta, o placar, a conta, a bandeja (capturas `02`, `03-dificil-responder`, `04-conferir`)
- [ ] **Pausa** com continuar / recomeçar / sair — implementada como no Cubra Nove; não testada por script
- [ ] **Ajuda** na partida (RE-05) — idem
- [x] **Resultado** de vitória (captura `06-resultado`, partida inteira jogada por script)
- [ ] **Resultado** de derrota — não capturado

## 4. Mecânica

- [x] Regras implementadas conforme a especificação (regras puras: 42 verificações, com as contas do vídeo)
- [x] Os dois anéis girados batem com a conta desenhada (teste "o giro desenhado bate com a conta")
- [x] Toda bandeja sai completa, com uma só ficha certa e nenhuma equivalente (varredura de 3 000 roletas por nível)
- [x] Feedback imediato de acerto (ficha verde no furo, resultado na conta, som, elogio)
- [x] Feedback imediato de erro, sem tom punitivo (a ficha volta, balança e fica apagada; a ajuda abre)
- [ ] Dificuldade dos níveis testada **de verdade** — falta aluno
- [x] `Watchdog` ligado nas fases que correm sozinhas; toda espera passa pelo `relogio` (`_depois`)
- [x] Uma partida inteira chega ao fim sem travar (jogada por script, com as esperas encurtadas)

## 5. Contrato do AVA

| Campo | Significado aqui | Valor típico |
|---|---|---|
| `totalPerguntas` | a meta: 6 fichas por rodada | 12 |
| `acertos` | vitória: fichas − erros; derrota: fichas (até 12) | 8 a 12 |
| `erros` | fichas erradas levadas ao furo | 0 a ~5 |
| `nivel` | 1 Fácil · 2 Médio · 3 Difícil | 2 |
| `jogo` | slug estável | `roleta-da-multiplicacao` |

- [x] Existe um único ponto de fim de partida (`_terminar` → `irPara('resultado', { resultado })`)
- [ ] `type` e campos validados pelo `tools/ava-teste.html` — não rodado
- [x] Derrota também registra (`registrarDerrota: true`)
- [ ] Replay sem recarregar gera exatamente 2 mensagens — não conferido

## 6. Acessibilidade

- [x] Alvos: cada fatia da roleta é tocável inteira (do miolo à borda), as fichas têm 104×104, os botões 250×88, as setas curvas da roleta com faixa de toque (invisível) de ~90 px (~49 px a 844×390, acima dos 44 px de um dedo), 5° de vão entre uma e outra
- [ ] Contraste AA medido — não medido
- [x] Cor nunca é o único portador de significado: a ficha errada fica apagada **e** balança; a conferência é escrita
- [x] Som pode ser desligado (`SoundToggle` do motor)
- [x] Nada pisca: o relógio muda de cor uma vez, sem piscar; a ficha marcada pulsa a cada 1,2 s
- [x] Um dedo por vez (motor 1.4.0)

## 7. Validação

- [x] `node tools/testes.mjs` passa (160)
- [x] `node tools/teste-regras-roleta-da-multiplicacao.mjs` passa (42)
- [x] `node tools/verificar-independencia.mjs` **aprovado** (todos os jogos, motor 1.4.2)
- [x] `node tools/teste-entrega-avulsa.mjs numerandus/roleta-da-multiplicacao` **aprovado** (57 requisições, todas locais)
- [ ] Teste de jogabilidade com ponteiro real (CDP), como o do Cubra Nove — não escrito
- [ ] Testado com **toque** real, celular em pé e tablet

## 8. Entrega

- [x] `README.md` do jogo
- [ ] Este checklist com todos os itens fechados ou justificados — abertos acima, com motivo
- [x] `node tools/build.mjs` rodado depois da última mudança no motor (1.4.2), em todos os jogos
- [ ] Zip gerado e aberto uma última vez
