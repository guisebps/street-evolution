# Street Evolution — evolução para 3D real

## Estado da implementação
- Nova branch `feature/real-3d-world`: introduz Three.js como renderer de mundo em tempo real, mantendo o módulo de física/condução e o minimapa existentes.
- A cena 3D tem estrada, passeios, edifícios volumétricos, janelas instanciadas, parques, árvores, luz direcional, sombras e câmara de perseguição.
- O Corolla inicial usa primeiro o GLB comunitário 1990s Sedan da Grab3D (CC0), com fallback para um sedã CC0 da Mint; parte dos edifícios, árvores e veículos NPC usa GLB comunitários do Low Poly City Kit; o jogo mantém geometria de recurso caso o download dos modelos não esteja disponível. Os modelos são descarregados uma vez e guardados na cache offline quando a app tem ligação.
- Three.js e GLTFLoader são empacotados localmente pelo esbuild; o runtime não depende de CDN para o motor.
- O mapa jogável foi reduzido de 5 km × 5 km para **3 km × 3 km**; os testes de mundo foram atualizados para validar a nova escala.
- A geração procedural de edifícios foi densificada com lotes menores e intervalos mais curtos. A elevação do terreno fica explicitamente adiada para uma fase posterior.
O jogo atual é mobile-first, Canvas 2D com projeção pseudo-3D, JavaScript ES modules e Capacitor Android. A condução, colisões, trânsito, corridas, mapa e HUD existentes devem manter-se operacionais durante a migração.

### Etapa gratuita inicial (concluída)
- Criado `webgl3d.js`, um renderer WebGL híbrido que reutiliza a malha low-poly existente do Corolla e rasteriza os triângulos no GPU.
- O Corolla do jogador passa a usar WebGL quando disponível; o renderizador Canvas 2D original mantém-se como fallback automático se o contexto WebGL não estiver disponível.
- O renderer foi incluído no build web, na cache offline e nos workflows de validação/Android.
- Adicionados testes para triangulação, projeção com direção e canais de cor da geometria WebGL.

### Etapa gratuita inicial (histórico)
- Adicionado `city3d.js`, com detalhes procedurais de cobertura (unidades AVAC/ventilação e antenas) desenhados na projeção existente.
- Integrado no renderizador da cidade sem dependências externas, sem subscrições e sem alterar física, tráfego ou corridas.
- O módulo foi incluído no `build:web` para também seguir para a distribuição Android.
- Esta etapa melhora a geometria visual, mas **não é ainda um renderer WebGL/Three.js**. A migração para 3D real continua por fazer e exige integração e testes próprios.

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
1. Criar renderer WebGL isolado com Three.js e feature flag de fallback, usando dependências gratuitas.
2. Criar uma cena piloto com geometria procedural (sem GLB pago) e sincronizá-la com as coordenadas do mundo.
3. Renderizar um asset GLB piloto apenas se existir um ficheiro com licença e exportação gratuitas.
4. Adicionar instancing/LOD e migrar progressivamente cenário, tráfego e veículos.
5. Executar testes unitários, Playwright mobile e build Android.
