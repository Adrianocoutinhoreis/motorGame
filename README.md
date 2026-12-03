# Motor Educandus

Motor de jogos educacionais em **HTML + CSS + JavaScript puro**, e a refação das aulas
antigas em jogos modernos, autossuficientes e integrados ao AVA.

- **Zero dependência externa** — sem framework, sem CDN, sem etapa de build.
- **Cada jogo é publicável sozinho** — a pasta do jogo vai para o AVA sem depender de nada
  da raiz. Isso é verificado por script, não por disciplina.
- **Todo jogo registra a partida no AVA** conforme `Aulas para Refazer/MD/METODO.md`.
- **Público:** Educação Infantil / 1º ano (4 a 7 anos) — alvos grandes, nada exige leitura,
  tudo narrado.

---

## Começo rápido

```bash
node tools/serve.mjs                       # servidor local (obrigatório: file:// não funciona)
# http://localhost:8080/Games/jogo-dos-blocos/
# http://localhost:8080/tools/ava-teste.html   ← simula o AVA, com iframe de verdade
```

Criar um jogo novo:

```bash
node tools/new-game.mjs meu-jogo "Meu Jogo"
```

O jogo gerado **já funciona de ponta a ponta** — menu, tutorial, níveis, partida, resultado
e o registro no AVA — antes de você escrever uma linha. Ver [`docs/CRIAR-JOGO.md`](docs/CRIAR-JOGO.md).

---

## Estrutura

```
motorGame/
├── engine/          o motor — FONTE DA VERDADE, edite só aqui
├── templates/       esqueleto de jogo novo
├── tools/           build, servidor, gerador, testes, host de teste do AVA
├── docs/            a documentação (comece por MOTOR.md)
├── fontes/          arte original em alta — NÃO publicada, fora dos pacotes
├── Games/           os jogos — cada pasta é uma entrega independente
└── Aulas para Refazer/   os originais de 2013, para consulta
```

---

## Documentação

| Documento | Para quê |
|---|---|
| [`docs/MOTOR.md`](docs/MOTOR.md) | Arquitetura, princípios e limites do motor |
| [`docs/CRIAR-JOGO.md`](docs/CRIAR-JOGO.md) | Passo a passo de um jogo novo |
| [`docs/COMPONENTES.md`](docs/COMPONENTES.md) | Catálogo com API, exemplo e origem de cada componente |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Design system: cor, tipo, espaço, movimento, acessibilidade |
| [`docs/REGRAS-EDUCACIONAIS.md`](docs/REGRAS-EDUCACIONAIS.md) | Decisões pedagógicas que todo jogo segue (registro aberto) |
| [`docs/STATES.md`](docs/STATES.md) | Máquina de estados + maturidade do motor |
| [`docs/CONTRATO-AVA.md`](docs/CONTRATO-AVA.md) | O METODO.md aplicado a este motor |
| [`docs/CHECKLIST-JOGO.md`](docs/CHECKLIST-JOGO.md) | O modelo de checklist que cada jogo recebe |
| [`docs/CHECKLIST-AULAS.md`](docs/CHECKLIST-AULAS.md) | Inventário e status das aulas a refazer |
| [`docs/METODO-JOGOS-NUMERANDUS.md`](docs/METODO-JOGOS-NUMERANDUS.md) | Guia de criação e inventário da coleção Numerandus (`Games/numerandus/`) |

Especificação por jogo (mecânica e layout, com o porquê de cada número):

