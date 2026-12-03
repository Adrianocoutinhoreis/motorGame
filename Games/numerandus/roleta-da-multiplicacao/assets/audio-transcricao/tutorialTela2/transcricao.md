# tutorialTela2 (tutorial-01.wav)

**Status:** 🟡 TRANSCRITA POR MÁQUINA — Whisper (faster-whisper small, offline); falta um humano ouvir

| | |
|---|---|
| Arquivo | `assets/audio/tutorial/tutorial-01.wav` |
| `id` no motor | `tutorialTela2` |
| Tipo | Narração — passo 2 do tutorial |
| Formato | WAV PCM 16 bits, 24 000 Hz, mono (pcm_s16le) |
| Duração | **5,62 s** |
| SHA-256 (16 primeiros) | `d659f151f39d5dcb` |
| Origem | Gravação fornecida pelo humano em 03/12/2026 na pasta `assets/audio/tutorial/`. Quem gravou/gerou e a licença **a confirmar**. Mesmo formato (24 000 Hz, mono, 16 bits) das falas de 2026 da coleção. |

## Texto esperado (o que o tutorial pede)

O motor fala `titulo + '. ' + texto` do passo 2 (`src/config.js`):

> «Gire a roleta. Os números estão de lado? Toque nas setas para girar a roleta inteira.»

São 16 palavras em 5,62 s.

## Transcrição

Saída do Whisper em 03/12/2026, sem correção:

> «Gire a roleta. Os números estão de lado, toque nas setas para girar a roleta inteira.»

Bate com o texto esperado.

## Onde é usado no jogo

Canal `speech`, pelo id `tutorialTela2`: o passo 2 do "COMO JOGAR" do menu e da AJUDA na partida (`TutorialScreen` do motor).

## Observações

- O arquivo se chama `tutorial-01.wav`, mas é o **passo 2** do tutorial: a numeração dos nomes que o humano usou NÃO é a dos passos. O vínculo é por conteúdo (conferido com o Whisper em 03/12/2026), e está em `config.assets`.

---

<!-- Ao confirmar ouvindo: troque o status acima para ✅ e preencha abaixo. -->
<!-- Ouvido e confirmado por: ________________________  em ____/____/______ -->
<!-- Origem/licença confirmada por: ________________________  em ____/____/______ -->
