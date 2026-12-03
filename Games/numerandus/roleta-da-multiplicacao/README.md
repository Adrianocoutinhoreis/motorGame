# Roleta da Multiplicação

Jogo da coleção **Numerandus**. Multiplicação de frações para o **5º e o 6º ano**.

- Slug: `roleta-da-multiplicacao` (vai no campo `jogo` do AVA — não mudar depois de publicar)
- Especificação: [`docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md`](../../../docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md)
- Referência: o vídeo de instrução "ROLETA DA MULTIPLICAÇÃO DE FRAÇÕES" (43 s)
- Planejado num protótipo jogável antes do código (artifact "Roleta da Multiplicação", 18/11/2026)
- Motor: 1.4.2 (tema `'roleta'`)

## O que é

Uma roleta com dois anéis de frações que giram e um anel azul com 12 furos. As rodas giram, a menor primeiro,
e formam 12 contas. A criança escolhe uma fatia, vê a conta e arrasta a ficha com o resultado até o furo:
numerador com numerador, denominador com denominador, sem simplificar. O computador joga do mesmo jeito e
erra de propósito 1 vez em 4; a criança confere (CERTO ou ERRADO). Em duas rodadas, vence quem juntar mais
fichas.

## Público: a primeira faixa acima dos 8 anos

A coleção foi pensada para 4 a 8 anos; este jogo é de 5º e 6º ano, porque multiplicar frações é conteúdo
dessa faixa. O que muda:

- **Ler é o conteúdo.** As frações são texto; a regra "nada exige leitura" não se aplica a elas. As
  instruções curtas da partida também são escritas (e serão narradas).
- **Cronômetro no Difícil.** 60 s por vez, numa barra calma (ver a especificação, seção 6). Fácil e
  Médio sem relógio.
- **Continua igual:** CAIXA ALTA (RE-01), nada de "game over", erro com retorno calmo, ajuda na partida
  (RE-05), contrato do AVA.

## A jogada, em detalhe

| Nível | Frações | Fichas na bandeja | Tempo | 3º erro na vez |
|---|---|---|---|---|
| Fácil | 1 a 5 | 3 | livre | a ficha certa fica marcada e a criança a leva |
| Médio | 1 a 9 | 4 | livre | a vez passa |
| Difícil | 1 a 9 | 6 | 60 s | a vez passa |

As fichas falsas são erros reais: multiplicar em cruz, somar, inverter, e "quase certas" (um número a
mais ou a menos). Nenhuma vale o mesmo que a certa.

## Como rodar

```
node tools/serve.mjs 8099
# abra http://127.0.0.1:8099/Games/numerandus/roleta-da-multiplicacao/
```

## Como testar

```
node tools/teste-regras-roleta-da-multiplicacao.mjs     # regras puras (42)
node tools/verificar-independencia.mjs numerandus/roleta-da-multiplicacao
node tools/teste-entrega-avulsa.mjs numerandus/roleta-da-multiplicacao
```

A cena tem ganchos de teste: `girosDeTeste` (`[[menor, maior], …]`, os próximos giros) e
`computadorAcertaDeTeste` (`true`/`false` força a próxima ficha do computador).

## Registro no AVA

| Campo | Significado aqui | Valor típico |
|---|---|---|
| `totalPerguntas` | a meta: 6 fichas por rodada | 12 |
| `acertos` | vitória: fichas (até 12) − erros; derrota: fichas (até 12) | 8 a 12 numa vitória limpa |
| `erros` | fichas erradas levadas ao furo (conferir mal e o tempo esgotado não contam) | 0 a ~5 |
| `nivel` | 1 Fácil · 2 Médio · 3 Difícil | 2 |
| `jogo` | slug estável | `roleta-da-multiplicacao` |

Os `extras` (lista na especificação, seção 7) trazem `errosPorTipo`: quantas vezes a criança escolheu a
ficha cruzada, a da soma, a invertida e a "quase certa". É o dado mais útil para o professor.

## Estrutura