| Documento | Jogo |
|---|---|
| [`docs/REGRAS-JOGO-DAS-FORMAS.md`](docs/REGRAS-JOGO-DAS-FORMAS.md) | Jogo das Formas — mecânica, níveis, pontuação, contrato |
| [`docs/PLANO-VISUAL-JOGO-DAS-FORMAS.md`](docs/PLANO-VISUAL-JOGO-DAS-FORMAS.md) | Jogo das Formas — layout, tamanhos, movimento |
| [`docs/REGRAS-JOGO-DAS-CORES.md`](docs/REGRAS-JOGO-DAS-CORES.md) | Jogo das Cores — o caminho, níveis, contrato |
| [`docs/PLANO-VISUAL-JOGO-DAS-CORES.md`](docs/PLANO-VISUAL-JOGO-DAS-CORES.md) | Jogo das Cores — layout medido, as oito texturas |
| [`docs/REGRAS-CORRIDA-ESPACIAL.md`](docs/REGRAS-CORRIDA-ESPACIAL.md) | Corrida Espacial (Numerandus) — a jogada, níveis, pontuação, contrato |
| [`docs/REGRAS-CORRIDA-MALUCA.md`](docs/REGRAS-CORRIDA-MALUCA.md) | Corrida Maluca (Numerandus) — a trilha, as cartas, a casa verde, a conferência, contrato |
| [`docs/REGRAS-CUBRA-NOVE.md`](docs/REGRAS-CUBRA-NOVE.md) | Cubra Nove (Numerandus) — dados, soma e diferença, a ajuda em degraus, o computador que esquece, contrato |
| [`docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md`](docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md) | Roleta da Multiplicação (Numerandus, 5º e 6º ano) — os dois anéis, as fichas falsas, a ajuda, o relógio do Difícil, contrato |
| [`docs/REGRAS-DOMINO-DAS-FRACOES.md`](docs/REGRAS-DOMINO-DAS-FRACOES.md) | Dominó das Frações (Numerandus, 5º e 6º ano) — o conjunto, a mesa com a direção escolhida, quem começa, as rodadas, contrato |

---

## Jogos

