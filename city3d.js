// Street Evolution — detalhes 3D procedurais para coberturas urbanas.
// Desenhado no pipeline de projeção existente: sem dependências externas,
// sem downloads de modelos e compatível com Android/WebView.
export function drawRooftopDetails(ctx, building, projectedQuad) {
  const { x, y, w, h, type, seed = 0 } = building;
  const roofZ = type === "tower" ? 208 : type === "warehouse" ? 115 : type === "shop" ? 151 : 123;
  const unitCount = type === "warehouse" ? 3 : type === "tower" ? 2 : 1;

  // Unidades técnicas (AVAC/ventilação) com laterais e tampa em perspetiva.
  for (let i = 0; i < unitCount; i++) {
    const unitW = type === "warehouse" ? 34 : 24;
    const unitH = type === "warehouse" ? 27 : 19;
    const unitD = type === "warehouse" ? 30 : 22;
    const px = x + w * (0.25 + i * (0.22 + (seed % 3) * 0.015));
    const py = y + h * (0.28 + ((seed + i * 7) % 4) * 0.12);
    const z0 = roofZ + 3, z1 = z0 + unitH;
    const front = [
      {x:px,y:py,z:z0},{x:px+unitW,y:py,z:z0},
      {x:px+unitW,y:py,z:z1},{x:px,y:py,z:z1}
    ];
    const side = [
      {x:px+unitW,y:py,z:z0},{x:px+unitW,y:py+unitD,z:z0},
      {x:px+unitW,y:py+unitD,z:z1},{x:px+unitW,y:py,z:z1}
    ];
    const top = [
      {x:px,y:py,z:z1},{x:px+unitW,y:py,z:z1},
      {x:px+unitW,y:py+unitD,z:z1},{x:px,y:py+unitD,z:z1}
    ];
    projectedQuad(front, "#626d6c", "#344044", 1);
    projectedQuad(side, "#465254", "#303a3c", 1);
    projectedQuad(top, "#87908a", "#394345", 1);
    // Grelha de ventilação na face frontal.
    for (let vent = 0; vent < 3; vent++) {
      const vx = px + 5 + vent * (unitW - 10) / 3;
      projectedQuad([
        {x:vx,y:py-0.4,z:z0+5},{x:vx+2,y:py-0.4,z:z0+5},
        {x:vx+2,y:py-0.4,z:z1-5},{x:vx,y:py-0.4,z:z1-5}
      ], "#aab2a8");
    }
  }

  // Antena curta em edifícios altos; evita silhuetas idênticas.
  if (type === "tower" && seed % 2 === 0) {
    const ax = x + w * 0.72, ay = y + h * 0.3;
    const base = {x:ax,y:ay,z:roofZ+3};
    const tip = {x:ax,y:ay,z:roofZ+48};
    const a = projectedQuad([
      base, {x:ax+2,y:ay,z:roofZ+3},
      {x:ax+2,y:ay,z:roofZ+48}, tip
    ], "#465153");
    void a;
    const p0 = projectedQuad([
      {x:ax-8,y:ay,z:roofZ+34},{x:ax+8,y:ay,z:roofZ+34},
      {x:ax+8,y:ay,z:roofZ+37},{x:ax-8,y:ay,z:roofZ+37}
    ], "#d5b66d");
    void p0;
  }
}
