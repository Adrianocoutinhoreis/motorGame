# Dominó das Frações

Jogo da coleção **Numerandus**. Frações para o **5º e o 6º ano**.

- Slug: `domino-das-fracoes` (vai no campo `jogo` do AVA — não mudar depois de publicar)
- Especificação: [`docs/REGRAS-DOMINO-DAS-FRACOES.md`](../../../docs/REGRAS-DOMINO-DAS-FRACOES.md)
- Referência: o vídeo de instrução do dominó das frações (1 min 22 s) e a foto das pedras do dominó físico
- Planejado num protótipo jogável antes do código (artifact "Dominó das Frações", 03/12/2026), uma parte por vez
- Motor: 1.4.3 (tema `'feltro'`, o mesmo do Subtraindo o Dominó; auto-ajuste da amostra no seletor de níveis)

## O que é

O dominó de sempre, mas cada pedra tem uma fração em **número** numa metade e em **desenho** na outra; encaixa a
metade que vale o mesmo que a ponta. A criança joga contra o computador, em 3 rodadas: as pedras são distribuídas
(7 para cada um), cada um põe uma pedra numa ponta, escolhendo o espaço (reto ou virando) e virando a peça para a
metade certa, ou passa. A rodada acaba quando alguém bate ou quando tranca, e vence quem tiver menos pedras na mão;
no trancamento, as pedras do computador se viram, crescem (para se lerem no celular) e ficam à mostra para a criança contar. No Médio e no Difícil, quem
começa é quem tem a carroça de maior valor e **abre com ela**; a criança precisa achar essa pedra na própria mão
(o jogo não diz qual é), e o computador confere se a maior carroça não é dele.

## Público: 5º e 6º ano

Como a Roleta da Multiplicação, este jogo é de uma faixa acima dos 8 anos da coleção:

- **Ler é o conteúdo.** As frações são texto; as instruções curtas da partida também são escritas (e serão
  narradas).
- **Cronômetro no Difícil.** 30 s por vez, numa barra calma no alto da mesa. Fácil e Médio sem relógio.
- **Continua igual:** CAIXA ALTA (RE-01), nada de "game over", erro com retorno calmo, ajuda na partida (RE-05),
  contrato do AVA.

## Mobile primeiro

A tela é deitada (1280 × 720) e a **mesa** é a área principal. A mesa amplia e move: roda do mouse, botões − e +,
arrastar o fundo; no celular, pinça e arrastar com um dedo. O botão ⤢ volta ao enquadramento automático.

## Níveis

| Nível | Valores | Encaixe | Ajuda / tempo |
|---|---|---|---|
| Fácil | 1/6 a 5/6, uma cor por valor | mesmo valor | depois de 3 tentativas erradas, mostra uma pedra e o espaço dela |
| Médio | os mesmos, em formas equivalentes (2/4, 3/6…) | equivalente | — |
| Difícil | oitavos (1/8 a 7/8) e equivalentes | equivalente | 30 s por vez |

## Assets

| Arquivo | `id` | Origem |
|---|---|---|
| `audio/acertoSOS.wav` | `acertoSOS` | coleção (o mesmo da Roleta e do Cubra Nove) — **não ouvido** |
| `audio/erroSOS.wav` | `erroSOS` | coleção — **não ouvido** |
| `audio/error.MP3` | `somErro` | coleção — **não ouvido** |
| `audio/progresso.mp3` | `somProgresso` | coleção — **não ouvido** |
| `audio/soltar_peca.mp3` | `somConta` | coleção — **não ouvido**; origem/licença a confirmar (pendência da coleção) |
| `audio/falas/muitoBem.wav` | `muitoBem` | coleção — **não ouvido** |
| `audio/falas/suaVez.wav` | `suaVez` | coleção — **não ouvido** |
| `audio/falas/vezDoComputador.wav` | `vezDoComputador` | coleção — **não ouvido** |
| `audio/tutorial/01.wav` | `tutorialTela1` | gravação do humano, 14/12/2026 — transcrita pelo Whisper, **não ouvida**; origem/licença a confirmar |
| `audio/tutorial/02.wav` | `tutorialTela2` | idem |
| `audio/tutorial/03.wav` | `tutorialTela3` | idem (a gravação é do texto novo do passo 3, com o giro manual) |
| `audio/tutorial/04.wav` | `tutorialTela4` | idem |
| `audio/tutorial/05.wav` | `tutorialTela5` | idem |

As fichas de transcrição de cada um estão em `assets/audio-transcricao/` (as 8 primeiras copiadas da Roleta; as 5 do
tutorial, novas). Os arquivos `01` a `05` seguem a ordem dos passos. A arte é toda
desenhada no canvas (`src/desenho.js`).

## Pendências conhecidas

- **Narração que falta** (a cena já pede os ids; sem o arquivo, ficam mudos): as falas de rodada e de retorno. O
  tutorial já fala (os 5 passos, gravados em 14/12/2026, ainda não ouvidos). Se o texto de um passo mudar, a ficha e o
  teste (`tools/teste-regras-domino-das-fracoes.mjs`) acusam: a narração precisa ser regravada.
- **Áudios reaproveitados não ouvidos** e **origem/licença** do `soltar_peca.mp3` — a pendência de toda a coleção.
- **Sem teste com toque real.** Conferido por captura em navegador headless (menu, tutorial, partida, quadro de quem
  começa) e por partidas inteiras jogadas por script; a pinça e o arraste com o dedo não foram testados num celular.
- **Empates de rodada** frequentes (ver a especificação, seção 8).