| Jogo | Aula | Status |
|---|---|---|
| [Jogo dos Blocos](Games/jogo-dos-blocos/) | `870294` | ✅ refeito (piloto) |
| [Jogo das Formas](Games/jogo-das-formas/) | `870298` | 🚧 jogável, [pendências declaradas](Games/jogo-das-formas/README.md#pendências-conhecidas) |
| [Jogo das Cores](Games/jogo-das-cores/) | `870296` | 🚧 jogável, [pendências declaradas](Games/jogo-das-cores/README.md#pendências-conhecidas) |

Coleção **Numerandus** (`Games/numerandus/`) — ver [`docs/METODO-JOGOS-NUMERANDUS.md`](docs/METODO-JOGOS-NUMERANDUS.md):

| Jogo | Aula | Status |
|---|---|---|
| [Bingo da Adição e Subtração](Games/numerandus/bingo-da-adicao-e-subtracao/) | — | ✅ jogável |
| [Cabo de Guerra](Games/numerandus/cabo-de-guerra/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/cabo-de-guerra/README.md#pendências-conhecidas) |
| [Caminho das Cores](Games/numerandus/caminho-das-cores/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/caminho-das-cores/README.md#pendências-conhecidas) |
| [Chave Mágica](Games/numerandus/chave-magica/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/chave-magica/README.md#pendências-conhecidas) |
| [COLMEIA DOS NÚMEROS](Games/numerandus/colmeia-dos-numeros/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/colmeia-dos-numeros/README.md#pendências-conhecidas) |
| [Corrida Espacial](Games/numerandus/corrida-espacial/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/corrida-espacial/README.md#pendências-conhecidas) |
| [Corrida Maluca](Games/numerandus/corrida-maluca/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/corrida-maluca/README.md#pendências-conhecidas) |
| [Cubra Nove](Games/numerandus/cubra-nove/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/cubra-nove/README.md#pendências-conhecidas) |
| [Dominó das Frações](Games/numerandus/domino-das-fracoes/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/domino-das-fracoes/README.md#pendências-conhecidas) |
| [Encaixe Certo](Games/numerandus/encaixe-certo/) | — | ✅ jogável, [pendências declaradas](Games/numerandus/encaixe-certo/README.md#pendências-conhecidas) |
| [Jogo da Memória](Games/numerandus/jogo-da-memoria/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/jogo-da-memoria/README.md#pendências-conhecidas) |
| [Jogo da Ordenação](Games/numerandus/jogo-da-ordenacao/) | — | ✅ jogável |
| [Jogo da Velha](Games/numerandus/jogo-da-velha-novo/) | — | ✅ jogável |
| [Material Dourado](Games/numerandus/material-dourado/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/material-dourado/README.md#pendências-conhecidas) |
| [Pratinho CDU](Games/numerandus/pratinho-cdu/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/pratinho-cdu/README.md#pendências-conhecidas) |
| [Quantidade Certa](Games/numerandus/quantidade-certa/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/quantidade-certa/README.md#pendências-conhecidas) |
| [Quebra-Cabeça Dinossauro](Games/numerandus/quebra-cabeca-dinossauro/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/quebra-cabeca-dinossauro/README.md#pendências-conhecidas) |
| [Roleta da Multiplicação](Games/numerandus/roleta-da-multiplicacao/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/roleta-da-multiplicacao/README.md#pendências-conhecidas) |
| [Subtraindo o Dominó](Games/numerandus/subtraindo-o-domino/) | — | 🚧 jogável, [pendências declaradas](Games/numerandus/subtraindo-o-domino/README.md#pendências-conhecidas) |

---

## Ferramentas

| Comando | O que faz |
|---|---|
| `node tools/serve.mjs [porta]` | Servidor estático local. Imprime o endereço de cada jogo e serve `/__jogos.json`, que alimenta as abas do host do AVA. **Depois de editá-lo, reinicie** — Node não recarrega o próprio código |
| `node tools/new-game.mjs <slug> "Nome"` | Cria um jogo a partir do template |
| `node tools/pages-index.mjs` | Gera o `index.html` da raiz (a capa que lista os jogos) e o `__jogos.json` da raiz (mesma lista, estática, para o seletor do `ava-teste.html` funcionar sob o GitHub Pages). Rode depois de criar um jogo novo — a lista é medida em `Games/`, não escrita à mão |
| `node tools/build.mjs [slug]` | Copia o motor para dentro dos jogos |
| `node tools/verificar-independencia.mjs [slug]` | **Portão de entrega**: falha se o jogo depender de algo externo ou se a cópia do motor estiver desatualizada |
| `node tools/audio-info.mjs [slug]` | Inventário de áudio medido: formato, duração, hash, lote, e reprova ficha ausente ou desatualizada |
| `node tools/teste-regras-roleta-da-multiplicacao.mjs` | As regras puras da Roleta da Multiplicação: as contas do vídeo, os anéis girados, as fichas falsas, a nota |
| `node tools/testes.mjs` | Testes de lógica, sem navegador — a suíte imprime o total ao terminar |
| `node tools/teste-navegador.mjs [porta]` | Verificações ponta a ponta em navegador headless (piloto) |
| `node tools/teste-jogabilidade-formas.mjs [porta]` | A jogada do Jogo das Formas com **toque real** — pegar, arrastar, depositar, e a pausa não virar jogada |
| `node tools/captura-cena.mjs <jogo\|.html\|url> [opções]` | Screenshot de qualquer cena, renderizada de verdade em navegador headless — pra conferir contraste, layout ou um estado difícil de alcançar tocando (ex.: forçar um tabuleiro inteiro virado). Ver o cabeçalho do arquivo |
| `node tools/teste-entrega-avulsa.mjs <slug>` | Copia o jogo para fora do projeto, serve de uma subpasta e abre — simula a publicação |
| `tools/ava-teste.html` | Host que simula o AVA e valida o contrato ao vivo. Traz um **seletor de jogo com busca**, agrupado por coleção e descoberto em tempo de execução (por `/__jogos.json` no `serve.mjs`, ou pela listagem de `Games/` em qualquer estático — Live Server da IDE incluída). Jogo novo aparece sozinho |

---

## O fluxo de trabalho

```
editar engine/  →  node tools/testes.mjs
                →  node tools/build.mjs
                →  node tools/serve.mjs 8099   (em outro terminal)
                →  node tools/teste-navegador.mjs 8099
                →  node tools/verificar-independencia.mjs
                →  node tools/teste-entrega-avulsa.mjs <slug>
                →  jogar de verdade (seção 7.2 do CHECKLIST do jogo)
```

Os dois últimos passos são os que importam: o penúltimo reproduz a publicação (a pasta
sozinha, servida de uma subpasta qualquer, fora do projeto), e o último é o que **nenhum
script substitui** — conferir, jogando, que os números do console batem com o que o aluno fez.

> **Nunca edite `Games/<jogo>/engine/`** — é uma cópia gerada e a próxima build a apaga.
> O motor se edita em `engine/`, na raiz.
