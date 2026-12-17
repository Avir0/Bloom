/**
 * Three.js WebGL + GSAP 22,000-Particle Rose Engine.
 * Stages:
 *  - Idle: Subtle glowing sleeping rosebud + gentle floating embers (no rose animation yet).
 *  - Stage A (0-3s): 22,000 multilingual "I LOVE YOU" particles emerge with glowing trails.
 *  - Stage B (3-10s): Particles assemble petal-by-petal (inner -> middle -> outer -> stem & leaves).
 *  - Stage C (10-15s): Petals slowly unfurl in a 3D blooming motion with rotation & sparkles.
 *  - Stage D (15s+): Final reveal + interactive orbit/zoom + floating hearts.
 */
(function (global) {
  'use strict';

  function createWebGLRoseEngine(options) {
    const canvas = options.canvas;
    const roseData = options.roseData;
    const atlas = options.atlas;
    const onStageChange = options.onStageChange || function () {};
    const onComplete = options.onComplete || function () {};

    if (!global.THREE || !global.gsap) {
      throw new Error('Three.js or GSAP not loaded');
    }

    const THREE = global.THREE;
    const gsap = global.gsap;

    // Test WebGL context availability on a disposable canvas so the main canvas remains clean if fallback is needed
    const probeCanvas = document.createElement('canvas');
    const testCtx = probeCanvas.getContext('webgl2') ||
                    probeCanvas.getContext('webgl') ||
                    probeCanvas.getContext('experimental-webgl');
    if (!testCtx) {
      throw new Error('WebGL unavailable');
    }

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    renderer.autoClear = false;
    renderer.setClearColor(0x060103, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

    // Fullscreen trail-fade scene (renders translucent black quad for glowing comet trails in Stage A/B)
    const fadeScene = new THREE.Scene();
    const fadeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const fadeMaterial = new THREE.MeshBasicMaterial({
      color: 0x060103,
      transparent: true,
      opacity: 1.0,
      depthTest: false,
      depthWrite: false
    });
    const fadeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fadeMaterial);
    fadeScene.add(fadeQuad);

    // Build Texture from 120-language atlas canvas
    const atlasTexture = new THREE.CanvasTexture(atlas.canvas);
    atlasTexture.minFilter = THREE.LinearMipmapLinearFilter;
    atlasTexture.magFilter = THREE.LinearFilter;
    atlasTexture.flipY = false; // Keep canvas top-to-bottom row coordinates intuitive
    atlasTexture.needsUpdate = true;

    // ---------------------------------------------------------
    // 1. IDLE AMBIENT BUD & FLOATING EMBERS (Visible before click)
    // ---------------------------------------------------------
    const idleCount = 260;
    const idlePos = new Float32Array(idleCount * 3);
    const idleCol = new Float32Array(idleCount * 3);
    const idleSize = new Float32Array(idleCount);
    const idleSeed = new Float32Array(idleCount);

    for (let i = 0; i < idleCount; i++) {
      const i3 = i * 3;
      if (i < 170) {
        // Subtle glowing rosebud silhouette at center
        const t = i / 170;
        const ang = i * 2.399963;
        const h = Math.pow(t, 0.85) * 1.45;
        const r = Math.sin(t * Math.PI * 0.92) * 0.58 + 0.05;
        idlePos[i3] = Math.cos(ang) * r;
        idlePos[i3 + 1] = 0.3 + h;
        idlePos[i3 + 2] = Math.sin(ang) * r;
        idleCol[i3] = 0.92;
        idleCol[i3 + 1] = 0.14 + t * 0.25;
        idleCol[i3 + 2] = 0.32 + t * 0.25;
        idleSize[i] = 10 + (i % 7) * 2.4;
      } else {
        // Gentle ambient particles drifting around
        const ang = (i - 170) * 0.41;
        const rad = 1.6 + ((i * 37) % 100) / 22;
        idlePos[i3] = Math.cos(ang) * rad;
        idlePos[i3 + 1] = (((i * 73) % 100) / 100 - 0.5) * 6.5;
        idlePos[i3 + 2] = Math.sin(ang) * rad * 0.6;
        idleCol[i3] = 0.95;
        idleCol[i3 + 1] = 0.35;
        idleCol[i3 + 2] = 0.48;
        idleSize[i] = 6 + (i % 5) * 2.0;
      }
      idleSeed[i] = i * 0.37;
    }

    const idleGeo = new THREE.BufferGeometry();
    idleGeo.setAttribute('position', new THREE.BufferAttribute(idlePos, 3));
    idleGeo.setAttribute('aColor', new THREE.BufferAttribute(idleCol, 3));
    idleGeo.setAttribute('aSize', new THREE.BufferAttribute(idleSize, 1));
    idleGeo.setAttribute('aSeed', new THREE.BufferAttribute(idleSeed, 1));

    const idleUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uPixelRatio: { value: 1.0 }
    };

    const idleMat = new THREE.ShaderMaterial({
      uniforms: idleUniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vPulse;
        void main() {
          vColor = aColor;
          vec3 p = position;
          float breathe = 1.0 + sin(uTime * 1.4 + aSeed * 0.2) * 0.045;
          p.xz *= breathe;
          p.y += sin(uTime * 0.9 + aSeed) * 0.08;
          vPulse = 0.55 + 0.45 * sin(uTime * 2.1 + aSeed);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (10.0 / max(-mvPos.z, 1.0)), 2.0, 48.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vPulse;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float dist = length(d);
          if (dist > 0.5) discard;
          float core = smoothstep(0.5, 0.0, dist);
          float alpha = pow(core, 2.2) * vPulse * uOpacity;
          gl_FragColor = vec4(vColor * (0.9 + core * 0.5), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const idlePoints = new THREE.Points(idleGeo, idleMat);
    scene.add(idlePoints);

    // ---------------------------------------------------------
    // 2. MAIN 22,000 MULTILINGUAL TEXT PARTICLE ROSE
    // ---------------------------------------------------------
    const roseGroup = new THREE.Group();
    scene.add(roseGroup);

    const roseGeo = new THREE.BufferGeometry();
    // Use closedPositions as base 'position' attribute so bounding sphere stays valid
    roseGeo.setAttribute('position', new THREE.BufferAttribute(roseData.closedPositions, 3));
    roseGeo.setAttribute('aStartPos', new THREE.BufferAttribute(roseData.startPositions, 3));
    roseGeo.setAttribute('aClosedPos', new THREE.BufferAttribute(roseData.closedPositions, 3));
    roseGeo.setAttribute('aBloomPos', new THREE.BufferAttribute(roseData.bloomPositions, 3));
    roseGeo.setAttribute('aColor', new THREE.BufferAttribute(roseData.colors, 3));
    roseGeo.setAttribute('aSize', new THREE.BufferAttribute(roseData.sizes, 1));
    roseGeo.setAttribute('aPhase', new THREE.BufferAttribute(roseData.phases, 4));
    roseGeo.setAttribute('aLangIndex', new THREE.BufferAttribute(roseData.langIndices, 1));

    const roseUniforms = {
      uAtlas: { value: atlasTexture },
      uGridCols: { value: atlas.gridCols },
      uGridRows: { value: atlas.gridRows },
      uTimeline: { value: 0.0 },    // 0 -> 10 seconds
      uBloom: { value: 0.0 },       // 0 -> 1 during 10-15s
      uClock: { value: 0.0 },       // continuous clock for gentle shimmer & float
      uAppear: { value: 0.0 },      // 0 -> 1 during Stage A
      uBaseScale: { value: 18.0 },  // responsive point scale
      uPixelRatio: { value: 1.0 },
      uGlowStrength: { value: 1.0 }
    };

    const roseMat = new THREE.ShaderMaterial({
      uniforms: roseUniforms,
      vertexShader: `
        attribute vec3 aStartPos;
        attribute vec3 aClosedPos;
        attribute vec3 aBloomPos;
        attribute vec3 aColor;
        attribute float aSize;
        attribute vec4 aPhase;      // x: arriveStart, y: arriveEnd, z: swirlAmp, w: layerId
        attribute float aLangIndex;

        uniform float uTimeline;
        uniform float uBloom;
        uniform float uClock;
        uniform float uAppear;
        uniform float uBaseScale;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vLangIndex;
        varying float vHighlight;

        void main() {
          float arriveStart = aPhase.x;
          float arriveEnd = aPhase.y;
          float swirlAmp = aPhase.z;
          float layerId = aPhase.w;

          // Stage A: slow, dreamlike multi-directional drift
          float angleDrift = uClock * 0.22 + swirlAmp * 1.8;
          vec3 stageAPos = aStartPos;
          float ca = cos(angleDrift * 0.32);
          float sa = sin(angleDrift * 0.32);
          stageAPos.xz = mat2(ca, -sa, sa, ca) * stageAPos.xz;
          stageAPos.y += sin(uClock * 0.65 + swirlAmp * 3.14) * 0.45;

          // Stage B: slow, deliberate petal-by-petal convergence along sweeping helical arc
          float rawT = clamp((uTimeline - arriveStart) / max(arriveEnd - arriveStart, 0.001), 0.0, 1.0);
          float s1 = rawT * rawT * (3.0 - 2.0 * rawT);
          float easeT = s1 * s1 * (3.0 - 2.0 * s1);

          // Stage C: cascading slow-motion bloom from outer petals inward
          float layerDelay = (2.0 - clamp(layerId, 0.0, 2.0)) * 0.16;
          float petalBloom = clamp((uBloom * 1.32) - layerDelay, 0.0, 1.0);
          float smoothBloom = petalBloom * petalBloom * (3.0 - 2.0 * petalBloom);

          vec3 targetRosePos = mix(aClosedPos, aBloomPos, smoothBloom);

          // Wide romantic helical spiral arc while floating into rose position
          vec3 pos = mix(stageAPos, targetRosePos, easeT);
          float arc = sin(easeT * 3.14159265);
          pos.x += cos(swirlAmp * 3.6 + easeT * 4.5) * arc * 1.45;
          pos.z += sin(swirlAmp * 3.6 + easeT * 4.5) * arc * 1.45;
          pos.y += sin(swirlAmp * 2.2 + easeT * 3.0) * arc * 0.65;

          // Gentle organic breathing once settled
          float settled = easeT;
          pos.y += sin(uClock * 0.95 + targetRosePos.x * 1.5 + targetRosePos.z) * 0.022 * settled;

          // Staggered slow Stage A fade-in
          float staggerDelay = fract(abs(swirlAmp) * 3.71) * 0.68;
          float fadeIn = smoothstep(staggerDelay, staggerDelay + 0.32, uAppear);

          // Slight shimmer highlight along bloomed petal rims
          float shimmer = 0.85 + 0.25 * sin(uClock * 2.4 + swirlAmp * 6.0 + targetRosePos.y * 2.0);
          vHighlight = shimmer * (0.65 + 0.35 * smoothBloom);
          vColor = aColor;
          vAlpha = fadeIn * (0.72 + 0.24 * settled);
          vLangIndex = aLangIndex;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          // Slightly larger text while swirling in Stage A so languages are clearly readable
          float stageScale = mix(1.42, 1.0, easeT);
          float ptSize = aSize * uBaseScale * stageScale * uPixelRatio * (10.5 / max(-mvPos.z, 1.2));
          gl_PointSize = clamp(ptSize, 7.0 * uPixelRatio, 62.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        uniform float uGridCols;
        uniform float uGridRows;
        uniform float uGlowStrength;

        varying vec3 vColor;
        varying float vAlpha;
        varying float vLangIndex;
        varying float vHighlight;

        void main() {
          float idx = floor(vLangIndex + 0.5);
          float col = mod(idx, uGridCols);
          float row = floor(idx / uGridCols);

          vec2 cellSize = vec2(1.0 / uGridCols, 1.0 / uGridRows);
          vec2 uv = (vec2(col, row) + gl_PointCoord) * cellSize;

          vec4 tex = texture2D(uAtlas, uv);
          if (tex.a < 0.24) discard;

          vec3 litColor = vColor * vHighlight * uGlowStrength;
          // Crisp bright text core with romantic color tint
          vec3 finalColor = mix(litColor, vec3(1.0, 0.93, 0.95), tex.r * 0.20);
          gl_FragColor = vec4(finalColor, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthTest: true,
      depthWrite: true,
      blending: THREE.NormalBlending
    });

    const rosePoints = new THREE.Points(roseGeo, roseMat);
    rosePoints.visible = false;
    rosePoints.frustumCulled = false;
    roseGroup.add(rosePoints);

    // ---------------------------------------------------------
    // 3. SUBTLE BLOOMING SPARKLES (Stage C & D shimmer)
    // ---------------------------------------------------------
    const sparkleCount = 130;
    const sparklePos = new Float32Array(sparkleCount * 3);
    const sparkleSeed = new Float32Array(sparkleCount);
    for (let i = 0; i < sparkleCount; i++) {
      const ang = i * 2.399963;
      const rad = 0.6 + ((i * 29) % 100) / 38;
      sparklePos[i * 3] = Math.cos(ang) * rad;
      sparklePos[i * 3 + 1] = 0.5 + (((i * 53) % 100) / 100) * 3.4;
      sparklePos[i * 3 + 2] = Math.sin(ang) * rad;
      sparkleSeed[i] = i * 0.71;
    }
    const sparkleGeo = new THREE.BufferGeometry();
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
    sparkleGeo.setAttribute('aSeed', new THREE.BufferAttribute(sparkleSeed, 1));
    const sparkleUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uPixelRatio: { value: 1.0 }
    };
    const sparkleMat = new THREE.ShaderMaterial({
      uniforms: sparkleUniforms,
      vertexShader: `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vTwinkle;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 0.8 + aSeed) * 0.18;
          vTwinkle = pow(0.5 + 0.5 * sin(uTime * 3.2 + aSeed * 3.0), 3.0);
          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((7.0 + vTwinkle * 12.0) * uPixelRatio * (9.0 / max(-mvPos.z, 1.0)), 2.0, 34.0 * uPixelRatio);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying float vTwinkle;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float r = length(d);
          if (r > 0.5) discard;
          float star = exp(-r * 9.0) + exp(-abs(d.x) * 26.0) * exp(-abs(d.y) * 5.0) * 0.6
                                    + exp(-abs(d.y) * 26.0) * exp(-abs(d.x) * 5.0) * 0.6;
          gl_FragColor = vec4(1.0, 0.82, 0.88, clamp(star, 0.0, 1.0) * vTwinkle * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
    sparklePoints.visible = false;
    roseGroup.add(sparklePoints);

    // ---------------------------------------------------------
    // 4. RESPONSIVE RESIZE & INTERACTIVE ORBIT / ZOOM
    // ---------------------------------------------------------
    let masterTl = null;
    let state = 'idle'; // 'idle' | 'playing' | 'complete'
    let targetRotY = 0.25;
    let targetRotX = 0.22;
    let currentRotY = 0.25;
    let currentRotX = 0.22;
    let targetGroupX = 0.0;
    let targetGroupY = 0.0;
    let autoRotateSpeed = 0.0;
    let baseCamZ = 10.6;
    let zoomOffset = 0.0;

    function resize() {
      const parent = canvas.parentElement || document.body;
      const w = parent.clientWidth || window.innerWidth;
      const h = parent.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);

      camera.aspect = w / Math.max(h, 1);
      const isPortrait = camera.aspect < 0.95;
      camera.fov = isPortrait ? 48 : 40;
      baseCamZ = isPortrait ? 13.6 : 10.8;
      camera.updateProjectionMatrix();

      if (state === 'complete') {
        targetGroupX = camera.aspect >= 1.18 ? 2.25 : 0.0;
        targetGroupY = camera.aspect < 1.18 ? 0.85 : 0.15;
      }

      roseUniforms.uPixelRatio.value = dpr;
      roseUniforms.uBaseScale.value = isPortrait ? 14.5 : 18.0;
      idleUniforms.uPixelRatio.value = dpr;
      sparkleUniforms.uPixelRatio.value = dpr;

      renderer.clear();
    }
    resize();
    window.addEventListener('resize', resize);

    // Pointer drag to rotate or move (pan) the 3D rose, plus 2-finger pinch & pan
    const activePointers = new Map();
    let dragMode = 'rotate'; // 'rotate' | 'move'
    let isInteractive = false;
    let prevPinchDist = 0;
    let prevMidX = 0;
    let prevMidY = 0;

    function getPointerDistanceAndMid() {
      const pts = Array.from(activePointers.values());
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        dist: Math.hypot(dx, dy),
        midX: (pts[0].x + pts[1].x) * 0.5,
        midY: (pts[0].y + pts[1].y) * 0.5
      };
    }

    function onPointerDown(e) {
      if (!isInteractive) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button });
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (activePointers.size === 2) {
        const info = getPointerDistanceAndMid();
        prevPinchDist = info.dist;
        prevMidX = info.midX;
        prevMidY = info.midY;
      }
    }

    function onPointerMove(e) {
      if (!isInteractive || !activePointers.has(e.pointerId)) return;
      const prev = activePointers.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;

      if (activePointers.size === 2) {
        const info = getPointerDistanceAndMid();
        if (prevPinchDist > 0) {
          const pinchDelta = info.dist - prevPinchDist;
          adjustZoom(-pinchDelta * 0.025);
        }
        const panScale = Math.max(0.003, (baseCamZ + zoomOffset) * 0.0014);
        targetGroupX = Math.max(-5.5, Math.min(5.5, targetGroupX + (info.midX - prevMidX) * panScale));
        targetGroupY = Math.max(-4.5, Math.min(4.5, targetGroupY - (info.midY - prevMidY) * panScale));
        prevPinchDist = info.dist;
        prevMidX = info.midX;
        prevMidY = info.midY;
        return;
      }

      if (activePointers.size === 1) {
        const isPanGesture = dragMode === 'move' || e.shiftKey || prev.button === 2 || prev.button === 1 || (e.buttons & 2) || (e.buttons & 4);
        if (isPanGesture) {
          const panScale = Math.max(0.003, (baseCamZ + zoomOffset) * 0.0015);
          targetGroupX = Math.max(-5.5, Math.min(5.5, targetGroupX + dx * panScale));
          targetGroupY = Math.max(-4.5, Math.min(4.5, targetGroupY - dy * panScale));
        } else {
          targetRotY += dx * 0.0085;
          targetRotX = Math.max(-0.75, Math.min(0.85, targetRotX + dy * 0.0065));
        }
      }
    }

    function onPointerUp(e) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        prevPinchDist = 0;
      }
    }

    function onContextMenu(e) {
      if (isInteractive) e.preventDefault();
    }

    function onWheel(e) {
      if (!isInteractive) return;
      // Support trackpad pinch-zoom (ctrlKey) or Shift+wheel to zoom smoothly without blocking page scroll
      if (e.ctrlKey || e.shiftKey) {
        e.preventDefault();
        adjustZoom(e.deltaY * 0.015);
      }
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    function adjustZoom(delta) {
      zoomOffset = Math.max(-5.8, Math.min(4.0, zoomOffset + delta));
    }

    function resetView() {
      zoomOffset = 0;
      targetRotX = 0.34;
      if (state === 'complete') {
        targetGroupX = camera.aspect >= 1.18 ? 2.25 : 0.0;
        targetGroupY = camera.aspect < 1.18 ? 0.85 : 0.15;
      } else {
        targetGroupX = 0.0;
        targetGroupY = 0.0;
      }
    }

    // ---------------------------------------------------------
    // 5. GSAP TIMELINE (Stages A -> B -> C -> D)
    // ---------------------------------------------------------
    function resetToIdle() {
      if (masterTl) {
        masterTl.kill();
        masterTl = null;
      }
      state = 'idle';
      isInteractive = false;
      autoRotateSpeed = 0;
      zoomOffset = 0;
      targetRotY = 0.25;
      targetRotX = 0.22;
      targetGroupX = 0;
      targetGroupY = 0;
      roseGroup.position.set(0, 0, 0);

      rosePoints.visible = false;
      sparklePoints.visible = false;
      idlePoints.visible = true;
      idleUniforms.uOpacity.value = 1.0;

      roseUniforms.uAppear.value = 0.0;
      roseUniforms.uTimeline.value = 0.0;
      roseUniforms.uBloom.value = 0.0;
      roseUniforms.uGlowStrength.value = 1.15;
      sparkleUniforms.uOpacity.value = 0.0;
      fadeMaterial.opacity = 1.0;
      renderer.clear();
    }

    function play() {
      if (state === 'playing') return;
      if (masterTl) masterTl.kill();

      state = 'playing';
      isInteractive = false;
      zoomOffset = 1.1;
      targetRotY = 0.08;
      targetRotX = 0.18;
      currentRotY = 0.08;
      currentRotX = 0.18;
      targetGroupX = 0;
      targetGroupY = 0;
      roseGroup.position.set(0, 0, 0);

      rosePoints.visible = true;
      sparklePoints.visible = true;
      sparkleUniforms.uOpacity.value = 0;
      roseUniforms.uAppear.value = 0;
      roseUniforms.uTimeline.value = 0;
      roseUniforms.uBloom.value = 0;
      roseUniforms.uGlowStrength.value = 1.30;

      masterTl = gsap.timeline({
        onComplete: function () {
          state = 'complete';
          isInteractive = true;
          autoRotateSpeed = 0.11;
          fadeMaterial.opacity = 1.0;
          targetGroupX = camera.aspect >= 1.18 ? 2.25 : 0.0;
          targetGroupY = camera.aspect < 1.18 ? 0.85 : 0.15;
          onStageChange('D');
          onComplete();
        }
      });

      // Stage A (0 - 6.0s): Slow romantic awakening of 22,000 love whispers with silky trails
      masterTl.call(function () { onStageChange('A'); }, null, 0);
      masterTl.to(idleUniforms.uOpacity, { value: 0.0, duration: 2.2, ease: 'power2.inOut', onComplete: function () {
        idlePoints.visible = false;
      }}, 0);
      masterTl.to(fadeMaterial, { opacity: 0.24, duration: 1.2 }, 0);
      masterTl.to(roseUniforms.uAppear, { value: 1.0, duration: 4.8, ease: 'power1.inOut' }, 0.3);
      masterTl.to(roseUniforms.uTimeline, { value: 6.0, duration: 6.0, ease: 'none' }, 0);
      masterTl.to({ z: 1.1 }, {
        z: 0.0,
        duration: 6.0,
        ease: 'sine.inOut',
        onUpdate: function () { zoomOffset = this.targets()[0].z; }
      }, 0);

      // Stage B (6.0 - 19.5s): Slow, deliberate petal-by-petal sculpture (inner -> middle -> outer -> stem & leaves)
      masterTl.call(function () { onStageChange('B'); }, null, 6.0);
      masterTl.call(function () { onStageChange('B_mid'); }, null, 10.2);
      masterTl.call(function () { onStageChange('B_outer'); }, null, 14.4);
      masterTl.to(fadeMaterial, { opacity: 0.34, duration: 4.0 }, 6.0);
      masterTl.to(fadeMaterial, { opacity: 0.88, duration: 4.5 }, 14.2);
      masterTl.to(roseUniforms.uTimeline, { value: 19.0, duration: 13.0, ease: 'none' }, 6.0);
      masterTl.to(roseUniforms.uGlowStrength, { value: 1.08, duration: 7.0, ease: 'power1.out' }, 11.5);
      // Gentle dramatic rotation during assembly
      masterTl.to({ r: 0.08 }, {
        r: 0.32,
        duration: 13.5,
        ease: 'sine.inOut',
        onUpdate: function () { targetRotY = this.targets()[0].r; }
      }, 6.0);

      // Brief dramatic breath (19.0s - 19.5s) as the formed rosebud gleams before opening
      masterTl.call(function () { onStageChange('B_breath'); }, null, 18.8);

      // Stage C (19.5 - 28.0s): Slow-motion 3D blooming crescendo, sparkles & soft camera glide
      masterTl.call(function () {
        onStageChange('C');
        isInteractive = true;
        autoRotateSpeed = 0.11;
      }, null, 19.5);
      masterTl.to(fadeMaterial, { opacity: 1.0, duration: 2.0 }, 19.5);
      masterTl.to(roseUniforms.uBloom, { value: 1.0, duration: 8.5, ease: 'sine.inOut' }, 19.5);
      masterTl.to(sparkleUniforms.uOpacity, { value: 0.92, duration: 5.0, ease: 'power2.out' }, 20.5);
      masterTl.to({ v: 0 }, {
        v: 1,
        duration: 8.5,
        ease: 'sine.inOut',
        onUpdate: function () {
          const p = this.targets()[0].v;
          targetRotX = 0.18 + 0.18 * p;
          zoomOffset = -0.55 * Math.sin(p * Math.PI * 0.65);
        }
      }, 19.5);
    }

    // ---------------------------------------------------------
    // 6. ANIMATION RENDER LOOP
    // ---------------------------------------------------------
    let rafId = 0;
    const clock = new THREE.Clock();

    function animate() {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      idleUniforms.uTime.value = elapsed;
      roseUniforms.uClock.value = elapsed;
      sparkleUniforms.uTime.value = elapsed;

      if (activePointers.size === 0 && autoRotateSpeed > 0) {
        targetRotY += autoRotateSpeed * dt;
      }

      currentRotY += (targetRotY - currentRotY) * 0.09;
      currentRotX += (targetRotX - currentRotX) * 0.09;

      roseGroup.rotation.y = currentRotY;
      roseGroup.rotation.x = currentRotX;
      roseGroup.position.x += (targetGroupX - roseGroup.position.x) * 0.12;
      roseGroup.position.y += (targetGroupY - roseGroup.position.y) * 0.12;
      idlePoints.rotation.y = elapsed * 0.18;

      // Aim higher toward the blooming petals as the user zooms in closely
      const zoomFocus = Math.max(0, Math.min(1, -zoomOffset / 5.8));
      const lookY = 0.25 + zoomFocus * 1.45;
      camera.position.set(0, 2.25 + zoomFocus * 0.45, baseCamZ + zoomOffset);
      camera.lookAt(0, lookY, 0);

      // Render fade overlay for comet trails (Stages A/B) then 3D scene
      if (fadeMaterial.opacity >= 0.99) {
        renderer.clear();
      } else {
        renderer.clearDepth();
        renderer.render(fadeScene, fadeCamera);
      }
      renderer.render(scene, camera);
    }

    animate();

    return {
      mode: 'webgl',
      play: play,
      replay: function () {
        resetToIdle();
        play();
      },
      reset: resetToIdle,
      zoomIn: function () { adjustZoom(-1.25); },
      zoomOut: function () { adjustZoom(1.25); },
      resetView: resetView,
      setDragMode: function (mode) { dragMode = mode === 'move' ? 'move' : 'rotate'; },
      getState: function () { return state; },
      destroy: function () {
        cancelAnimationFrame(rafId);
        if (masterTl) masterTl.kill();
        window.removeEventListener('resize', resize);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('contextmenu', onContextMenu);
        canvas.removeEventListener('wheel', onWheel);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        renderer.dispose();
      }
    };
  }

  global.BloomRoseEngine = {
    createWebGLRoseEngine: createWebGLRoseEngine
  };
})(window);
