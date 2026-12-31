# Street Evolution

Protótipo mobile-first de um jogo de corridas e exploração urbana. O site GitHub Pages é, nesta fase, um ambiente de teste; o objetivo de produto é uma aplicação Android instalável, empacotada com os recursos do jogo e sem depender do browser.

## Teste de desenvolvimento
- URL de teste: https://guisebps.github.io/street-evolution/
- O jogo usa HTML, CSS, JavaScript ES modules e Canvas.
- No Android, o modo de ecrã inteiro/PWA depende do suporte do navegador e dos critérios de instalação.
- A versão final Android será empacotada como aplicação nativa através de Capacitor, com APK para instalação e AAB para distribuição.

## Estrutura atual
- `index.html`: interface e canvas.
- `style.css`: estilos e controlos tácteis.
- `main.js`: ponto de entrada e registo do service worker.
- `game.js`: renderização, jogador, colisões, câmara, corridas e interface.
- `world.js`: mapa, bairros, estradas, edifícios, parques e grafo de cruzamentos.
- `traffic.js`: NPCs e circulação entre cruzamentos.
- `manifest.webmanifest`, `sw.js`, `icons/`: suporte de instalação web e cache offline para testes.

## Estado atual do protótipo
- Mundo lógico de 3600 × 2800 unidades.
- Seis áreas identificáveis, rede de avenidas e ruas.
- Edifícios, parques, passeios, marcações de estrada e passadeiras.
- NPCs com rotas entre cruzamentos.
- Limites do mundo e colisões básicas com edifícios.
- Corridas normais com checkpoints e trânsito ativo.
- Evento boss com barreiras temporárias.
- Mini-mapa e mapa completo.

## Próximas etapas
1. Validar o arranque e corrigir erros de execução.
2. Melhorar o desenho da cidade e a simulação de trânsito.
3. Implementar a câmara traseira pseudo-3D e melhorar a física de condução.
4. Integrar progressão, garagem e atividades.
5. Empacotar e testar a aplicação Android (APK/AAB).

A física de colisão atual é provisória e não deve ser tratada como física final.
