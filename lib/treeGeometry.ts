export type ParticleBuffers = {
  scatter: Float32Array;
  tree: Float32Array;
  color: Float32Array;
  size: Float32Array;
  phase: Float32Array;
  count: number;
};

const TIERS = [
  { y0: 0.38, y1: 1.78, rBottom: 2.55, rTop: 1.62 },
  { y0: 1.52, y1: 2.78, rBottom: 2.05, rTop: 1.28 },
  { y0: 2.5, y1: 3.68, rBottom: 1.58, rTop: 0.94 },
  { y0: 3.4, y1: 4.48, rBottom: 1.16, rTop: 0.62 },
  { y0: 4.2, y1: 5.42, rBottom: 0.76, rTop: 0.14 },
];

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

function pickColor(seed: number): [number, number, number] {
  const roll = hash(seed);
  if (roll < 0.34) return [0.86, 0.96, 1.0];
  if (roll < 0.62) return [0.42, 0.9, 0.96];
  if (roll < 0.84) return [0.96, 0.62, 0.48];
  return [0.98, 0.52, 0.82];
}

export function buildTreeParticles(count: number): ParticleBuffers {
  const scatter = new Float32Array(count * 3);
  const tree = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);

  const trunkCount = Math.floor(count * 0.06);
  const crownCount = Math.floor(count * 0.08);
  const foliageCount = count - trunkCount - crownCount;

  for (let i = 0; i < count; i += 1) {
    const i3 = i * 3;
    const seed = i + 1;

    const scatterRadius = 0.4 + hash(seed * 3.1) * 2.6;
    const scatterAngle = hash(seed * 5.7) * Math.PI * 2;
    scatter[i3] = Math.cos(scatterAngle) * scatterRadius;
    scatter[i3 + 1] = 1.6 + hash(seed * 7.9) * 3.8;
    scatter[i3 + 2] = Math.sin(scatterAngle) * scatterRadius * 0.7;

    let x = 0;
    let y = 0;
    let z = 0;
    let pointSize = 1.4;

    if (i < foliageCount) {
      const tier = TIERS[i % TIERS.length];
      const along = hash(seed * 1.7);
      const edgeBias = 0.42 + Math.pow(hash(seed * 2.3), 0.42) * 0.58;
      const radius = (tier.rBottom + (tier.rTop - tier.rBottom) * along) * edgeBias;
      const angle = hash(seed * 4.1) * Math.PI * 2 + along * 0.8;
      const jag = 1 + Math.sin(angle * 7 + tier.y0) * 0.06;
      x = Math.cos(angle) * radius * jag;
      z = Math.sin(angle) * radius * jag;
      y = tier.y0 + (tier.y1 - tier.y0) * along;
      pointSize = 1.15 + hash(seed * 8.2) * 1.15;
    } else if (i < foliageCount + trunkCount) {
      const along = hash(seed * 2.9);
      const angle = hash(seed * 6.4) * Math.PI * 2;
      const radius = 0.08 + hash(seed * 3.3) * 0.16;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = along * 0.5;
      pointSize = 0.9 + hash(seed) * 0.5;
    } else {
      const petal = (i - foliageCount - trunkCount) % 5;
      const along = hash(seed * 9.1);
      const spread = (hash(seed * 1.3) - 0.5) * 0.34;
      const angle = (petal / 5) * Math.PI * 2 - Math.PI / 2;
      const reach = 0.12 + along * 0.62;
      x = Math.cos(angle) * reach + Math.cos(angle + Math.PI / 2) * spread * along;
      z = Math.sin(angle) * reach + Math.sin(angle + Math.PI / 2) * spread * along;
      y = 5.22 + along * 0.42 + (1 - Math.abs(spread) * 2) * 0.08;
      pointSize = 1.15 + hash(seed * 4.8) * 0.8;
    }

    tree[i3] = x;
    tree[i3 + 1] = y;
    tree[i3 + 2] = z;

    const [r, g, b] = i >= foliageCount && i < foliageCount + trunkCount
      ? [0.72, 0.42, 0.32]
      : i >= foliageCount + trunkCount
        ? [1.0, 0.78, 0.86]
        : pickColor(seed);
    color[i3] = r;
    color[i3 + 1] = g;
    color[i3 + 2] = b;
    size[i] = pointSize;
    phase[i] = hash(seed * 11.3) * Math.PI * 2;
  }

  return { scatter, tree, color, size, phase, count };
}

