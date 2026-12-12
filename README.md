# The Glade

Experiência em Three.js inspirada em Maze Runner. O cenário usa geometria procedural; não inclui modelos ou cenários oficiais do filme.

## Executar

```sh
npm install
npm run dev
npm test
npm run build
```

Abra o endereço mostrado pelo Vite. `npm run preview` serve o build de produção.

## Controles

- WASD/setas: caminhar. Shift: correr. Espaço: pular.
- Mouse: olhar. Clique no cenário para capturar o cursor.
- Esc: abrir ou fechar o menu. Modos, destinos, clima e qualidade ficam nesse menu.
- E: interagir com a Caixa, torre, maquete ou painel do portal. ? noite, perto de uma cama, dormir at? o amanhecer.
- C: mergulhar no lago. Solte para voltar à superfície.
- M: ampliar o minimapa. V: alternar as câmeras existentes.
- No celular, use o joystick, os botões com símbolos e o botão de pausa.

## Organização do mundo

O labirinto circular tem raio de 805 m, dentro de um grid de 161 × 161 células de 10 m. A Clareira mede 290 × 290 m; seus muros têm aproximadamente 42 m e as quatro portas deslizam horizontalmente. A Caixa ocupa o centro. O jogador tem altura de 4 unidades. As construções têm altura duplicada, casas mais largas e camas e móveis ampliados para acompanhar essa escala. A sede e os alojamentos ficam no noroeste, a plantação no nordeste, o bosque/cemitério e a Sala dos Mapas no sudoeste, e os currais e celeiro no sudeste.

O anel interno possui corredores de aproximadamente 6 m, muita hera e poucas conexões extras. O anel intermediário tem corredores de 8 m, mais interseções, pontes sobre canais e blocos que deslizam à noite. Nos módulos externos, os corredores comuns têm cerca de 8,8 m. Galerias e câmaras são mais largas.

As oito seções externas compartilham uma linguagem de concreto brutalista. Variam em topologia, cobertura vegetal, poças e aberturas zenitais. Cada uma possui sua própria câmara de origem e patrulha de Verdugos articulados.

## Acabamento visual

Os muros combinam placas de concreto em relevo com juntas, manchas de umidade e textura com escala em metros. O concreto, a madeira e os diferentes tipos de solo usam mapas de cor, normal, rugosidade e oclusão. As texturas estão incluídas no projeto e não precisam de uma conexão com servidores externos durante o jogo. Fontes e licença CC0: [Poly Haven](https://polyhaven.com/license); lista em [public/textures/SOURCES.md](public/textures/SOURCES.md).

A plantação tem nove canteiros elevados com milho, tomates tutorados, repolhos e cenouras, sulcos de drenagem, mangueiras de gotejamento e cobertura de palha. A grama tem folhas curvas, variação de densidade e movimento ao vento. A quantidade de geometria diminui com a distância. O bosque tem uma cobertura de solo diferente da parte aberta da Clareira.

O observatório ocupa uma área de 8 × 8 unidades perto do centro, com plataforma a 16,8 unidades do solo. A altura do jogador continua em 4 unidades. Os materiais escurecem e ficam menos ásperos conforme a chuva aumenta.

## Ciclo diário

Cada dia dura 360 segundos de simulação. As portas centrais fecham gradualmente ao anoitecer e abrem ao amanhecer. O único portão externo selecionado segue a sequência:

**7 → 1 → 5 → 2 → 6 → 4 → 8 → 3**, repetindo a cada oito dias.

As fronteiras radiais possuem paredes físicas: não é possível cruzar para outro módulo por uma rota lateral. Na troca de dia, o portão anterior fecha antes de o novo abrir. As portas aguardam se o jogador estiver na área de fechamento. À noite, blocos do anel intermediário mudam suas posições nos eixos X/Z.

Destinos fechados levam o jogador até o lado interno do portão correspondente; as câmeras de observação continuam disponíveis. No modo Sala de controle, o menu permite avançar o dia e acompanhar os oito feeds das câmeras discretas dos setores.

## Seção 7

A Seção 7 possui uma aproximação reta, cinco pares de lâminas que fecham em sequência, uma ponte e uma plataforma circular suspensa sobre um abismo real. O túnel industrial é iluminado em vermelho.

Aproxime-se do painel e pressione E. Digite os oito dígitos no painel que aparece no menu. A sequência está registrada na interação com a maquete da Sala dos Mapas. Um código correto abre fisicamente o portal; atravesse o túnel para encontrar a saída. Uma queda retorna o jogador a um ponto seguro.

## Clima e renderização

As mudanças de clima preservam a atmosfera atual e fazem transições em etapas. Na tempestade, nuvens e vento se formam antes da garoa; a chuva ganha força e os raios só começam depois. Ao abrir o tempo, a chuva acaba antes da dispersão das nuvens. O calor também aumenta e diminui gradualmente. O menu permite ligar o clima variável e pausar a passagem do tempo.

O minimapa é o único painel permanente da versão desktop. O modo automático mantém alcance de 1.250 m; Alta e Ultra ampliam para 1.900 m e 2.800 m. Paredes e vegetação usam instâncias por região; a folhagem distante reduz seu número de planos. As câmeras de vigilância atualizam seus feeds alternadamente.

## Validação

Os testes verificam escala e quadrantes, paredes recíprocas, limites fechados, quatro portas centrais, oito acessos externos, isolamento diário dos módulos, ordem do ciclo, progressão das lâminas, código de saída, pisos e abismos, patrulhas, movimento do jogador e transições de todos os climas.

## Histórico de versionamento

O histórico foi reconstruído em 12/12/2026 a partir dos registros locais das edições de 3, 4, 7 e 12 de dezembro de 2026. Cada commit de alteração corresponde ao estado recuperado após um pedido. A data de autoria vem do registro original da edição; a data de criação do commit registra a reconstrução. As mensagens incluem também o horário do pedido correspondente.
