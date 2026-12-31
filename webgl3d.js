// Hybrid WebGL vehicle renderer for Street Evolution.
// Reuses the existing low-poly Corolla mesh and keeps Canvas 2D as a safe fallback.
import { buildVehicleMesh } from "./vehicle3d.js";

const SIZE = 256;
const layerOrder = { body: 0, cabin: 1, glass: 2, details: 3, wheel: 4 };
const hexColor = (hex) => {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255, 1];
};

export function createVehicleTriangleData(mesh, scale, relativeAngle = 0, center = { x: SIZE / 2, y: SIZE / 2 }, perspective = 0.0017) {
  const turn = relativeAngle;
  const cs = Math.cos(turn), sn = Math.sin(turn);
  const projected = mesh.faces.map(face => {
    let depth = 0;
    const points = face.v.map(([x, y, z]) => {
      const rx = x * cs - y * sn;
      const ry = x * sn + y * cs;
      const k = 1 - ry * perspective;
      depth += ry;
      return {
        x: (center.x + rx * scale * k) / SIZE * 2 - 1,
        y: 1 - (center.y + ry * scale * k - z * scale * 0.72 * k) / SIZE * 2,
      };
    });
    return { points, color: hexColor(face.c), layer: face.layer, depth: depth / face.v.length };
  }).sort((a, b) => (layerOrder[a.layer] - layerOrder[b.layer]) || (b.depth - a.depth));

  const vertices = [];
  for (const face of projected) {
    for (let i = 1; i < face.points.length - 1; i++) {
      for (const point of [face.points[0], face.points[i], face.points[i + 1]]) {
        vertices.push(point.x, point.y, 0, ...face.color);
      }
    }
  }
  return new Float32Array(vertices);
}

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create WebGL shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "WebGL shader compilation failed";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createRenderer() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  let gl;
  try {
    gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  if (!gl) return null;

  try {
    const vertex = compileShader(gl, gl.VERTEX_SHADER, `
      attribute vec3 a_position;
      attribute vec4 a_color;
      varying vec4 v_color;
      void main() {
        gl_Position = vec4(a_position, 1.0);
        v_color = a_color;
      }
    `);
    const fragment = compileShader(gl, gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec4 v_color;
      void main() {
        gl_FragColor = v_color;
      }
    `);
    const program = gl.createProgram();
    if (!program) throw new Error("Unable to create WebGL program");
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL program link failed");
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error("Unable to create WebGL buffer");
    return { canvas, gl, program, buffer, position: gl.getAttribLocation(program, "a_position"), color: gl.getAttribLocation(program, "a_color") };
  } catch {
    return null;
  }
}

let renderer;
let unavailable = false;

export function drawWebGLVehicle(ctx, car, screen, scale, relativeAngle, options = {}) {
  if (unavailable) return false;
  if (!renderer) {
    renderer = createRenderer();
    if (!renderer) {
      unavailable = true;
      return false;
    }
  }
  const { gl, canvas, program, buffer } = renderer;
  const mesh = buildVehicleMesh(car.modelType || options.type || "corolla", car.color || options.color || "#9b303b");
  const vertices = createVehicleTriangleData(mesh, scale, relativeAngle + (options.steering || 0) * 0.10,
    { x: SIZE / 2, y: SIZE / 2 }, options.perspective ?? 0.0017);

  gl.viewport(0, 0, SIZE, SIZE);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
  const stride = 7 * Float32Array.BYTES_PER_ELEMENT;
  gl.enableVertexAttribArray(renderer.position);
  gl.vertexAttribPointer(renderer.position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(renderer.color);
  gl.vertexAttribPointer(renderer.color, 4, gl.FLOAT, false, stride, 3 * Float32Array.BYTES_PER_ELEMENT);
  gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 7);

  ctx.save();
  ctx.fillStyle = "#10171999";
  ctx.beginPath();
  ctx.ellipse(screen.x + 2, screen.y + scale * 8, mesh.width * scale * 0.62, mesh.length * scale * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(canvas, screen.x - SIZE / 2, screen.y - SIZE / 2);
  if (options.brake) {
    const y = screen.y + mesh.length * scale * 0.47;
    ctx.fillStyle = "#ff443dcc";
    ctx.fillRect(screen.x - mesh.width * scale * 0.43, y, mesh.width * scale * 0.2, Math.max(1, scale * 2.8));
    ctx.fillRect(screen.x + mesh.width * scale * 0.23, y, mesh.width * scale * 0.2, Math.max(1, scale * 2.8));
  }
  ctx.restore();
  return true;
}