export type PhotoSlot = {
  y: number;
  radius: number;
  angle: number;
  width: number;
  height: number;
};

export function treeSilhouetteRadius(y: number): number {
  let radius = 0.16;
  for (const tier of TIERS) {
    if (y < tier.y0 - 0.02 || y > tier.y1 + 0.02) continue;
    const along = THREE_CLAMP((y - tier.y0) / Math.max(0.001, tier.y1 - tier.y0));
    const tierRadius = tier.rBottom + (tier.rTop - tier.rBottom) * along;
    radius = Math.max(radius, tierRadius * 1.06);
  }
  return radius;
}

function THREE_CLAMP(value: number) {
  return Math.min(1, Math.max(0, value));
}

function narrowestSilhouette(y: number, height: number) {
  let radius = treeSilhouetteRadius(y);
  const top = y + height * 0.5;
  const bottom = y - height * 0.5;
  for (let step = 0; step <= 8; step += 1) {
    const sampleY = bottom + ((top - bottom) * step) / 8;
    radius = Math.min(radius, treeSilhouetteRadius(sampleY));
  }
  return radius;
}

function visualOutline(y: number, height: number) {
  // Particle density falls off before the farthest sparkle, so keep cards
  // inside the dense foliage rather than the mathematical outer radius.
  return narrowestSilhouette(y, height) * 0.62;
}

function fitPhotoOnSurface(y: number, compact: boolean) {
  const aspect = compact ? 0.54 / 0.46 : 0.68 / 0.58;
  const minWidth = compact ? 0.28 : 0.32;
  let width = compact ? 0.46 : 0.58;

  for (let step = 0; step < 16; step += 1) {
    const height = width * aspect;
    const outline = visualOutline(y, height);
    const halfWidth = (width + 0.14) * 0.5;
    const maxRadius = outline - halfWidth - 0.12;
    if (maxRadius >= 0.06 || width <= minWidth) {
      const radius = Math.max(0.04, Math.min(Math.max(maxRadius, 0.04), outline * 0.34));
      return { width, height, radius };
    }
    width = Math.max(minWidth, width * 0.9);
  }

  const height = width * aspect;
  const outline = visualOutline(y, height);
  const halfWidth = (width + 0.14) * 0.5;
  const maxRadius = outline - halfWidth - 0.12;
  return {
    width,
    height,
    radius: Math.max(0.04, Math.min(Math.max(maxRadius, 0.04), outline * 0.34)),
  };
}

export function photoSlotsFor(count: number, compact: boolean): PhotoSlot[] {
  const total = Math.max(1, Math.min(8, count));
  const slots: PhotoSlot[] = [];
  const topY = 4.36;
  // Lowest card meets the trunk top (trunk particles end at y = 0.5).
  const bottomY = 0.76;

  for (let index = 0; index < total; index += 1) {
    const t = total === 1 ? 0.46 : index / (total - 1);
    const y = topY - t * (topY - bottomY);
    const fitted = fitPhotoOnSurface(y, compact);
    const angle = 0.35 + index * ((Math.PI * 2) / total) + t * 0.9;
    slots.push({
      y,
      radius: fitted.radius,
      angle,
      width: fitted.width,
      height: fitted.height,
    });
  }
  return slots;
}

export function photoSlotFitsTree(slot: PhotoSlot): boolean {
  const halfWidth = (slot.width + 0.14) * 0.5;
  const top = slot.y + slot.height * 0.5;
  const bottom = slot.y - slot.height * 0.5;
  const outline = visualOutline(slot.y, slot.height);
  return slot.radius + halfWidth <= outline - 0.04 && slot.radius >= 0 && top <= 4.95 && bottom >= 0.36;
}

export const WISH_SLOTS = [
  { y: 4.9, radius: 0.55, angle: 0.6 },
  { y: 4.1, radius: 0.95, angle: 1.8 },
  { y: 3.3, radius: 1.25, angle: 3.1 },
  { y: 2.5, radius: 1.55, angle: 4.4 },
  { y: 1.7, radius: 1.85, angle: 5.5 },
  { y: 3.7, radius: 1.05, angle: 0.1 },
  { y: 2.9, radius: 1.4, angle: 2.4 },
  { y: 2.1, radius: 1.7, angle: 3.7 },
];
