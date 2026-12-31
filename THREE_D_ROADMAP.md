# Street Evolution — evolução para 3D real

## Estado da implementação
O jogo atual é mobile-first, Canvas 2D com projeção pseudo-3D, JavaScript ES modules e Capacitor Android. A condução, colisões, trânsito, corridas, mapa e HUD existentes devem manter-se operacionais durante a migração.

## Decisões técnicas
- Introduzir WebGL numa camada isolada e progressiva; manter Canvas como fallback.
- Manter mundo, condução, tráfego e corridas como fonte de verdade em coordenadas existentes.
- Converter coordenadas do mundo para uma cena 3D com escala e origem consistentes.
- Usar GLB/glTF para assets, materiais PBR, instancing para edifícios/vegetação repetidos e LOD/culling para telemóveis.
- Não migrar a física nem a lógica de gameplay nesta primeira etapa.
- Validar Safari/Chrome mobile e a build Capacitor Android; testar perda de WebGL e fallback.

## Primeiro ativo
Foi gerado no Meshy um edifício comercial urbano estilizado:
- Preview task: `01a2cc1d-a478-7509-991a-ea428cc26e36`
- Textured task: `01a2cc1e-0573-7467-aae7-1d9957483ccc`
- Topologia quad, alvo de 7.500 faces, textura PBR 2K.
- Geração e texturização concluídas.
- Exportação GLB bloqueada pelo plano Meshy atual ("Please upgrade plan to download models"). O ativo ainda não está no repositório.

## Próximas etapas
1. Desbloquear exportação GLB ou fornecer GLB licenciado equivalente.
2. Criar renderer WebGL isolado e feature flag de fallback.
3. Renderizar um asset GLB piloto e comparar com os edifícios procedurais.
4. Adicionar instancing/LOD e migrar progressivamente cenário, tráfego e veículos.
5. Executar testes unitários, Playwright mobile e build Android.
