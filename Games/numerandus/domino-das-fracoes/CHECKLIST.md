# Checklist — Dominó das Frações

> Passos para este jogo ser considerado **concluído**. Marque conforme avança.
> Um item que não se aplica deve ser **riscado com a justificativa**, nunca marcado por engano.
>
> Slug: `domino-das-fracoes` · Criado em: 2026-12-03 · Motor: v1.4.3 (tema `'feltro'`; auto-ajuste da amostra no seletor de níveis)
>
> Marcado = **verificado**, por script ou olhando a captura. O que só um humano confere (ouvir,
> jogar com aluno, celular de verdade) está aberto, com o motivo.

---

## 1. Definição

- [x] Objetivo pedagógico escrito em uma frase — `config.objetivo` e a especificação
- [x] Faixa etária confirmada e coerente com o design — 5º e 6º ano (10 a 12 anos)
- [x] Mecânica descrita em até 3 frases — README, "O que é"
- [x] Níveis definidos — Fácil (mesmo valor, cores), Médio (equivalentes), Difícil (oitavos, 30 s)
- [x] Condição de **vitória** definida e mensurável — mais rodadas que o computador (3, até 2 extras)
- [x] Condição de **derrota** definida — o computador com mais rodadas
- [x] `src/config.js` preenchido por inteiro (sem texto de exemplo sobrando)
- [x] Regras, layout e retorno aprovados num protótipo jogável, uma parte por vez (artifact "Dominó das Frações")
- [x] **Regras educacionais conferidas** (`docs/REGRAS-EDUCACIONAIS.md`):
  - [x] RE-01 — todo texto da cena e do tutorial está em CAIXA ALTA (`textoEmCaixaAlta: true`; a etiqueta e o quadro passam por `toUpperCase`)
  - [x] RE-02 — vitória = pedras − erros, derrota = pedras, até a meta (`notaDaPartida`, testada)
  - [x] RE-03 — a linha da unidade fica escondida (`mostrarPlacarTexto: false`); `unidadePlacar` declarado
  - [x] RE-04 — a cena **não** passa `estrelas`; a regra da fileira está no `config.estrelas`
  - [x] RE-05 — a ajuda abre por cima da partida e o relógio do Difícil para junto (testado com toque simulado: a partida e o relógio congelam, VOLTAR AO JOGO devolve)

## 2. Assets

- [x] Arte desenhada no canvas (pedras com número e desenho, espaços, estrelas, pedra virada), coerente com a série e com a foto das pedras
- [ ] Áudio de narração para **todo** conteúdo falado — o tutorial está gravado (14/12/2026); as falas de rodada e de retorno faltam (README)
- [x] Efeitos de acerto, erro e pouso presentes (reaproveitados da coleção)
- [x] Todo asset está dentro de `assets/`, com caminho relativo (`verificar-independencia.mjs`)
- [x] Nenhuma fonte, imagem ou som vindo da internet (`verificar-independencia.mjs`)
- [x] Origem/licença de cada asset registrada no `README.md` (com as pendências da coleção)
- [x] Ficha de transcrição para cada um dos 13 áudios declarados (8 copiadas da Roleta, 5 do tutorial gravados em 14/12/2026)
- [ ] Transcrições **confirmadas ouvindo** — nenhuma foi ouvida (8 herdadas; 5 do tutorial só pelo Whisper)
- [x] Narração do tutorial **completa** — os 5 passos gravados, ligados pela ordem, texto conferido com a ficha (teste)

## 3. Telas

- [x] **Menu** (captura `.capturas/domino/menu.png`)
- [x] **Tutorial** com 5 passos desenhados com as pedras da partida (capturas `tuto-0` a `tuto-4`; passo 3 atualizado em `.capturas/domino-tutorial-giro.png` e `domino-tutorial-encaixe.png`)
- [x] **Seleção de nível** — 3 níveis declarados; amostra auto-ajustada e capturada (`.capturas/domino-niveis-ajuste.png`)
- [x] **Partida**: a mesa, a mão, a mão do computador, as estrelas, PASSAR, a câmera (capturas `01-inicio`, `03-meio`)
- [x] **Quem começa** (Médio e Difícil): o quadro da comparação (captura `05-quadro`)
- [x] **Pausa** com continuar / recomeçar — testada com toque simulado no Difícil (congela a partida e o relógio, ignora toque, CONTINUAR devolve, COMEÇAR DE NOVO abre partida nova); SAIR não testado
- [x] **Ajuda** na partida (RE-05) — testada com toque simulado (ver acima)
- [x] **Resultado** de derrota (captura `02-partida-auto`, partida inteira jogada por script)
- [x] **Resultado** de vitória — capturado (partidas jogadas por ponteiro simulado: `.capturas/domino/14-med-cel-deitado.png`, 5 estrelas)

