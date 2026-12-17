import { MenuScreen, Tween, Easing } from '../../engine/index.js';

/**
 * Menu do Caminho das Cores: o mesmo do motor, com JOGAR e COMO JOGAR mais
 * perto um do outro.
 *
 * O motor posiciona os botões por fração da altura (0,364 e 0,644). Na tela em
 * pé (720 × 1280) isso deixava ~180 px de vazio entre eles, e o humano pediu,
 * com uma foto do celular, para aproximar (2026-12-17), só neste jogo. Aqui os
 * dois ficam a `VAO` um do outro, e o par continua centrado no mesmo ponto em
 * que estava. Na tela deitada (1280 × 800) o vão do motor já era ~48, então
 * quase nada muda.
 */
const VAO = 48;

/** A entrada animada do motor: sobe 60 px e aparece, com 120 ms entre os dois. */
const SUBIDA_ENTRADA = 60;

export class MenuCaminho extends MenuScreen {
  aoEntrar() {
    super.aoEntrar();
    const jogar = this.botaoJogar;
    const tutorial = this.botaoTutorial;
    if (!jogar || !tutorial) return;

    // O motor já começou a animação de entrada rumo às posições dele: o `y`
    // de agora é o destino + 60. Cancela e refaz igual, rumo às posições novas.
    Tween.removerDe(jogar);
    Tween.removerDe(tutorial);
    // `y` do Button é o CENTRO (o motor soma metade da altura).
    const yJogar = jogar.y - SUBIDA_ENTRADA;
    const yTutorial = tutorial.y - SUBIDA_ENTRADA;
    const topo = yJogar - jogar.altura / 2;
    const base = yTutorial + tutorial.altura / 2;
    const novoTopo = (topo + base) / 2 - (jogar.altura + VAO + tutorial.altura) / 2;
    const destinos = [
      novoTopo + jogar.altura / 2,
      novoTopo + jogar.altura + VAO + tutorial.altura / 2,
    ];

    [jogar, tutorial].forEach((botao, i) => {
      botao.y = destinos[i] + SUBIDA_ENTRADA;
      botao.alpha = 0;
      Tween.de(botao)
        .esperar(120 * i)
        .entao({ y: destinos[i], alpha: 1 }, 420, Easing.costasSaida);
    });
  }
}
