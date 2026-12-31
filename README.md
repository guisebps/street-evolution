# Street Evolution

Protótipo mobile-first de um jogo de corridas e exploração urbana. O GitHub Pages é o ambiente de teste; o objetivo de produto é uma aplicação Android instalável, empacotada com os recursos do jogo e sem depender do browser.

## Testar já
- **Versão de teste:** https://guisebps.github.io/street-evolution/
- Abre no telemóvel Android/Chrome e experimenta os controlos tácteis.
- O mapa abre pelo botão **MAPA**; a corrida normal e o evento boss são protótipos de teste.
- Esta versão web não é ainda a versão final nem representa uma validação num dispositivo Android físico.

## Android
- O workflow de compilação gera um APK de debug em cada alteração aos módulos principais.
- Último APK compilado: artefacto `street-evolution-debug-apk` no workflow [Build Android APK](https://github.com/guisebps/street-evolution/actions/workflows/build-android.yml).
- O APK de debug destina-se a testes. A distribuição final exigirá uma build de release assinada e validação em dispositivos reais.

## Estrutura
- `index.html`, `style.css`: interface e controlos.
- `main.js`: arranque e service worker.
- `game.js`: renderização, jogador, colisões, câmara, corridas e interface.
- `world.js`: mapa, bairros, estradas, edifícios, parques e grafo de cruzamentos.
- `traffic.js`: NPCs e circulação entre cruzamentos.
- `driving.js`: movimento, direção, travagem e marcha-atrás.
- `vehicle3d.js`: modelos low-poly procedurais desenhados em Canvas (ainda não são modelos 3D GLB/WebGL).

## Estado atual
- Mundo lógico de 4800 × 4000 unidades, com dez zonas identificadas.
- Avenidas, ruas e ligações diagonais, edifícios e parques.
- Trânsito NPC e mapa/minimapa.
- Câmara traseira pseudo-3D, veículos low-poly e controlos tácteis.
- Corridas normais com checkpoints e evento boss experimental.
- Física arcade provisória; colisões e apresentação visual ainda precisam de iteração.

## Validação
O GitHub Actions executa verificações de sintaxe, testes unitários de mundo/trânsito/condução/modelos e um teste Playwright em viewport móvel que verifica arranque, mapa, controlos e erros JavaScript. O screenshot desse teste é um teste de browser automatizado, não uma captura de um telemóvel físico.
