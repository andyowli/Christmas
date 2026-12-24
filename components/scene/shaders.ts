export const particleVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
attribute vec3 aScatter;
attribute vec3 aTree;
uniform float uTime;
uniform float uMorph;
uniform float uPixelRatio;
uniform float uReflect;
varying vec3 vColor;
varying float vTwinkle;

void main() {
  float morph = smoothstep(0.0, 1.0, uMorph);
  vec3 pos = mix(aScatter, aTree, morph);
  float drift = (1.0 - morph) * 0.18;
  pos.x += sin(uTime * 0.7 + aPhase) * drift;
  pos.y += cos(uTime * 0.55 + aPhase * 1.3) * drift * 0.6;
  pos.z += sin(uTime * 0.4 + aPhase * 0.7) * drift;
  pos.y += sin(uTime * 1.4 + aPhase) * 0.018 * morph;

  if (uReflect > 0.5) {
    pos.y = -pos.y * 0.78 - 0.08;
    pos.x += sin(uTime * 1.6 + pos.z * 1.4) * 0.045;
  }

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  float size = aSize * (uReflect > 0.5 ? 0.72 : 1.0);
  gl_PointSize = clamp(size * uPixelRatio * (34.0 / max(0.001, -mvPosition.z)), 1.8, 16.0);
  vColor = aColor;
  vTwinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase);
}
`;

export const particleFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vTwinkle;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv);
  if (dist > 0.5) discard;
  float core = smoothstep(0.5, 0.0, dist);
  float glow = pow(core, 1.65);
  float alpha = glow * uOpacity * (0.62 + vTwinkle * 0.38);
  gl_FragColor = vec4(vColor * (0.95 + glow * 0.85), alpha);
}
`;

export const auroraVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const auroraFragment = /* glsl */ `
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

void main() {
  vec2 uv = vUv;
  float rise = uv.y;
  float curtain = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float wave = sin(uv.x * (3.2 + fi) + uTime * (0.18 + fi * 0.05) + fi) * 0.08;
    float band = abs(uv.x - (0.22 + fi * 0.18) - wave);
    float width = 0.045 + noise(vec2(uv.y * 3.0, uTime * 0.2 + fi)) * 0.05;
    curtain += smoothstep(width, 0.0, band) * (0.35 + 0.2 * sin(uTime * 0.4 + fi));
  }
  float veil = noise(vec2(uv.x * 4.0, uv.y * 2.0 - uTime * 0.12));
  float mask = smoothstep(0.02, 0.22, rise) * smoothstep(1.0, 0.55, rise);
  float alpha = curtain * mask * (0.35 + veil * 0.4);
  vec3 teal = vec3(0.25, 0.95, 0.86);
  vec3 violet = vec3(0.62, 0.38, 0.98);
  vec3 color = mix(violet, teal, uv.x + sin(uTime * 0.15) * 0.15);
  gl_FragColor = vec4(color, min(0.78, alpha * 1.35));
}
`;

export const trailVertex = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
uniform float uPixelRatio;
varying vec3 vColor;
void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp(aSize * uPixelRatio * (24.0 / max(0.001, -mvPosition.z)), 1.2, 9.0);
  vColor = aColor;
}
`;

export const trailFragment = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float dist = length(uv);
  if (dist > 0.5) discard;
  float glow = pow(smoothstep(0.5, 0.0, dist), 1.4);
  gl_FragColor = vec4(vColor, glow * uOpacity);
}
`;