## 4. Mecânica

- [x] Regras implementadas conforme a especificação (regras puras: 24 verificações)
- [x] A mesa nunca quebra: 600 partidas ao acaso sem pedra sobreposta, fora do mundo, encostada numa metade de outro valor ou com espaços sobrepostos
- [x] Quem começa: a maior carroça, só um com carroça, ninguém com carroça, Fácil (testado)
- [x] Feedback imediato de acerto (a pedra pousa, som)
- [x] Feedback imediato de erro, sem tom punitivo (a pedra volta tremendo, a ponta fica vermelha um instante, a etiqueta diz o valor da ponta)
- [x] Giro manual nos três níveis: toque escolhe, toque de novo gira 180° no plano, sentido horário (as metades trocam de lado e ficam de pé); só encaixa a metade que a criança virou; se não servir, a prévia fica vermelha e o jogo pede para virar, sem girar sozinho (14/12/2026; falta retestar no navegador)
- [x] Trancamento: as pedras do computador se viram (180°, com animação), crescem de 26 × 54 para 64 × 132 px (legíveis a 844 × 390, captura `.capturas/domino/11-tranca-celular.png`) e ficam à mostra para a criança contar; a rodada seguinte esconde de novo (captura `.capturas/domino-trancou-revelado.png`; testado por script no navegador)
- [ ] Dificuldade dos níveis testada **de verdade** — falta aluno
- [x] `Watchdog` ligado na vez do computador; toda espera passa pelo `relogio` (`_depois`) ou por Tween
- [x] Uma partida inteira chega ao fim sem travar (jogada por script no navegador, com esperas encurtadas, erros de propósito e passes)

## 5. Contrato do AVA

| Campo | Significado aqui | Valor típico |
|---|---|---|
| `totalPerguntas` | a meta: 7 pedras por rodada combinada | 21 |
| `acertos` | vitória: pedras − erros; derrota: pedras (até 21) | 10 a 21 |
| `erros` | pedras soltas num espaço de uma ponta que elas não servem | 0 a ~5 |
| `nivel` | 1 Fácil · 2 Médio · 3 Difícil | 2 |
| `jogo` | slug estável | `domino-das-fracoes` |

- [x] Existe um único ponto de fim de partida (`_terminar` → `irPara('resultado', { resultado })`)
- [x] `type` e campos validados pelo `tools/ava-teste.html` — partidas jogadas por script dentro do iframe do host de teste: as mensagens do Fácil e do Difícil passaram em todas as regras do contrato (capturas `06-ava-teste`, `07-ava-resumo`)
- [x] Derrota também registra (`registrarDerrota: true`; as duas mensagens do teste eram derrotas)
- [x] Replay sem recarregar gera exatamente 2 mensagens — duas partidas seguidas no mesmo iframe, 2 mensagens (captura `06-ava-teste`)

## 6. Acessibilidade

- [x] Alvos: as pedras da mão têm ~60 × 124; os espaços da mesa crescem com a câmera; PASSAR 160 × 88; os botões da câmera 60 × 60
- [ ] Contraste AA medido — não medido
- [x] Cor nunca é o único portador de significado: o erro balança a pedra e escreve o valor da ponta; as cores do Fácil acompanham o número
- [x] Som pode ser desligado (`SoundToggle` do motor)
- [x] Nada pisca
- [x] Um dedo por vez no arrasto (motor 1.4.0); a pinça da câmera lê os eventos do canvas à parte

## 7. Validação

- [x] `node tools/testes.mjs` passa (160)
- [x] `node tools/teste-regras-domino-das-fracoes.mjs` passa (24)
- [x] `node tools/verificar-independencia.mjs numerandus/domino-das-fracoes` **aprovado**
- [x] `node tools/teste-entrega-avulsa.mjs numerandus/domino-das-fracoes` **aprovado** (57 requisições, todas locais)
- [x] Jogabilidade com **ponteiro simulado** pelo Input do motor (toque, arrasto, pinça, roda do mouse), partidas inteiras nos 3 níveis, no desktop e em janela de celular deitado, sem erro (04 e 14/12/2026). Não é um arquivo em `tools/`: os scripts ficaram no scratchpad da sessão; escrever um teste permanente continua aberto
- [ ] Testado com **toque** real, celular deitado e tablet (pinça e arraste)

## 8. Entrega

- [x] `README.md` do jogo
- [ ] Este checklist com todos os itens fechados ou justificados — abertos acima, com motivo
- [x] `node tools/build.mjs` rodado depois da última mudança
- [ ] Zip gerado e aberto uma última vez
