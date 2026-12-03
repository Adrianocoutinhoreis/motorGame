# tutorialTela3 (tutorial-02.wav)

**Status:** 🟡 TRANSCRITA POR MÁQUINA — Whisper (faster-whisper small, offline); falta um humano ouvir

| | |
|---|---|
| Arquivo | `assets/audio/tutorial/tutorial-02.wav` |
| `id` no motor | `tutorialTela3` |
| Tipo | Narração — passo 3 do tutorial |
| Formato | WAV PCM 16 bits, 24 000 Hz, mono (pcm_s16le) |
| Duração | **4,09 s** |
| SHA-256 (16 primeiros) | `29ea1bdcf750aa6a` |
| Origem | Gravação fornecida pelo humano em 03/12/2026 na pasta `assets/audio/tutorial/`. Quem gravou/gerou e a licença **a confirmar**. Mesmo formato (24 000 Hz, mono, 16 bits) das falas de 2026 da coleção. |

## Texto esperado (o que o tutorial pede)

O motor fala `titulo + '. ' + texto` do passo 3 (`src/config.js`):

> «Escolha uma conta. Toque numa casa vazia para ver a conta.»

São 11 palavras em 4,09 s.

## Transcrição

Saída do Whisper em 03/12/2026, sem correção:

> «Escolha uma conta. Toque numa casa vazia pra ver a conta.»

Bate com o texto esperado.

## Onde é usado no jogo

Canal `speech`, pelo id `tutorialTela3`: o passo 3 do "COMO JOGAR" do menu e da AJUDA na partida (`TutorialScreen` do motor).

## Observações

- O arquivo se chama `tutorial-02.wav`, mas é o **passo 3** do tutorial: a numeração dos nomes que o humano usou NÃO é a dos passos. O vínculo é por conteúdo (conferido com o Whisper em 03/12/2026), e está em `config.assets`.
- Ele diz "pra ver a conta" (fala coloquial); o texto na tela é "para ver a conta". Sem prejuízo.

---

<!-- Ao confirmar ouvindo: troque o status acima para ✅ e preencha abaixo. -->
<!-- Ouvido e confirmado por: ________________________  em ____/____/______ -->
<!-- Origem/licença confirmada por: ________________________  em ____/____/______ -->
