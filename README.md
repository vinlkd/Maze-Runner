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
- **Espaço:** pular, com gravidade, aterrissagem, limite de teto e apoio em obstáculos baixos. No celular, use o botão **Pular**.
- **Mouse:** olhar com o cursor capturado; arrastar também funciona sem captura.
- **Esc:** liberar o cursor. **V:** alternar câmera. **M:** expandir mapa.
- Nas câmeras cinematográfica e aérea, arraste para orbitar e use o scroll para aproximar.
- No celular, use o joystick para caminhar e arraste no cenário para olhar.
- A saída está na borda norte do labirinto, depois do portão 01.
- **Setores:** ativa a visita com o teclado. **← / →** alternam entre os oito setores; **↑ / ↓** percorrem a visão geral e as seis zonas de cada setor. As setas não movimentam o personagem durante a visita. O botão × sai desse modo.
- **Teleportar:** inicia sempre na entrada do setor 1, em primeira pessoa. **Próximo setor / Anterior** ou **→ / ←** levam o personagem pela sequência até o setor 8, sem voltar automaticamente ao início. **Recomeçar no 1** reinicia a sequência. WASD permite explorar entre os teleportes; fechar o painel mantém o personagem no local.
- **Locais e setores:** organiza a clareira e os oito setores em uma lista expansível com 71 destinos (15 locais da clareira, oito visões regionais e 48 zonas). Clicar posiciona a câmera ou leva o jogador à entrada. No mapa expandido, os pontos também podem ser clicados.
- **Ver setor / Mapa geral:** alterna o mapa completo com o mapa da região atual. As zonas são numeradas de 1 a 6 em cada setor.
- **E:** acionar o elevador da Caixa, subir/descer da torre de vigia ou examinar a maquete na Sala dos Mapas. No celular, toque no aviso de interação.

## Cenário e gráficos

Labirinto determinístico de **101 × 101 células**, com **1.616 metros de lado**, aproximadamente 6,7 vezes a área da versão de 624 metros. A clareira mantém **240 × 240 metros**. Muralhas de aproximadamente 60 metros e quatro portões cercam o acampamento. Todas as **10.201 células** permanecem conectadas.

A clareira contém casa principal de dois andares com escada e galeria acessível, três cabanas de alojamento com camas e redes, cozinha com fornos e bancadas, refeitório com mesas coletivas, enfermaria, oficina, depósito, hortas com irrigação, currais com animais, bosque memorial, Xadrez, torre de vigia, fogueira e a Caixa com elevador animado. A Sala dos Mapas tem uma maquete tridimensional sobre a mesa e fica junto ao bosque.

Os **oito setores autorais** reinterpretam a atmosfera do filme e cobrem toda a região externa à clareira. Cada um ocupa entre **0,26 e 0,37 km²**, com largura e profundidade máximas entre 656 e 752 metros. Cada setor tem seis zonas, de 80 a 144 metros de lado, avenidas principais de 48 metros de largura, rotas alternativas e ligações com os setores vizinhos. Não são apenas salas isoladas.

1. **Aquedutos:** entrada monumental, canais de distribuição, aqueduto de dois níveis, reservatórios elevados, bacias de decantação e casa das comportas.
2. **Ruínas:** nave desmoronada, arcos partidos, obeliscos rachados, salões soterrados, anfiteatro e última coluna.
3. **Corredor de lâminas:** pórticos industriais, avenida das aletas, galeria de trilhos, portas móveis, manutenção e grandes lâminas.
4. **Jardim esquecido:** claustro, poços cobertos, estufa em ruínas, praça de árvores, galeria de raízes e torre coberta de trepadeiras.
5. **Cisternas:** dutos, reservatórios, fazenda de tanques, estação de bombeamento, pontes dos canais e central hidráulica.
6. **Pátio das colunas:** salão de quarenta colunas, galeria quebrada, pedreira, estruturas sobrepostas, blocos caídos e agulhas de concreto.
7. **Abismo dos Verdugos:** posto de acesso, baias de manutenção, trincheira gradeada, ninho com modelos mecânicos de Verdugos, câmara de contenção e terminal WCKD.
8. **Núcleo mecânico:** turbinas e ventiladores animados, engrenagens giratórias, espinha industrial, câmara de energia e observatório de controle.

