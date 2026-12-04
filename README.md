# The Glade

Experiência 3D em Three.js inspirada na clareira e nos labirintos de Maze Runner.

## Executar

```sh
npm install
npm run dev
```

Abra o endereço exibido no terminal. Para gerar a versão de produção, use `npm run build`; para visualizá-la, `npm run preview`.

## Exploração

- **WASD ou setas:** caminhar; **Shift:** correr.
- **Mouse:** olhar com o cursor capturado; arrastar também funciona sem captura.
- **Esc:** liberar o cursor. **V:** alternar câmera. **M:** expandir mapa.
- Nas câmeras cinematográfica e aérea, arraste para orbitar e use o scroll para aproximar.
- No celular, use o joystick para caminhar e arraste no cenário para olhar.
- A saída está na borda norte do labirinto, depois do portão 01.
- **Locais e setores:** abre os 23 destinos; clicar em um destino posiciona a câmera ou leva o jogador à entrada. No mapa expandido, os pontos também podem ser clicados.
- **E:** acionar o elevador da Caixa, subir/descer da torre de vigia ou examinar a maquete na Sala dos Mapas. No celular, toque no aviso de interação.

## Cenário e gráficos

Labirinto determinístico de **39 × 39 células**, com 624 metros de lado. A clareira mede **240 × 240 metros**, aproximadamente **4,6 vezes a área** da primeira versão de 112 × 112 metros. Muralhas de aproximadamente 60 metros e quatro portões cercam o acampamento. Todas as 1.521 células permanecem conectadas.

A clareira contém casa principal de dois andares com escada e galeria acessível, três cabanas de alojamento com camas e redes, cozinha com fornos e bancadas, refeitório com mesas coletivas, enfermaria, oficina, depósito, hortas com irrigação, currais com animais, bosque memorial, Xadrez, torre de vigia, fogueira e a Caixa com elevador animado. A Sala dos Mapas tem uma maquete tridimensional sobre a mesa e fica junto ao bosque.

Os **oito setores autorais** reinterpretam a atmosfera do filme, com pátios próprios e detalhes também nos corredores de aproximação:

1. **Aquedutos:** arcos elevados e canais de água.
2. **Ruínas:** pilares quebrados e destroços.
3. **Corredor de lâminas:** aletas de concreto e trilhos industriais.
4. **Jardim esquecido:** árvores, trepadeiras e fonte.
5. **Cisternas:** reservatórios, tubulações e passarelas.
6. **Pátio das colunas:** monólitos e vigas partidas.
7. **Abismo dos Verdugos:** fosso selado com grades e portal industrial.
8. **Núcleo mecânico:** engrenagens, estruturas de aço e equipamentos.

Texturas procedurais geradas localmente, iluminação solar, sombras PCF, bloom, vegetação animada e tratamento de imagem. A interface usa fontes do Google Fonts e possui alternativas locais.

Os ajustes permitem alternar a qualidade, as sombras, a névoa e o pós-processamento, além de mudar a posição do sol. A opção Ultra exige mais da GPU. A geometria estática é agrupada por material; as sombras acompanham a exploração e são atualizadas ao mudar de destino ou iluminação.

Requer navegador moderno com WebGL 2. Os modelos e as texturas são procedurais, sem assets oficiais da franquia.

Referência de direção de arte: [entrevista da Motion Picture Association sobre os cenários do filme](https://www.motionpictures.org/2014/09/building-the-sensational-sets-of-the-maze-runner/), especialmente a construção artesanal das cabanas e a Sala dos Mapas com sua maquete. O projeto é uma interpretação, sem pretensão de reproduzir exatamente a planta ou os oito setores do filme.

## Organização

- `src/main.js`: geração do labirinto, renderização, vegetação, iluminação e movimento.
- `src/locations.js`: dimensões, locais, setores, caminhos e áreas de construção.
- `src/architecture.js`: construções, cenários dos setores, mobiliário e interações.
- `src/exploration.js`: atlas, mapa interativo, identificação dos locais e navegação entre destinos.
