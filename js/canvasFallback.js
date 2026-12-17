/**
 * HTML5 Canvas 2D Fallback Engine for browsers without WebGL support.
 * Renders the 22,000 multilingual "I LOVE YOU" particles through the exact same
 * GSAP timeline stages (Idle -> A -> B -> C -> D) using pre-tinted offscreen atlases.
 */
(function (global) {
  'use strict';

  function createTintedAtlas(sourceCanvas, tintCss) {
    const c = document.createElement('canvas');
    c.width = sourceCanvas.width;
    c.height = sourceCanvas.height;
    const cx = c.getContext('2d');
    cx.drawImage(sourceCanvas, 0, 0);
    cx.globalCompositeOperation = 'source-in';
    cx.fillStyle = tintCss;
    cx.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function createCanvasFallbackEngine(options) {
    const canvas = options.canvas;
    const roseData = options.roseData;
    const atlas = options.atlas;
    const onStageChange = options.onStageChange || function () {};
    const onComplete = options.onComplete || function () {};

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D Canvas context unavailable');
    }
    const gsap = global.gsap;

    // Pre-tint 4 fast sprite sheets to avoid fillText calls inside frame loop
    const tintedAtlases = [
      createTintedAtlas(atlas.canvas, '#b91c1c'), // deep crimson
      createTintedAtlas(atlas.canvas, '#f43f5e'), // romantic rose
      createTintedAtlas(atlas.canvas, '#ffe4e6'), // blush / ivory
      createTintedAtlas(atlas.canvas, '#22c55e')  // stem / leaf green
    ];

    const count = roseData.count;
    const colorBuckets = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const r = roseData.colors[i * 3];
      const g = roseData.colors[i * 3 + 1];
      const b = roseData.colors[i * 3 + 2];
      if (g > r * 1.15) {
        colorBuckets[i] = 3; // green
      } else if (g > 0.55 && b > 0.6) {
        colorBuckets[i] = 2; // blush white
      } else if (r > 0.78 && g > 0.14) {
        colorBuckets[i] = 1; // rose pink
      } else {
        colorBuckets[i] = 0; // crimson
      }
    }

    const animState = {
      timeline: 0,
      bloom: 0,
      appear: 0,
      trailAlpha: 1.0,
      idleOpacity: 1.0
    };

    let width = 1;
    let height = 1;
    let dpr = 1;
    let state = 'idle';
    let rotY = 0.22;
    let rotX = 0.15;
    let autoRotate = 0;
    let zoomOffset = 0;
    let panX = 0;
    let panY = 0;
    let dragMode = 'rotate';
    let masterTl = null;
    let isDragging = false;
    let dragButton = 0;
    let lastX = 0;
    let lastY = 0;

    function resize() {
      const parent = canvas.parentElement || document.body;
      width = parent.clientWidth || window.innerWidth;
      height = parent.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    function onPointerDown(e) {
      if (state === 'idle') return;
      isDragging = true;
      dragButton = e.button;
      lastX = e.clientX;
      lastY = e.clientY;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    }
    function onPointerMove(e) {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      if (dragMode === 'move' || e.shiftKey || dragButton === 2 || (e.buttons & 2)) {
        panX = Math.max(-width * 0.45, Math.min(width * 0.45, panX + dx));
        panY = Math.max(-height * 0.45, Math.min(height * 0.45, panY + dy));
      } else {
        rotY += dx * 0.008;
        rotX = Math.max(-0.7, Math.min(0.8, rotX + dy * 0.005));
      }
    }
    function onPointerUp() {
      isDragging = false;
    }
    function onContextMenu(e) {
      if (state !== 'idle') e.preventDefault();
    }
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    function resetToIdle() {
      if (masterTl) {
        masterTl.kill();
        masterTl = null;
      }
      state = 'idle';
      autoRotate = 0;
      zoomOffset = 0;
      panX = 0;
      panY = 0;
      animState.timeline = 0;
      animState.bloom = 0;
      animState.appear = 0;
      animState.trailAlpha = 1.0;
      animState.idleOpacity = 1.0;
    }

    function play() {
      if (state === 'playing') return;
      if (masterTl) masterTl.kill();
      state = 'playing';
      rotY = 0.2;
      rotX = 0.14;
      animState.timeline = 0;
      animState.bloom = 0;
      animState.appear = 0;
      animState.trailAlpha = 0.22;

      masterTl = gsap.timeline({
        onComplete: function () {
          state = 'complete';
          autoRotate = 0.11;
          animState.trailAlpha = 1.0;
          onStageChange('D');
          onComplete();
        }
      });

      masterTl.call(function () { onStageChange('A'); }, null, 0);
      masterTl.to(animState, { idleOpacity: 0, duration: 2.2, ease: 'power2.inOut' }, 0);
      masterTl.to(animState, { appear: 1, duration: 4.8, ease: 'power1.inOut' }, 0.3);
      masterTl.to(animState, { timeline: 6.0, duration: 6.0, ease: 'none' }, 0);

      masterTl.call(function () { onStageChange('B'); }, null, 6.0);
      masterTl.call(function () { onStageChange('B_mid'); }, null, 10.2);
      masterTl.call(function () { onStageChange('B_outer'); }, null, 14.4);
      masterTl.to(animState, { timeline: 19.0, duration: 13.0, ease: 'none' }, 6.0);
      masterTl.to(animState, { trailAlpha: 0.88, duration: 4.5 }, 14.2);
      masterTl.call(function () { onStageChange('B_breath'); }, null, 18.8);

      masterTl.call(function () {
        onStageChange('C');
        autoRotate = 0.11;
      }, null, 19.5);
      masterTl.to(animState, { trailAlpha: 1.0, bloom: 1.0, duration: 8.5, ease: 'sine.inOut' }, 19.5);
    }

    let rafId = 0;
    const startTs = performance.now();

    function render(now) {
      rafId = requestAnimationFrame(render);
      const elapsed = (now - startTs) * 0.001;

      if (!isDragging && autoRotate > 0) {
        rotY += autoRotate * 0.016;
      }

      // Clear or fade for trails
      ctx.fillStyle = `rgba(6, 1, 3, ${animState.trailAlpha})`;
      ctx.fillRect(0, 0, width, height);

      const zoomFocus = Math.max(0, Math.min(1, -zoomOffset / 5.0));
      const cx = width * 0.5 + panX;
      const cy = height * 0.52 + panY + zoomFocus * height * 0.14;
      const fovScale = Math.min(width, height) * 0.115 * (1 + zoomOffset * -0.1);

      if (animState.idleOpacity > 0.02) {
        ctx.save();
        ctx.globalAlpha = animState.idleOpacity;
        for (let i = 0; i < 160; i++) {
          const t = i / 160;
          const a = i * 2.399963 + elapsed * 0.3;
          const r = (Math.sin(t * Math.PI * 0.9) * 0.6 + 0.05) * fovScale;
          const px = cx + Math.cos(a) * r;
          const py = cy - (t * 1.4 - 0.3) * fovScale + Math.sin(elapsed * 1.5 + i) * 4;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 113, 133, 0.7)' : 'rgba(225, 29, 72, 0.75)';
          ctx.beginPath();
          ctx.arc(px, py, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (state === 'idle') return;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const camZ = 10.2 + zoomOffset;

      const startPos = roseData.startPositions;
      const closedPos = roseData.closedPositions;
      const bloomPos = roseData.bloomPositions;
      const phases = roseData.phases;
      const sizes = roseData.sizes;
      const langIdx = roseData.langIndices;
      const cellSize = atlas.cellSize;
      const cols = atlas.gridCols;

      const tLine = animState.timeline;
      const bloom = animState.bloom;
      const appear = animState.appear;

      ctx.save();
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const i4 = i * 4;

        const aStart = phases[i4];
        const aEnd = phases[i4 + 1];
        const swirl = phases[i4 + 2];
        const layer = phases[i4 + 3];

        const rawT = Math.max(0, Math.min(1, (tLine - aStart) / Math.max(aEnd - aStart, 0.001)));
        const easeT = rawT * rawT * (3 - 2 * rawT);

        const layerDelay = (2 - Math.min(layer, 2)) * 0.14;
        const pb = Math.max(0, Math.min(1, bloom * 1.28 - layerDelay));
        const sb = pb * pb * (3 - 2 * pb);

        const tx = closedPos[i3] + (bloomPos[i3] - closedPos[i3]) * sb;
        const ty = closedPos[i3 + 1] + (bloomPos[i3 + 1] - closedPos[i3 + 1]) * sb;
        const tz = closedPos[i3 + 2] + (bloomPos[i3 + 2] - closedPos[i3 + 2]) * sb;

        const sx = startPos[i3];
        const sy = startPos[i3 + 1] + Math.sin(elapsed + swirl) * 0.28;
        const sz = startPos[i3 + 2];

        const arc = Math.sin(easeT * Math.PI);
        const wx = sx + (tx - sx) * easeT + Math.cos(swirl * 4 + easeT * 5) * arc * 0.9;
        const wy = sy + (ty - sy) * easeT - 0.45;
        const wz = sz + (tz - sz) * easeT + Math.sin(swirl * 4 + easeT * 5) * arc * 0.9;

        // 3D rotation
        const rx = wx * cosY - wz * sinY;
        const rz1 = wx * sinY + wz * cosY;
        const ry = wy * cosX - rz1 * sinX;
        const rz = wy * sinX + rz1 * cosX;

        const depth = camZ - rz;
        if (depth < 1.2) continue;

        const proj = fovScale * (10.0 / depth);
        const px = cx + rx * proj;
        const py = cy - ry * proj;
        if (px < -40 || px > width + 40 || py < -40 || py > height + 40) continue;

        const li = langIdx[i];
        const col = li % cols;
        const row = Math.floor(li / cols);
        const drawSize = sizes[i] * (easeT < 0.5 ? 24 : 18) * (10.0 / depth);

        ctx.globalAlpha = Math.min(1, appear * 1.1) * (0.65 + 0.3 * easeT);
        ctx.drawImage(
          tintedAtlases[colorBuckets[i]],
          col * cellSize,
          row * cellSize,
          cellSize,
          cellSize,
          px - drawSize * 0.5,
          py - drawSize * 0.5,
          drawSize,
          drawSize
        );
      }
      ctx.restore();
    }

    rafId = requestAnimationFrame(render);

    return {
      mode: 'canvas2d',
      play: play,
      replay: function () {
        resetToIdle();
        play();
      },
      reset: resetToIdle,
      zoomIn: function () { zoomOffset = Math.max(-5.0, zoomOffset - 1.1); },
      zoomOut: function () { zoomOffset = Math.min(3.5, zoomOffset + 1.1); },
      resetView: function () { zoomOffset = 0; panX = 0; panY = 0; rotX = 0.28; },
      setDragMode: function (mode) { dragMode = mode === 'move' ? 'move' : 'rotate'; },
      getState: function () { return state; },
      destroy: function () {
        cancelAnimationFrame(rafId);
        if (masterTl) masterTl.kill();
        window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('contextmenu', onContextMenu);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
      }
    };
  }

  global.BloomCanvasFallback = {
    createCanvasFallbackEngine: createCanvasFallbackEngine
  };
})(window);
