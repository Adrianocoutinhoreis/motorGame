# tela04 (tela04.wav)

**Status:** 🟡 TRANSCRITA POR MÁQUINA — bate com o texto da tela, falta ouvir

| | |
|---|---|
| Arquivo | `assets/audio/tutorial/tela04.wav` |
| `id` no motor | `tutorialTela4` |
| Tipo | Narração do tutorial — Passo 5 — "Toque em CONFIRMAR" |
| Formato | WAV PCM 16 bits, 24 000 Hz, mono |
| Duração | **8,48 s** |
| SHA-256 (12 primeiros) | `dd866caef66a` |
| Origem | Gravado pelo humano para este jogo (2026-10-13). |

## Transcrição

> Toque em CONFIRMAR. Com as trilhas cheias, toque em CONFIRMAR. Se uma peça estiver fora do lugar, ela pisca pra você trocar.

## Como este status foi definido

Transcrito offline com faster-whisper (modelo `small`, português), em 2026-12-17.
A fala diz o título do passo e depois o texto da tela. O Whisper escreveu "toquem" e "tiver", o que é o jeito falado de "toque em" e "estiver". Ninguém ouviu o arquivo para conferir entonação e ritmo.

Texto na tela: "Com as trilhas cheias, toque em CONFIRMAR. Se uma peça estiver fora do lugar, ela pisca para você trocar."

## Onde é usado no jogo

`config.tutorial[...].fala` (Passo 5 — "Toque em CONFIRMAR"), tocado pelo `TutorialScreen` ao abrir o passo —
tanto no "COMO JOGAR" do menu quanto na AJUDA durante a partida (RE-05).
