# Guia e Método de Criação — Jogos da Série Numerandus

> **Documento de referência para IAs e desenvolvedores.**
> Este guia estabelece o processo padrão para analisar materiais de referência (vídeos/projetos Remotion) e criar jogos educativos da **Série Numerandus** integrados ao **Motor Educandus** (`motorGame`).

---

## 1. Onde Encontrar as Referências Locais

Os materiais de referência da série Numerandus estão organizados na máquina em:

1. **Projetos de Vídeo / Código Fonte (Remotion/React)**:
   - Caminho: `C:\Users\ricoa\OneDrive\Desktop\numerandus\Videos_Numerandus\<nome_do_jogo>\`
   - Contém: `src/Composition.tsx`, `src/BingoCard.tsx`, etc., onde estão as regras matemáticas, sequências de animação, cores, timings e lógica pedagógica original.
2. **Assets e Mídias de Apoio**:
   - Caminho: `C:\Users\ricoa\OneDrive\Desktop\numerandus\Videos_Numerandus\<nome_do_jogo>_assets\`
   - Contém: Imagens PNG/SVG, gravações de áudio WAV/MP3 e vídeos de apoio.
3. **Vídeos Renderizados e Legendados**:
   - Caminho: `C:\Users\ricoa\OneDrive\Desktop\numerandus\finalizados\1ano\<nome_do_jogo>\`
   - Contém: Vídeos finais em `.mp4` e trilhas `.mp3` demonstrando a dinâmica completa da aula/jogo.

---

## 2. Inventário de Jogos da Série Numerandus (1º Ano)

| Jogo | Pasta de Referência | Slug no motorGame | Tema / Mecânica Central |
|---|---|---|---|
| **Bingo da Adição e Subtração** | `video_bingo_adicao_subtracao` | `bingo-da-adicao-e-subtracao` | Cartela 4x4, sorteio de contas de + e -, marcação de fichas e fechamento de linha. |
| **Jogo da Velha** | `Jogo_da_velha` | `jogo-da-velha-novo` | Tabuleiro 3x3 contra a CPU, escolha de cor e estratégia de fechamento. |
| **Jogo da Memória** | `Jogo_da_memoria` | `jogo-da-memoria` | Pares de cartas com números, quantidades ou operações correspondentes. |
| **Encaixe Certo** | `encaixe_certo` | `encaixe-certo` | Encaixe de peças geométricas, silhuetas ou contagens numéricas. |
| **Jogo da Ordenação** | `jogo_ordenacao` | `jogo-da-ordenacao` | Ordenação de números em sequência crescente/decrescente ou reta numérica. |
| **Material Dourado** | `material_dourado` | `material-dourado` | Contagem e composição de unidades, dezenas e centenas com cubinhos e barras. |
| **Chave Mágica** | `video_chave_magica` | `chave-magica` | Resolução de enigmas matemáticos para destravar baús/portas mágicas. |
| **Corrida Espacial** | `corrida_espacial` (só o vídeo narrado) | `corrida-espacial` | Corrida de foguetes na reta numérica de 1 a 20: 1 dado, soma ou diferença de 2 dados; a criança leva o foguete até a casa certa. Ver `docs/REGRAS-CORRIDA-ESPACIAL.md`. |
| **Pratinho CDU** | `finalizados\2ano\Pratinho_CDU` (vídeo) e `jogos\2ano\CDU_video` (Remotion) | `pratinho-cdu` | Grãos jogados num prato de três fatias C/D/U: a criança conta cada fatia, forma o número nos rolinhos e compara com o do computador. Refaz o `Aulas para Refazer/Jogo_CDU_1ano`. Ver `docs/REGRAS-PRATINHO-CDU.md`. |
| **Subtraindo o Dominó** | `finalizados\2ano\Subtraindo_o_domino` (só o vídeo narrado) | `subtraindo-o-domino` | Dominó sem as pedras de 0, dois dados e a soma deles: a criança acha a pedra cujos pontos somam o total, depois o computador joga os dados dele e leva a pedra dele; a estrela da rodada é de quem a faz sem errar e vence quem junta mais estrelas. Tema `feltro`. Ver `docs/REGRAS-SUBTRAINDO-O-DOMINO.md`. |
| **Corrida Maluca** | `Desktop\corrida maluca` (só o vídeo narrado) | `corrida-maluca` (🚧 jogável) | Trilha da ENTRADA à SAÍDA com um dado: a ficha anda e a criança responde uma carta de dobro, triplo ou ordinal; acertou fica, errou volta de onde partiu, a casa verde dá jogada extra, e a criança confere as respostas do computador. Trilha de 15, 21 ou 27 passos por nível. Tema `tabuleiro`. Ver `docs/REGRAS-CORRIDA-MALUCA.md`. |
| **Cabo de Guerra** | `Desktop\cabo_de_guerra` (só o vídeo narrado) | `cabo-de-guerra` (🚧 jogável) | Tira de bolinhas com uma ficha no meio: a criança joga o dado e responde uma carta de multiplicação, antecessor e sucessor, capacidade ou massa; acertou, a ficha anda as casas do dado para a ponta dela; errou, fica parada. O computador joga do mesmo jeito e a criança confere as respostas dele. Quem leva a ficha à própria ponta vence. Trilha de 7, 8 ou 9 passos por nível. Tema `cabo`. Ver `docs/REGRAS-CABO-DE-GUERRA.md`. |
| **Cubra Nove** | `finalizados\2ano\Cubra_Nove` (só o vídeo narrado) | `cubra-nove` (🚧 jogável) | Fileira de casas de 1 a 9 e dois dados: a criança arrasta um cubinho do monte até o número de cada dado, da soma (até 9) e da diferença (não 0, a partir do Médio); PRONTO confere, com ajuda em três degraus. O computador esquece um número 1 vez em 4 e fica sem ele; a criança confere. Três rodadas, vence quem cobriu mais; empate, rodada extra. Tema `madeira`. Ver `docs/REGRAS-CUBRA-NOVE.md`. |
| **Roleta da Multiplicação** | `Desktop\roleta_multiplicação` (só o vídeo narrado) | `roleta-da-multiplicacao` (🚧 jogável) | **5º e 6º ano.** Multiplicação de frações: duas rodas de frações giram (a menor, depois a maior) e formam 12 contas na frente dos furos de um anel azul; a criança escolhe uma fatia e arrasta a ficha do resultado até o furo, sem simplificar. O computador erra 1 vez em 4 (em cruz, somando, invertendo) e a criança confere. Duas rodadas, vence quem juntar mais fichas. Difícil com 60 s por vez. Tema `roleta`. Ver `docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md`. |

---

## 3. Diretrizes de Design: Infantil & Neurodivergência

Todo jogo da Numerandus deve ser projetado com empatia para o público infantil (4 a 8 anos) e com acessibilidade cognitiva para alunos neurodivergentes (TEA, TDAH, discalculia leve):

### A. Previsibilidade e Baixa Carga Cognitiva
- Layout estável e limpo, sem elementos piscando ou flashes estroboscópicos.
- Linhas vencedoras, seleções e destaques devem possuir brilho contínuo (*glow* estável), nunca oscilações rápidas.
- Sem poluição visual: elementos de fundo devem ter baixa opacidade (0.08 a 0.15) e balanço suave.

> **Faixa acima dos 8 anos.** A Roleta da Multiplicação (18/11/2026) é de 5º e 6º ano. Nela, ler as frações
> é o conteúdo, e o Difícil tem cronômetro (exceção abaixo). O resto desta seção vale igual.

### B. Ambiente Não Punitivo
- **Nunca use cronômetro regressivo estressante.** A criança deve ter tempo para pensar e calcular no próprio ritmo.
  - *Exceção registrada:* o Difícil da Roleta da Multiplicação (5º e 6º ano) tem 60 s por vez, porque o
    vídeo usa cronômetro e o público é mais velho. Barra que esvazia devagar, sem piscar nem tique-taque,
    parada na pausa e na ajuda; acabou, a vez passa e a conta aparece resolvida. Não é precedente para os
    jogos de 4 a 8 anos. Ver `docs/REGRAS-ROLETA-DA-MULTIPLICACAO.md`, seção 6.
- Toques incorretos nunca causam "Game Over" direto; acionam apenas uma oscilação suave de feedback e incentivo calmo ("TENTE DE NOVO!").

### C. Alvos de Toque e Ergonomia (WCAG 2.5.5)
- Botões principais do menu com no mínimo 136px a 156px de altura.
- Células, cartas e botões interativos da partida sempre acima de 64x64px (idealmente 78px a 120px) com espaçamento mínimo de 12px para evitar toques acidentais.

### D. Identidade Visual Temática Exclusiva
- Cada jogo tem seu próprio tema visual (background, placa de título e cores) referente ao seu assunto:
  - Exemplos: Tema `'quadro'` para Jogo da Velha, Tema `'bingo'` para Bingo, etc.
- Todas as mensagens de instrução e conteúdo devem seguir a **Regra RE-01** (texto em **CAIXA ALTA**).

---

## 4. Estrutura Padrão de Arquitetura no motorGame

Cada jogo vive em `Games/numerandus/<slug>/`:

```
Games/numerandus/<slug>/
├── engine/               # Cópia do motor (gerada por `node tools/build.mjs`)
├── src/
│   ├── config.js         # Configurações, 3 níveis, tutorial e metadados
│   ├── main.js           # Ponto de entrada e registro de cenas
│   └── scenes/
│       ├── GameScene.js  # Mecânica central do jogo
│       └── ...           # Telas auxiliares (ex: EscolhaCorScreen, EscolhaCartelaScreen)
├── index.html            # HTML autônomo com viewport responsivo e tokens.css
├── README.md             # Documentação do jogo e metadados pedagógicos
└── CHECKLIST.md          # Checklist de verificação de qualidade
```

### Regras dos 3 Níveis de Dificuldade
Cada jogo deve declarar exatamente 3 níveis em `src/config.js`:
- **Nível 1 (Fácil)**: Fixação do conceito fundamental com números/formas menores e menor complexidade.
- **Nível 2 (Médio)**: Desafio intermediário misturando elementos (ex: adição + subtração, mais peças).
- **Nível 3 (Difícil)**: Desafio avançado para consolidar o raciocínio matemático.

### Tutorial e Ajuda na Partida (Regra RE-05)
- O array `tutorial` em `config.js` deve conter 3 passos com a propriedade `desenho: (ctx, l, a, t) => ...` animando o gesto ou a mecânica em canvas.
- O mesmo tutorial serve tanto ao botão "COMO JOGAR" do Menu quanto ao botão de "AJUDA" do HUD durante a partida (via `HelpScreen`), sem zerar o estado da partida.

### Contrato com o AVA (docs/CONTRATO-AVA.md)
A cena deve usar `ScoreSystem` como fonte única de pontuação e disparar ao terminar:
```js
this.irPara('resultado', {
  nivel: this.nivel,
  resultado: this.placar.paraAva(venceu),
});
```

---

## 5. Passo a Passo para a IA Criar os Próximos Jogos

Quando for solicitado criar um novo jogo da série Numerandus:

1. **Investigar o Projeto de Vídeo de Referência**:
   - Inspecione `C:\Users\ricoa\OneDrive\Desktop\numerandus\Videos_Numerandus\<nome_do_jogo>` e leia o código `Composition.tsx` ou scripts auxiliares para mapear valores, cartelas e regras.
2. **Definir Tema Visual**:
   - Se o jogo exigir um background ou placa de título novos, adicione o tema em `engine/ui/Background.js` e `engine/screens/MenuScreen.js` (mantendo sangria contínua).
3. **Criar a Pasta do Jogo em `Games/numerandus/<slug>/`**:
   - Crie `index.html`, `src/config.js`, `src/main.js`, `src/scenes/GameScene.js`, `README.md` e `CHECKLIST.md`.
4. **Construir e Sincronizar o Motor**:
   ```bash
   node tools/build.mjs numerandus/<slug>
   ```
5. **Validar Independência e Testes**:
   ```bash
   node tools/verificar-independencia.mjs numerandus/<slug>
   node tools/teste-entrega-avulsa.mjs numerandus/<slug>
   node tools/testes.mjs
   ```
6. **Apresentar o Jogo**:
   - Forneça o link local para execução via `node tools/serve.mjs`.
