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

## Cenário e gráficos

Labirinto determinístico de 23 × 23 células, clareira central, muralhas de aproximadamente 50 metros, portões, trepadeiras, árvores, grama animada, acampamento, fogueira, lago, partículas e pássaros. Texturas procedurais geradas localmente, iluminação solar, sombras PCF, bloom e tratamento de imagem. A interface usa fontes do Google Fonts e possui alternativas locais.

Os ajustes permitem alternar a qualidade, as sombras, a névoa e o pós-processamento, além de mudar a posição do sol. A opção Ultra exige mais da GPU. A geometria estática é agrupada por material e as sombras são atualizadas quando a iluminação muda.

Requer navegador moderno com WebGL 2. Os modelos e as texturas são procedurais, sem assets oficiais da franquia.
