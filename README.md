# Street Evolution — Cidade 02

## Abrir no Android
1. Extrai a pasta `Street_Evolution_Cidade_02.zip`.
2. Abre a pasta no Acode.
3. Abre `index.html` e usa a pré-visualização.
4. Se o navegador bloquear módulos JavaScript ao abrir como ficheiro local, usa a pré-visualização/servidor local do Acode.

## Estrutura
- `index.html`: interface e canvas.
- `css/style.css`: estilos e controlos tácteis.
- `js/world.js`: mapa, bairros, estradas, edifícios, parques e grafo de cruzamentos.
- `js/traffic.js`: NPCs e circulação entre cruzamentos.
- `js/game.js`: renderização, jogador, colisões, câmara, corridas e interface.
- `js/main.js`: entrada da aplicação.

## Estado desta build
- Mundo lógico de 3600 × 2800 unidades.
- Seis áreas identificáveis, rede de avenidas e ruas.
- Edifícios, parques, passeios, marcações de estrada e passadeiras.
- NPCs com rotas entre cruzamentos.
- Limites do mundo e colisões básicas com edifícios.
- Corridas normais com checkpoints e trânsito ativo.
- Evento boss com barreiras temporárias.
- Mini-mapa e mapa completo.

## Próximas melhorias técnicas
A simulação atual é uma base de prototipagem. Ainda falta implementar semáforos, rotas com pathfinding, colisões veículo-veículo com impulso/rotação, circuito de boss com sentido de circulação e câmara traseira pseudo-3D ligada ao mesmo mapa lógico. Não tratar os valores de colisão atuais como física final.