Cada zona final tem um console para acionar uma comporta com **E**. Os Verdugos são modelos ambientais estacionários. As estruturas incluem milhares de peças distribuídas pelas zonas e por seus corredores de ligação.

Texturas procedurais geradas localmente, iluminação solar, sombras PCF, bloom, vegetação animada e tratamento de imagem. A interface usa fontes do Google Fonts e possui alternativas locais.

Os setores são identificados apenas por algarismos grandes com aparência de tinta envelhecida nas faces reais das muralhas; as placas suspensas com nomes foram removidas. O personagem mantém 2 metros nominais, com fator de escala visual 2 para se ajustar aos objetos procedurais e colisão de raio 0,7 unidade de cena.

Os ajustes permitem alternar a qualidade, as sombras, a névoa e o pós-processamento, além de mudar a posição do sol. A opção Ultra exige mais da GPU. A geometria estática da clareira é agrupada por material; as muralhas e as estruturas dos setores usam instâncias organizadas em blocos espaciais de 128 metros. Durante a exploração, os blocos distantes deixam de ser renderizados. As colisões usam uma grade espacial, e o desenho base dos mapas é armazenado em cache. As sombras acompanham a exploração e são atualizadas ao mudar de destino ou iluminação.

**Automática** é a qualidade inicial: limita o número de pixels, reduz a distância dos detalhes, usa sombras menores, diminui a densidade da grama e renderiza diretamente, dispensando os passes adicionais de bloom e granulação. A resolução se adapta ao tempo de cada quadro. Alta e Ultra preservam opções mais exigentes. Os shaders são preparados durante o carregamento; as matrizes dos objetos estáticos são congeladas, os mapas e a visibilidade espacial são atualizados em intervalos, e mecanismos fora de vista deixam de ser animados. A aceleração, a frenagem e a orientação da câmera usam suavização baseada no tempo.

Requer navegador moderno com WebGL 2. Os modelos e as texturas são procedurais, sem assets oficiais da franquia.

Referência de direção de arte: [entrevista da Motion Picture Association sobre os cenários do filme](https://www.motionpictures.org/2014/09/building-the-sensational-sets-of-the-maze-runner/), especialmente a construção artesanal das cabanas e a Sala dos Mapas com sua maquete. O projeto é uma interpretação, sem pretensão de reproduzir exatamente a planta ou os oito setores do filme.

## Organização

- `src/main.js`: geração do labirinto, renderização, vegetação, iluminação e movimento.
- `src/locations.js`: dimensões, locais, setores, caminhos e áreas de construção.
- `src/maze-layout.js`: geração determinística, zonas amplas, avenidas, rotas alternativas e conectividade.
- `src/architecture.js`: construções, cenários dos setores, mobiliário e interações.
- `src/sector-architecture.js`: seis ambientes por setor, detalhes regionais, mecanismos e instâncias espaciais.
- `src/region-exploration.js`: atlas, mapas regionais, visita com setas, identificação dos locais e navegação entre destinos.
- `src/player-motion.js`: aceleração, frenagem, pulo, gravidade e aterrissagem, independentemente da taxa de quadros.

## Verificações

Execute `npm test` para verificar a cobertura dos oito setores, as 48 zonas, a conectividade de toda a malha, as paredes recíprocas e os quatro portões da clareira em três sementes diferentes, além do pulo em 30/60/120 FPS, limite de teto, frenagem e limpeza do movimento após teleporte. Execute `npm run build` para gerar a versão de produção.