```
roleta-da-multiplicacao/
├── index.html
├── engine/              CÓPIA do motor — gerada por build, não editar
├── src/
│   ├── config.js        identidade, níveis, regras, tutorial (6 passos desenhados), áudio
│   ├── regras.js        regras puras: os anéis girados, as contas, as fichas falsas, o computador, a nota
│   ├── desenho.js       roleta, frações, sinais em traço, fichas de EVA, dedinho (partida e tutorial)
│   ├── main.js
│   └── scenes/GameScene.js
├── assets/audio/        efeitos e falas reaproveitados do Cubra Nove
├── assets/audio-transcricao/   uma ficha por áudio
├── CHECKLIST.md
└── README.md
```

## Assets

| Arquivo | id | Origem |
|---|---|---|
| `audio/acertoSOS.wav` | `acertoSOS` | coleção (mesmo SHA-256 do Cubra Nove) |
| `audio/erroSOS.wav` | `erroSOS` | coleção |
| `audio/error.MP3` | `somErro` | coleção — **não ouvido** |
| `audio/progresso.mp3` | `somProgresso` | coleção |
| `audio/soltar_peca.mp3` | `somConta` | coleção — **origem/licença a confirmar** |
| `audio/falas/muitoBem.wav` | `muitoBem` | coleção — **não ouvido** |
| `audio/falas/suaVez.wav` | `suaVez` | coleção — **não ouvido** |
| `audio/falas/vezDoComputador.wav` | `vezDoComputador` | coleção — **não ouvido** |
| `audio/tutorial/tutoria-001.wav` | `tutorialTela1` | gravação do humano, 03/12/2026 — transcrita pelo Whisper, **não ouvida**; origem/licença a confirmar (o nome do arquivo não tem o "l") |
| `audio/tutorial/tutorial-01.wav` | `tutorialTela2` | gravação do humano, 03/12/2026 — transcrita pelo Whisper, **não ouvida**; origem/licença a confirmar |
| `audio/tutorial/tutorial-02.wav` | `tutorialTela3` | idem |
| `audio/tutorial/tutorial-03.wav` | `tutorialTela4` | idem |
| `audio/tutorial/tutorial-04.wav` | `tutorialTela5` | idem |
| `audio/tutorial/tutorial-06.wav` | `tutorialTela6` | idem |

> **A numeração dos arquivos do tutorial não é a dos passos** (`tutorial-01` é o passo 2, e assim por diante;
> não existe `tutorial-05`; o passo 1 é o `tutoria-001`). O vínculo é pelo conteúdo, conferido com o Whisper, e está em `config.assets`.

Toda a arte é desenhada no canvas. As fichas de transcrição foram copiadas do Cubra Nove; só a seção
"Onde é usado no jogo" foi reescrita.

## Pendências conhecidas

- **Narração própria não gravada.** A cena já pede cada id; sem o arquivo, fica muda nesse ponto:
  - a rodada: `rodada1`, `rodada2`, `rodadaExtra`;
  - os elogios: `issoAi`, `mandouBem`, `conseguiu` (`muitoBem` já existe);
  - a ajuda: `numeradorComNumerador`, `facaAsDuasContas`, `olheAFichaMarcada`, `aVezPassa`, `tempoAcabou`;
  - a conferência: `isso`, `bemVisto`, `olheDeNovo`;
  - o tutorial: nada falta; os 6 passos já falam (gravados em 03/12/2026, ainda não ouvidos).
- **Áudios reaproveitados não ouvidos** e **origem/licença** do `soltar_peca.mp3` — a pendência de toda a coleção.
- **Sem teste de jogabilidade com toque real.** Conferido por captura em navegador headless (menu,
  tutorial, Difícil respondendo, conferência, tela final) e por uma partida inteira jogada por script
  chamando a cena; o arrasto com ponteiro de verdade (CDP), o celular em pé e o tablet ainda não.
- **Não jogado por aluno.** Os 60 s do Difícil e a chance de erro do computador (1 em 4) são pontos de partida.
- **`audio-info.mjs` reprova com 6 apontamentos**, os mesmos do Cubra Nove: a ferramenta procura a ficha pelo
  nome do arquivo, e aqui o id é outro (`somErro` → `error.MP3`).
- **Zip da entrega ainda não gerado.** Usar `tar -a -c -f x.zip .`.

## Atualizar o motor neste jogo

```
node tools/build.mjs numerandus/roleta-da-multiplicacao
node tools/verificar-independencia.mjs numerandus/roleta-da-multiplicacao
```
