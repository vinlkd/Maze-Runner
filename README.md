# Maze Runner - A Clareira

Experiência 3D procedural em Three.js, inspirada em Maze Runner.

## Executar

```sh
npm install
npm run dev
npm test
npm run build
```

## Escala e organização

Conforme a correção solicitada depois da planta técnica, o jogador permanece com **4 unidades de altura**. A Clareira mantém os **290 × 290** da versão anterior. As novas construções, portas, camas, mesas, cercas e escadas usam ampliação de 2 vezes para manter proporção com esse jogador; a distribuição da planta foi expandida para caber na área maior.

O plano base é XZ, com Y para cima, Norte em -Z e centro em (0,0,0). O campo aberto fica a oeste. A leste há 210 árvores de grande porte, e outras 9 formam o agrupamento no extremo noroeste. O terreno tem pequenas ondulações, com bases planas sob as estruturas e trilhas.

As muralhas têm 100 de altura e 15 de espessura. Com a Clareira de 290, o contorno externo mede 320 de lado. Existem quatro aberturas centrais de 12 de largura e 100 de altura, cada uma fechada por duas folhas maciças de 6. Contrafortes de 2 × 1,5 ficam na face interna a cada 10 unidades.

## Construções

- **A Caixa:** plataforma central nivelada com o solo, tampas metálicas deslizantes, proteção em três lados, pórtico com roldana, corda e quatro caixotes. A plataforma sobe e desce pela tecla E.
- **Torre de Vigilância:** estrutura afunilada, vigas inclinadas, contraventamentos em X, amarrações, escada e plataforma acessível.
- **Jardins:** 12 canteiros elevados com milho, tomates, repolhos e cenouras, corredores, gotejamento, palha, estacas e baldes.
- **Amansador:** prisão estreita de troncos, telhado inclinado com pedras e porta de grades funcional.
- **Sede:** cabana orgânica em domo, entrada para nordeste, paredes de madeira e barro, redes e quatro colchonetes.
- **Cozinha e Refeitório:** galpão aberto de oito pilares, telhado de duas águas, fogão, chaminé com fumaça, panelas e mesas externas.
- **Campo Santo:** 14 montes baixos e ovalados, cruzes de gravetos e pequenas placas sem identificação dos locais.
- **Sala dos Mapas:** cabana circular no bosque, troncos horizontais, telhado cônico, porta maciça para oeste e mesa central com maquete baseada nas paredes reais do labirinto.
- **Cercado e Matadouro:** três currais, galpão de canto, cochos, porcos e galinhas.

O lago e os galpões extras da organização anterior não fazem parte desta planta.

## Controles

- WASD/setas: caminhar. Shift: correr. Espaço: pular.
- Mouse: olhar; clique no cenário para capturar o cursor.
- E: interagir com a Caixa, torre, prisão ou maquete. À noite, perto dos colchonetes da Sede, dormir até o amanhecer.
- Esc: menu de modos, destinos, clima, qualidade e Sala de controle.
- M: ampliar o minimapa. V: alternar perspectivas.

O labirinto externo continua circular e dividido em oito setores. Cada dia dura 360 segundos; os acessos externos seguem a ordem **7, 1, 5, 2, 6, 4, 8, 3**. A Seção 7 tem lâminas, ponte, abismo e portal com código de oito dígitos. As mudanças de clima continuam graduais.

## Materiais e validação

Concreto, madeira e solo usam mapas PBR locais de cor, normal, rugosidade e oclusão. Fontes e licença CC0: [Poly Haven](https://polyhaven.com/license), listadas em [public/textures/SOURCES.md](public/textures/SOURCES.md). A grama e as copas usam instâncias e níveis de detalhe por distância.

Os testes verificam a escala do jogador, a organização, os acessos das muralhas, contrafortes, vegetação, topografia, pisos, portas, camas, conexões do labirinto, isolamento dos setores, salto, clima e mecânica da saída. O histórico anterior foi reconstruído dos registros locais; as novas alterações são registradas nas datas reais dos commits.
