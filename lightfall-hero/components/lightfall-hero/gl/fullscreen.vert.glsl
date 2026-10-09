#version 300 es
// One triangle that covers the whole target. No vertex buffer: gl_VertexID is enough.
//   id 0 → (0, 0)   id 1 → (2, 0)   id 2 → (0, 2)
// The part outside the screen is clipped for free, and a single triangle has no diagonal seam to shade twice.
out vec2 vUv;

void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
