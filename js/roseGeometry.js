/**
 * Parametric 3D Rose Particle Generator (exact 22,000 text particles).
 * Computes:
 *  - startPos: multi-directional swirling launch positions (Stage A)
 *  - closedPos: tightly cupped newly-formed rose positions (end of Stage B)
 *  - bloomPos: gracefully unfurled 3D blooming rose positions (Stage C -> D)
 *  - color, size, phase (arrival timing), layer, langIndex (all 120 languages cycled)
 */
(function (global) {
  'use strict';

  const PARTICLE_COUNT = 22000;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // ~137.507764 deg

  function createRng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    return [
      ((num >> 16) & 255) / 255,
      ((num >> 8) & 255) / 255,
      (num & 255) / 255
    ];
  }

  function lerpColor(c1, c2, t) {
    const k = Math.max(0, Math.min(1, t));
    return [
      c1[0] + (c2[0] - c1[0]) * k,
      c1[1] + (c2[1] - c1[1]) * k,
      c1[2] + (c2[2] - c1[2]) * k
    ];
  }

  const PALETTE = {
    deepCrimson: hexToRgb('#4a0210'),
    velvetRed: hexToRgb('#7f071d'),
    crimson: hexToRgb('#be123c'),
    roseRed: hexToRgb('#e11d48'),
    coralRose: hexToRgb('#f43f5e'),
    blushPink: hexToRgb('#fb7185'),
    softPink: hexToRgb('#fda4af'),
    pearlWhite: hexToRgb('#fff1f2'),
    deepGreen: hexToRgb('#0f4423'),
    forestGreen: hexToRgb('#166534'),
    emerald: hexToRgb('#22c55e'),
    leafHighlight: hexToRgb('#86efac'),
    thornRed: hexToRgb('#881337')
  };

  /**
   * Compute 3D point on a curved rose petal in both closed-bud and bloomed states.
   */
  function evalPetalPoint(opts, u, v) {
    const {
      centerAngle,
      baseRadius,
      height,
      fanAngle,
      tiltClosed,
      tiltBloom,
      curlClosed,
      curlBloom,
      baseY
    } = opts;

    // Width envelope: narrow base, lush rounded upper silhouette
    const widthEnv = Math.sin(Math.pow(v, 0.68) * Math.PI * 0.84);
    const theta = centerAngle + u * (fanAngle * 0.5) * widthEnv;
    const uSq = u * u;
    const belly = Math.sin(v * Math.PI) * 0.30 * (1.0 - 0.35 * uSq);
    const edgeWave = Math.sin(u * Math.PI * 2.0) * 0.025 * Math.pow(v, 1.5);
    const lipFactor = Math.pow(Math.max(0, v - 0.56) / 0.44, 2.1);

    function pointForState(tilt, curl) {
      const lipCurl = lipFactor * curl * (0.62 + 0.38 * (1.0 - uSq));
      const r = baseRadius + v * height * Math.sin(tilt) + belly + lipCurl;
      const y = baseY + v * height * Math.cos(tilt) - lipCurl * 0.46 - Math.abs(u) * 0.07 * v + edgeWave;
      return [r * Math.cos(theta), y, r * Math.sin(theta)];
    }

    return {
      closed: pointForState(tiltClosed, curlClosed),
      bloom: pointForState(tiltBloom, curlBloom)
    };
  }

  /**
   * Stem centerline curve from receptacle (y = 1.48) down to (y = -3.65).
   */
  function evalStemAxis(t) {
    // t = 0 at receptacle top, t = 1 at bottom tip
    const y = 1.48 - t * 5.13;
    const x = Math.sin(t * Math.PI * 1.15) * 0.24 - t * 0.14;
    const z = Math.cos(t * Math.PI * 0.85) * 0.12 - 0.10;
    return [x, y, z];
  }

  function buildRoseParticleData(languageCount) {
    const rng = createRng(22000120);

    const startPositions = new Float32Array(PARTICLE_COUNT * 3);
    const closedPositions = new Float32Array(PARTICLE_COUNT * 3);
    const bloomPositions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT * 4); // [arriveStart, arriveEnd, swirlAmp, layerId]
    const langIndices = new Float32Array(PARTICLE_COUNT);

    let idx = 0;

    function pushParticle(closed, bloom, color, size, arriveStart, arriveEnd, layerId) {
      if (idx >= PARTICLE_COUNT) return;

      const i3 = idx * 3;
      const i4 = idx * 4;

      // Multi-directional swirling launch positions for Stage A (0-3s)
      const streamType = idx % 4;
      let sx, sy, sz;
      const ang = rng() * Math.PI * 2;
      const elev = (rng() - 0.5) * Math.PI;
      if (streamType === 0) {
        // Swirling outer cosmos ring
        const rad = 6.8 + rng() * 6.5;
        sx = Math.cos(ang) * Math.cos(elev) * rad;
        sy = Math.sin(elev) * rad * 0.85 + 0.4;
        sz = Math.sin(ang) * Math.cos(elev) * rad;
      } else if (streamType === 1) {
        // Left & right sweeping ribbons
        const side = idx % 2 === 0 ? -1 : 1;
        sx = side * (5.5 + rng() * 7.0);
        sy = (rng() - 0.45) * 9.5;
        sz = (rng() - 0.5) * 8.5;
      } else if (streamType === 2) {
        // Rising embers from below
        const rad = 2.0 + rng() * 7.5;
        sx = Math.cos(ang) * rad;
        sy = -5.5 - rng() * 4.5;
        sz = Math.sin(ang) * rad;
      } else {
        // Cascading veil from above
        const rad = 2.0 + rng() * 7.5;
        sx = Math.cos(ang) * rad;
        sy = 5.5 + rng() * 4.5;
        sz = Math.sin(ang) * rad;
      }

      startPositions[i3] = sx;
      startPositions[i3 + 1] = sy;
      startPositions[i3 + 2] = sz;

      closedPositions[i3] = closed[0];
      closedPositions[i3 + 1] = closed[1];
      closedPositions[i3 + 2] = closed[2];

      bloomPositions[i3] = bloom[0];
      bloomPositions[i3 + 1] = bloom[1];
      bloomPositions[i3 + 2] = bloom[2];

      colors[i3] = color[0];
      colors[i3 + 1] = color[1];
      colors[i3 + 2] = color[2];

      sizes[idx] = size;

      phases[i4] = arriveStart;
      phases[i4 + 1] = Math.min(arriveEnd, 18.85);
      phases[i4 + 2] = (rng() - 0.5) * 2.2; // helical swirl seed
      phases[i4 + 3] = layerId;

      idx++;
    }

    // ---------------------------------------------------------
    // 1. INNER CORE PETALS (11 petals x 480 = 5,280 particles)
    // ---------------------------------------------------------
    const innerPetals = 11;
    const innerPerPetal = 480;
    for (let p = 0; p < innerPetals; p++) {
      const f = p / (innerPetals - 1);
      const petalOpts = {
        centerAngle: p * GOLDEN_ANGLE,
        baseRadius: 0.04 + f * 0.22,
        height: 1.42 + f * 0.30,
        fanAngle: 0.92 + f * 0.34,
        tiltClosed: 0.04 + f * 0.14,
        tiltBloom: 0.10 + f * 0.20,
        curlClosed: 0.06 + f * 0.06,
        curlBloom: 0.14 + f * 0.14,
        baseY: 1.54 + (1 - f) * 0.08
      };

      for (let k = 0; k < innerPerPetal; k++) {
        // Concentrate particles on upper rim & side margins so individual petals read crisply
        const sampleRoll = rng();
        let u, v;
        if (sampleRoll < 0.36) {
          // Upper curled rim
          u = (rng() * 2 - 1) * 0.98;
          v = 0.85 + Math.pow(rng(), 0.42) * 0.15;
        } else if (sampleRoll < 0.48) {
          // Side margins
          u = (rng() < 0.5 ? -1 : 1) * (0.83 + rng() * 0.17);
          v = 0.15 + rng() * 0.85;
        } else {
          // Interior velvet surface
          u = (rng() * 2 - 1);
          v = Math.pow(rng(), 0.72);
        }

        const pts = evalPetalPoint(petalOpts, u, v);
        let col = lerpColor(PALETTE.deepCrimson, PALETTE.velvetRed, Math.pow(v, 1.15));
        if (v > 0.87) {
          col = lerpColor(col, PALETTE.roseRed, ((v - 0.87) / 0.13) * 0.75);
        }
        const isEdge = v > 0.88 || Math.abs(u) > 0.88;
        const size = isEdge ? 1.12 + rng() * 0.42 : 0.76 + rng() * 0.40;
        const aStart = 6.0 + f * 1.6 + rng() * 0.45;
        const aEnd = aStart + 2.8 + rng() * 0.75;
        pushParticle(pts.closed, pts.bloom, col, size, aStart, aEnd, 0);
      }
    }

    // ---------------------------------------------------------
    // 2. MIDDLE PETALS (14 petals x 490 = 6,860 particles)
    // ---------------------------------------------------------
    const midPetals = 14;
    const midPerPetal = 490;
    for (let p = 0; p < midPetals; p++) {
      const f = p / (midPetals - 1);
      const petalOpts = {
        centerAngle: (p + innerPetals) * GOLDEN_ANGLE,
        baseRadius: 0.22 + f * 0.26,
        height: 1.66 + f * 0.28,
        fanAngle: 1.14 + f * 0.26,
        tiltClosed: 0.16 + f * 0.18,
        tiltBloom: 0.28 + f * 0.24,
        curlClosed: 0.10 + f * 0.08,
        curlBloom: 0.26 + f * 0.18,
        baseY: 1.48 - f * 0.04
      };

      for (let k = 0; k < midPerPetal; k++) {
        const sampleRoll = rng();
        let u, v;
        if (sampleRoll < 0.38) {
          u = (rng() * 2 - 1) * 0.99;
          v = 0.86 + Math.pow(rng(), 0.40) * 0.14;
        } else if (sampleRoll < 0.50) {
          u = (rng() < 0.5 ? -1 : 1) * (0.84 + rng() * 0.16);
          v = 0.12 + rng() * 0.88;
        } else {
          u = rng() * 2 - 1;
          v = Math.pow(rng(), 0.70);
        }

        const pts = evalPetalPoint(petalOpts, u, v);
        let col = lerpColor(PALETTE.deepCrimson, PALETTE.crimson, Math.pow(v, 1.1));
        if (v > 0.87) {
          const rimMix = (v - 0.87) / 0.13;
          const target = rng() < 0.18 ? PALETTE.pearlWhite : PALETTE.blushPink;
          col = lerpColor(col, target, rimMix * 0.78);
        }
        const isEdge = v > 0.88 || Math.abs(u) > 0.88;
        const size = isEdge ? 1.16 + rng() * 0.45 : 0.78 + rng() * 0.42;
        const aStart = 8.6 + f * 2.2 + rng() * 0.55;
        const aEnd = aStart + 3.0 + rng() * 0.85;
        pushParticle(pts.closed, pts.bloom, col, size, aStart, aEnd, 1);
      }
    }

    // ---------------------------------------------------------
    // 3. OUTER PETALS (14 petals x 460 = 6,440 particles)
    // ---------------------------------------------------------
    const outerPetals = 14;
    const outerPerPetal = 460;
    for (let p = 0; p < outerPetals; p++) {
      const f = p / (outerPetals - 1);
      const petalOpts = {
        centerAngle: (p + innerPetals + midPetals) * GOLDEN_ANGLE,
        baseRadius: 0.40 + f * 0.24,
        height: 1.76 + f * 0.22,
        fanAngle: 1.26 + f * 0.30,
        tiltClosed: 0.28 + f * 0.16,
        tiltBloom: 0.50 + f * 0.26,
        curlClosed: 0.16 + f * 0.10,
        curlBloom: 0.42 + f * 0.24,
        baseY: 1.44 - f * 0.06
      };

      for (let k = 0; k < outerPerPetal; k++) {
        const sampleRoll = rng();
        let u, v;
        if (sampleRoll < 0.40) {
          u = (rng() * 2 - 1) * 0.99;
          v = 0.86 + Math.pow(rng(), 0.38) * 0.14;
        } else if (sampleRoll < 0.52) {
          u = (rng() < 0.5 ? -1 : 1) * (0.85 + rng() * 0.15);
          v = 0.10 + rng() * 0.90;
        } else {
          u = rng() * 2 - 1;
          v = Math.pow(rng(), 0.72);
        }

        const pts = evalPetalPoint(petalOpts, u, v);
        let col = lerpColor(PALETTE.velvetRed, PALETTE.roseRed, Math.pow(v, 1.05));
        if (v > 0.86) {
          const rimMix = (v - 0.86) / 0.14;
          const target = rng() < 0.28 ? PALETTE.pearlWhite : PALETTE.softPink;
          col = lerpColor(col, target, rimMix * 0.84);
        }
        const isEdge = v > 0.87 || Math.abs(u) > 0.88;
        const size = isEdge ? 1.22 + rng() * 0.48 : 0.80 + rng() * 0.45;
        const aStart = 11.6 + f * 2.4 + rng() * 0.55;
        const aEnd = aStart + 3.1 + rng() * 0.85;
        pushParticle(pts.closed, pts.bloom, col, size, aStart, aEnd, 2);
      }
    }

    // ---------------------------------------------------------
    // 4. CALYX / SEPALS (5 sepals x 140 = 700 particles)
    // ---------------------------------------------------------
    const sepalCount = 5;
    const perSepal = 140;
    for (let s = 0; s < sepalCount; s++) {
      const baseAngle = (s / sepalCount) * Math.PI * 2 + 0.3;
      for (let k = 0; k < perSepal; k++) {
        const v = Math.pow(rng(), 0.78);
        const u = (rng() * 2 - 1) * (1.0 - v * 0.88);
        const theta = baseAngle + u * 0.28;

        const rC = 0.25 + v * 0.82;
        const yC = 1.42 + v * 0.52 - v * v * 0.22;
        const rB = 0.28 + v * 1.15;
        const yB = 1.42 - v * 0.12 - v * v * 0.28;

        const closed = [rC * Math.cos(theta), yC, rC * Math.sin(theta)];
        const bloom = [rB * Math.cos(theta), yB, rB * Math.sin(theta)];

        let col = lerpColor(PALETTE.deepGreen, PALETTE.emerald, v * 0.75);
        if (v > 0.82) col = lerpColor(col, PALETTE.thornRed, 0.45);

        const aStart = 13.6 + rng() * 1.3;
        const aEnd = aStart + 2.8 + rng() * 0.75;
        pushParticle(closed, bloom, col, 0.85 + rng() * 0.38, aStart, aEnd, 3);
      }
    }

    // ---------------------------------------------------------
    // 5. STEM + THORNS (1,200 stem + 144 thorns = 1,344 particles)
    // ---------------------------------------------------------
    const stemParticles = 1200;
    for (let k = 0; k < stemParticles; k++) {
      const t = rng();
      const axis = evalStemAxis(t);
      const radius = (0.115 - t * 0.032) * (0.55 + 0.45 * Math.sqrt(rng()));
      const ang = rng() * Math.PI * 2;
      const pos = [
        axis[0] + Math.cos(ang) * radius,
        axis[1],
        axis[2] + Math.sin(ang) * radius
      ];
      const col = lerpColor(PALETTE.deepGreen, PALETTE.emerald, 0.35 + 0.45 * Math.sin(ang + 1.0));
      const aStart = 13.8 + t * 1.6 + rng() * 0.45;
      const aEnd = aStart + 2.7 + rng() * 0.75;
      pushParticle(pos, pos, col, 0.82 + rng() * 0.35, aStart, aEnd, 4);
    }

    const thornPositions = [0.16, 0.30, 0.45, 0.60, 0.74, 0.88];
    const thornPer = 24;
    for (let ti = 0; ti < thornPositions.length; ti++) {
      const t = thornPositions[ti];
      const axis = evalStemAxis(t);
      const ang = ti * 2.1 + 0.4;
      const dirX = Math.cos(ang);
      const dirZ = Math.sin(ang);
      for (let k = 0; k < thornPer; k++) {
        const d = rng(); // 0 at stem, 1 at thorn tip
        const spread = (1 - d) * 0.06;
        const perp = (rng() - 0.5) * spread;
        const pos = [
          axis[0] + dirX * (0.10 + d * 0.22) - dirZ * perp,
          axis[1] - d * 0.07 + (rng() - 0.5) * spread,
          axis[2] + dirZ * (0.10 + d * 0.22) + dirX * perp
        ];
        const col = lerpColor(PALETTE.forestGreen, PALETTE.thornRed, 0.4 + d * 0.6);
        const aStart = 14.6 + rng() * 0.9;
        const aEnd = aStart + 2.5 + rng() * 0.7;
        pushParticle(pos, pos, col, 0.75 + rng() * 0.25, aStart, aEnd, 4);
      }
    }

    // ---------------------------------------------------------
    // 6. ROSE LEAVES (Remaining particles: 1,376 particles across 3 sprays)
    // ---------------------------------------------------------
    const leafConfigs = [
      { stemT: 0.25, yaw: 0.25, pitch: 0.35, length: 1.55, width: 0.64, count: 480 },
      { stemT: 0.48, yaw: Math.PI + 0.35, pitch: 0.28, length: 1.70, width: 0.70, count: 480 },
      { stemT: 0.70, yaw: -0.45, pitch: 0.22, length: 1.45, width: 0.58, count: PARTICLE_COUNT - idx - 960 }
    ];

    for (let li = 0; li < leafConfigs.length; li++) {
      const lc = leafConfigs[li];
      const base = evalStemAxis(lc.stemT);
      const cosY = Math.cos(lc.yaw);
      const sinY = Math.sin(lc.yaw);

      for (let k = 0; k < lc.count; k++) {
        // Concentrate particles on leaf margin & central midrib so leaves look crisp
        const roll = rng();
        const v = Math.pow(rng(), 0.78); // 0 at petiole -> 1 at pointed tip
        // Classic ovate-lanceolate rose leaf silhouette
        const widthProfile = Math.sin(Math.pow(v, 0.65) * Math.PI) * (1 - 0.15 * v);
        let u;
        if (roll < 0.36) {
          u = (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14);
        } else if (roll < 0.50) {
          u = (rng() - 0.5) * 0.12; // midrib vein
        } else {
          u = rng() * 2 - 1;
        }

        const localAlong = v * lc.length;
        const localSide = u * lc.width * widthProfile;
        const archY = Math.sin(v * Math.PI * 0.85) * 0.24 - v * v * 0.28 + Math.abs(u) * 0.06;

        const wx = base[0] + cosY * localAlong - sinY * localSide;
        const wy = base[1] + localAlong * lc.pitch * 0.35 + archY;
        const wz = base[2] + sinY * localAlong + cosY * localSide;

        const isEdgeOrVein = roll < 0.50;
        const col = isEdgeOrVein
          ? lerpColor(PALETTE.emerald, PALETTE.leafHighlight, 0.35 + v * 0.45)
          : lerpColor(PALETTE.deepGreen, PALETTE.emerald, 0.3 + v * 0.45);

        const aStart = 14.4 + li * 0.55 + rng() * 1.0;
        const aEnd = aStart + 2.6 + rng() * 0.75;
        pushParticle([wx, wy, wz], [wx, wy, wz], col, isEdgeOrVein ? 1.05 + rng() * 0.35 : 0.78 + rng() * 0.35, aStart, aEnd, 4);
      }
    }

    // Assign all 120 languages evenly across all 22,000 particles (shuffled within cycles
    // so every petal layer and the stem contains a rich mix of all 120 languages!)
    const order = new Uint16Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      order[i] = i % languageCount;
    }
    // Fisher-Yates shuffle with deterministic PRNG
    for (let i = PARTICLE_COUNT - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      langIndices[i] = order[i];
    }

    return {
      count: PARTICLE_COUNT,
      startPositions: startPositions,
      closedPositions: closedPositions,
      bloomPositions: bloomPositions,
      colors: colors,
      sizes: sizes,
      phases: phases,
      langIndices: langIndices
    };
  }

  global.BloomRoseGeometry = {
    PARTICLE_COUNT: PARTICLE_COUNT,
    buildRoseParticleData: buildRoseParticleData
  };
})(window);
