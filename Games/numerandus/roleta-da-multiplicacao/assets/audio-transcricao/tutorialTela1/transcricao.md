# tutorialTela1 (tutoria-001.wav)

**Status:** 🟡 TRANSCRITA POR MÁQUINA — Whisper (faster-whisper small, offline); falta um humano ouvir

| | |
|---|---|
| Arquivo | `assets/audio/tutorial/tutoria-001.wav` |
| `id` no motor | `tutorialTela1` |
| Tipo | Narração — passo 1 do tutorial |
| Formato | WAV PCM 16 bits, 24 000 Hz, mono (pcm_s16le) |
| Duração | **5,71 s** |
| SHA-256 (16 primeiros) | `f06b821d90ef1ff3` |
| Origem | Gravação fornecida pelo humano em 03/12/2026 na pasta `assets/audio/tutorial/`. Quem gravou/gerou e a licença **a confirmar**. Mesmo formato (24 000 Hz, mono, 16 bits) das falas de 2026 da coleção. |

## Texto esperado (o que o tutorial pede)

O motor fala `titulo + '. ' + texto` do passo 1 (`src/config.js`):

> «A roleta gira. As duas rodas giram e formam 12 contas, uma na frente de cada furo.»

São 16 palavras em 5,71 s.

## Transcrição

Saída do Whisper em 03/12/2026, sem correção:

> «A roleta gira, as duas rodas giram e formam 12 contas, uma na frente de cada fúro.»

Bate com o texto esperado (só a pontuação e o acento de "furo", erro do Whisper).

## Onde é usado no jogo

Canal `speech`, pelo id `tutorialTela1`: o passo 1 do "COMO JOGAR" do menu e da AJUDA na partida (`TutorialScreen` do motor).

## Observações

- O arquivo se chama `tutoria-001.wav` (sem o "l" de "tutorial"), diferente dos outros (`tutorial-0N.wav`). Foi mantido o nome que o humano deu; o vínculo é pelo `id` em `config.assets`.

---

<!-- Ao confirmar ouvindo: troque o status acima para ✅ e preencha abaixo. -->
<!-- Ouvido e confirmado por: ________________________  em ____/____/______ -->
<!-- Origem/licença confirmada por: ________________________  em ____/____/______ -->
