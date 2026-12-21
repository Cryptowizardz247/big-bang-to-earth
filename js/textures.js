import * as THREE from 'three';

// Deterministic pseudo-random & 2D fractal noise for procedural planets
function hash2D(x, y, seed = 42) {
  let n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, octaves = 5, seed = 42) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq, seed + i * 13);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

// Seamless spherical-ish noise (maps longitude seamlessly using cos/sin)
function sphereFbm(u, v, scale = 3.5, octaves = 5, seed = 42) {
  const angle = u * Math.PI * 2;
  const nx = Math.cos(angle) * scale * 0.5 + 10;
  const nz = Math.sin(angle) * scale * 0.5 + 10;
  const ny = v * scale + 10;
  return fbm(nx + nz * 0.35, ny + nz * 0.65, octaves, seed);
}

export function createGlowTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.18, 'rgba(255, 250, 235, 0.85)');
  grad.addColorStop(0.45, 'rgba(255, 210, 140, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSunTexture(width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  const data = img.data;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = sphereFbm(u, v, 8.0, 5, 11);
      const hot = Math.pow(n, 1.3);
      const idx = (y * width + x) * 4;
      data[idx] = Math.min(255, 220 + hot * 35);
      data[idx + 1] = Math.min(255, 95 + hot * 145);
      data[idx + 2] = Math.min(255, 15 + hot * 85);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEarthTextures(width = 1024, height = 512) {
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const specCanvas = document.createElement('canvas');
  const cloudCanvas = document.createElement('canvas');
  const nightCanvas = document.createElement('canvas');

  [colorCanvas, bumpCanvas, specCanvas, cloudCanvas, nightCanvas].forEach((c) => {
    c.width = width;
    c.height = height;
  });

  const cCtx = colorCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const sCtx = specCanvas.getContext('2d');
  const clCtx = cloudCanvas.getContext('2d');
  const nCtx = nightCanvas.getContext('2d');

  const cImg = cCtx.createImageData(width, height);
  const bImg = bCtx.createImageData(width, height);
  const sImg = sCtx.createImageData(width, height);
  const clImg = clCtx.createImageData(width, height);
  const nImg = nCtx.createImageData(width, height);

  const seaLevel = 0.51;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2; // 0 at equator, 1 at poles

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const idx = (y * width + x) * 4;

      // Elevation
      const e = sphereFbm(u, v, 4.2, 6, 101);
      const moisture = sphereFbm(u + 0.3, v + 0.1, 5.0, 4, 207);
      const polarIce = lat + (e - 0.5) * 0.25 > 0.87;

      let r = 0, g = 0, b = 0;
      let bump = 0;
      let spec = 0;
      let night = 0;

      if (polarIce) {
        r = 232; g = 242; b = 248;
        bump = 160;
        spec = 40;
      } else if (e < seaLevel) {
        // Deep to shallow ocean
        const depth = Math.max(0, (seaLevel - e) / seaLevel);
        r = Math.round(10 + (1 - depth) * 28);
        g = Math.round(35 + (1 - depth) * 78);
        b = Math.round(85 + (1 - depth) * 95);
        bump = 20;
        spec = 215;
      } else {
        // Land biomes
        const alt = (e - seaLevel) / (1 - seaLevel);
        bump = Math.min(255, Math.round(70 + alt * 185));
        spec = 15;

        if (alt > 0.55) {
          // Mountain peaks
          r = 148 + alt * 75;
          g = 142 + alt * 75;
          b = 136 + alt * 75;
        } else if (moisture < 0.44 && lat < 0.55) {
          // Desert / arid
          r = 194 - alt * 30;
          g = 166 - alt * 35;
          b = 112 - alt * 25;
        } else {
          // Temperate / tropical vegetation
          r = 38 + alt * 55;
          g = 96 + moisture * 45 - alt * 20;
          b = 44 + alt * 22;
        }

        // Subtle coastal city lights on lowlands near equator/mid-latitudes
        if (alt < 0.22 && lat < 0.65) {
          const cityNoise = sphereFbm(u, v, 24.0, 3, 777);
          if (cityNoise > 0.67) {
            night = Math.min(255, Math.round((cityNoise - 0.67) * 900));
          }
        }
      }

      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;

      sImg.data[idx] = spec;
      sImg.data[idx + 1] = spec;
      sImg.data[idx + 2] = spec;
      sImg.data[idx + 3] = 255;

      // Swirling clouds
      const cl = sphereFbm(u + Math.sin(v * 6) * 0.04, v, 6.5, 5, 509);
      const cloudAlpha = Math.max(0, Math.min(255, Math.round((cl - 0.49) * 580)));
      clImg.data[idx] = 248;
      clImg.data[idx + 1] = 252;
      clImg.data[idx + 2] = 255;
      clImg.data[idx + 3] = cloudAlpha;

      // Night city lights
      nImg.data[idx] = night;
      nImg.data[idx + 1] = Math.round(night * 0.78);
      nImg.data[idx + 2] = Math.round(night * 0.35);
      nImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  sCtx.putImageData(sImg, 0, 0);
  clCtx.putImageData(clImg, 0, 0);
  nCtx.putImageData(nImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  const specularMap = new THREE.CanvasTexture(specCanvas);
  specularMap.wrapS = THREE.RepeatWrapping;

  const cloudsMap = new THREE.CanvasTexture(cloudCanvas);
  cloudsMap.colorSpace = THREE.SRGBColorSpace;
  cloudsMap.wrapS = THREE.RepeatWrapping;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.colorSpace = THREE.SRGBColorSpace;
  nightMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap, specularMap, cloudsMap, nightMap };
}

export function createMoonTexture(width = 512, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = sphereFbm(u, v, 6.0, 5, 333);
      const craters = sphereFbm(u, v, 18.0, 3, 911);
      const shade = Math.max(45, Math.min(225, Math.round(95 + n * 95 - (craters > 0.62 ? 32 : 0))));
      const idx = (y * width + x) * 4;
      img.data[idx] = shade;
      img.data[idx + 1] = shade;
      img.data[idx + 2] = Math.round(shade * 0.98);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createPlanetTexture(colors, banded = true, seed = 88) {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const turb = sphereFbm(u, v, banded ? 4.5 : 5.5, 4, seed);
      const t = banded
        ? Math.max(0, Math.min(1, 0.5 + 0.42 * Math.sin(v * Math.PI * 12 + turb * 4.5)))
        : turb;

      const cIdx = t * (colors.length - 1);
      const i0 = Math.floor(cIdx);
      const i1 = Math.min(colors.length - 1, i0 + 1);
      const f = cIdx - i0;

      const r = colors[i0][0] + (colors[i1][0] - colors[i0][0]) * f;
      const g = colors[i0][1] + (colors[i1][1] - colors[i0][1]) * f;
      const b = colors[i0][2] + (colors[i1][2] - colors[i0][2]) * f;

      const idx = (y * width + x) * 4;
      img.data[idx] = Math.round(r);
      img.data[idx + 1] = Math.round(g);
      img.data[idx + 2] = Math.round(b);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

export function createSaturnRingTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, 32);

  for (let x = 0; x < size; x++) {
    const r = x / size; // 0 inner, 1 outer
    let alpha = 0;
    if (r > 0.12 && r < 0.96) {
      // Cassini division gap around 0.62..0.68
      const cassini = r > 0.62 && r < 0.67 ? 0.1 : 1.0;
      const wave = 0.65 + 0.35 * Math.sin(r * 95) * Math.cos(r * 31);
      const edge = Math.sin(Math.min(1, (r - 0.12) / 0.84) * Math.PI);
      alpha = Math.round(Math.min(230, 210 * wave * cassini * Math.pow(edge, 0.35)));
    }
    const bright = 195 + Math.round(35 * Math.sin(r * 45));
    for (let y = 0; y < 32; y++) {
      const idx = (y * size + x) * 4;
      img.data[idx] = bright;
      img.data[idx + 1] = Math.round(bright * 0.92);
      img.data[idx + 2] = Math.round(bright * 0.78);
      img.data[idx + 3] = alpha;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
