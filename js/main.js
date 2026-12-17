/**
 * Main application controller for Minakshi Thakur's (Babieeeeee) Birthday Website.
 * Coordinates:
 *  - WebGL Three.js Rose Engine (with automatic Canvas 2D fallback)
 *  - Stage A -> B -> C -> D UI transitions, language ticker & floating hearts
 *  - Interactive Wax-Sealed Birthday Letter
 *  - Crimson Keepsake Photo Gallery (custom romantic SVG art + local photo upload)
 *  - Interactive Beating Heart Section & 120-Language Explorer Modal
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const LANGUAGES = window.BloomLanguages.LANGUAGES;
    const atlas = window.BloomLanguages.createLoveTextAtlas();
    const roseData = window.BloomRoseGeometry.buildRoseParticleData(LANGUAGES.length);

    const canvas = document.getElementById('rose-canvas');
    const roseStage = document.getElementById('rose-stage');
    const heroIntro = document.getElementById('hero-intro');
    const openBtn = document.getElementById('open-surprise-btn');
    const stageHud = document.getElementById('stage-hud');
    const hudLabel = document.getElementById('hud-stage-label');
    const tickerLang = document.getElementById('ticker-lang');
    const tickerText = document.getElementById('ticker-text');
    const progressFill = document.getElementById('stage-progress-fill');
    const finalReveal = document.getElementById('final-reveal');
    const replayBtn = document.getElementById('replay-btn');
    const roseControls = document.getElementById('rose-controls');
    const modeRotateBtn = document.getElementById('mode-rotate-btn');
    const modeMoveBtn = document.getElementById('mode-move-btn');
    const zoomInBtn = document.getElementById('zoom-in-btn');
    const zoomOutBtn = document.getElementById('zoom-out-btn');
    const resetViewBtn = document.getElementById('reset-view-btn');
    const heartsLayer = document.getElementById('floating-hearts-layer');

    let tickerTimer = null;
    let progressTimer = null;
    let heartSpawnerTimer = null;
    let animStartMs = 0;

    const STAGE_LABELS = {
      A: '22,000 love whispers across 120 languages are awakening for you...',
      B: 'First, weaving the deepest inner heart of your rose...',
      B_mid: 'Wrapping petal upon petal in 120 tongues of devotion...',
      B_outer: 'Tracing every leaf, sepal, and velvet edge in starlight...',
      B_breath: 'Every whisper is in place... hold your breath, Babieeeeee...',
      C: 'Slowly, gently... watch your rose bloom for you...',
      D: '22,000 Times I Love You'
    };

    function startTickerAndProgress() {
      stopTickerAndProgress();
      let langCursor = 0;
      animStartMs = performance.now();

      tickerTimer = setInterval(function () {
        const entry = LANGUAGES[langCursor % LANGUAGES.length];
        tickerLang.textContent = entry.lang;
        tickerText.textContent = entry.text;
        langCursor = (langCursor + 7) % LANGUAGES.length;
      }, 420);

      progressTimer = setInterval(function () {
        const elapsedSec = (performance.now() - animStartMs) / 1000;
        const pct = Math.min(100, (elapsedSec / 28.0) * 100);
        progressFill.style.width = pct.toFixed(1) + '%';
      }, 90);
    }

    function stopTickerAndProgress() {
      if (tickerTimer) {
        clearInterval(tickerTimer);
        tickerTimer = null;
      }
      if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = null;
      }
    }

    function spawnFloatingHeart() {
      if (!heartsLayer) return;
      const el = document.createElement('span');
      el.className = 'floating-heart';
      el.textContent = Math.random() < 0.25 ? '❀' : '♥';
      el.style.left = (4 + Math.random() * 92).toFixed(1) + 'vw';
      el.style.fontSize = (12 + Math.random() * 18).toFixed(0) + 'px';
      el.style.setProperty('--dur', (7.5 + Math.random() * 5.0).toFixed(2) + 's');
      el.style.setProperty('--drift', ((Math.random() - 0.5) * 90).toFixed(0) + 'px');
      el.style.setProperty('--rot', ((Math.random() - 0.5) * 50).toFixed(0) + 'deg');
      el.style.setProperty('--max-op', (0.42 + Math.random() * 0.45).toFixed(2));
      heartsLayer.appendChild(el);
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 13000);
    }

    function startFloatingHearts() {
      stopFloatingHearts();
      for (let i = 0; i < 8; i++) {
        setTimeout(spawnFloatingHeart, i * 240);
      }
      heartSpawnerTimer = setInterval(spawnFloatingHeart, 680);
    }

    function stopFloatingHearts() {
      if (heartSpawnerTimer) {
        clearInterval(heartSpawnerTimer);
        heartSpawnerTimer = null;
      }
      if (heartsLayer) {
        heartsLayer.innerHTML = '';
      }
    }

    function handleStageChange(stage) {
      if (STAGE_LABELS[stage]) {
        hudLabel.textContent = STAGE_LABELS[stage];
      }
      if (stage === 'C') {
        roseStage.classList.add('bloom-glow');
        roseStage.classList.add('interactive-orbit');
        roseControls.hidden = false;
      }
    }

    function handleAnimationComplete() {
      stopTickerAndProgress();
      progressFill.style.width = '100%';
      stageHud.hidden = true;
      finalReveal.hidden = false;
      roseStage.classList.add('bloom-glow');
      roseStage.classList.add('interactive-orbit');
      roseControls.hidden = false;
      startFloatingHearts();
    }

    // Initialize WebGL Three.js engine or fallback gracefully to Canvas 2D
    let engine = null;
    try {
      engine = window.BloomRoseEngine.createWebGLRoseEngine({
        canvas: canvas,
        roseData: roseData,
        atlas: atlas,
        onStageChange: handleStageChange,
        onComplete: handleAnimationComplete
      });
    } catch (err) {
      console.warn('WebGL unavailable, activating Canvas 2D fallback:', err.message);
      engine = window.BloomCanvasFallback.createCanvasFallbackEngine({
        canvas: canvas,
        roseData: roseData,
        atlas: atlas,
        onStageChange: handleStageChange,
        onComplete: handleAnimationComplete
      });
    }

    function beginSurpriseSequence(isReplay) {
      if (engine.getState() === 'playing') return;

      openBtn.disabled = true;
      heroIntro.classList.add('is-hidden');
      finalReveal.hidden = true;
      roseControls.hidden = true;
      roseStage.classList.remove('bloom-glow');
      roseStage.classList.remove('interactive-orbit');
      stopFloatingHearts();

      stageHud.hidden = false;
      progressFill.style.width = '0%';
      hudLabel.textContent = STAGE_LABELS.A;

      startTickerAndProgress();

      if (isReplay) {
        engine.replay();
      } else {
        engine.play();
      }
    }

    openBtn.addEventListener('click', function () {
      beginSurpriseSequence(false);
    });

    replayBtn.addEventListener('click', function () {
      beginSurpriseSequence(true);
    });

    function setRoseDragMode(mode) {
      engine.setDragMode(mode);
      const isMove = mode === 'move';
      modeMoveBtn.classList.toggle('is-active', isMove);
      modeRotateBtn.classList.toggle('is-active', !isMove);
      roseStage.classList.toggle('mode-move', isMove);
    }

    modeRotateBtn.addEventListener('click', function () {
      setRoseDragMode('rotate');
    });
    modeMoveBtn.addEventListener('click', function () {
      setRoseDragMode('move');
    });
    zoomInBtn.addEventListener('click', function () {
      engine.zoomIn();
    });
    zoomOutBtn.addEventListener('click', function () {
      engine.zoomOut();
    });
    resetViewBtn.addEventListener('click', function () {
      engine.resetView();
    });

    // =========================================================
    // BIRTHDAY LETTER (WAX SEAL INTERACTION)
    // =========================================================
    const envelopeCover = document.getElementById('envelope-cover');
    const letterPaper = document.getElementById('letter-paper');
    const unsealBtn = document.getElementById('unseal-letter-btn');
    const unsealTextBtn = document.getElementById('unseal-text-btn');

    function openBirthdayLetter() {
      envelopeCover.hidden = true;
      letterPaper.classList.add('is-open');
      letterPaper.setAttribute('aria-hidden', 'false');
    }

    unsealBtn.addEventListener('click', openBirthdayLetter);
    unsealTextBtn.addEventListener('click', openBirthdayLetter);

    // =========================================================
    // PHOTO GALLERY (6 CURATED MEMORIES + LOCAL PHOTO UPLOAD)
    // =========================================================
    const MEMORIES = [
      {
        tag: 'Chapter I',
        title: 'The First Smile',
        desc: 'The moment your laughter lit up the room and quietly stole my heart forever.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="g1" cx="50%" cy="42%" r="65%">
                <stop offset="0%" stop-color="#e11d48" stop-opacity="0.55"/>
                <stop offset="60%" stop-color="#4c0519" stop-opacity="0.7"/>
                <stop offset="100%" stop-color="#070104"/>
              </radialGradient>
            </defs>
            <rect width="400" height="300" fill="url(#g1)"/>
            <circle cx="200" cy="128" r="56" fill="#fda4af" fill-opacity="0.18" stroke="#fda4af" stroke-opacity="0.45"/>
            <circle cx="200" cy="128" r="34" fill="#ffe4e6" fill-opacity="0.22"/>
            <path d="M120 230 Q200 170 280 230" stroke="#fb7185" stroke-width="2" fill="none" stroke-opacity="0.65"/>
            <circle cx="110" cy="70" r="2" fill="#fff1f2"/><circle cx="310" cy="60" r="2.2" fill="#fda4af"/>
            <circle cx="280" cy="95" r="1.5" fill="#fff"/><circle cx="90" cy="145" r="1.6" fill="#fda4af"/>
            <text x="200" y="264" text-anchor="middle" fill="#fecdd3" font-family="Georgia, serif" font-style="italic" font-size="16">Where everything began</text>
          </svg>`
      },
      {
        tag: 'Chapter II',
        title: 'Crimson Moonlight',
        desc: 'Late-night talks that turned hours into minutes and made every star feel closer.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#1b040c"/>
                <stop offset="65%" stop-color="#5b0821"/>
                <stop offset="100%" stop-color="#090205"/>
              </linearGradient>
            </defs>
            <rect width="400" height="300" fill="url(#g2)"/>
            <path d="M235 66 A48 48 0 1 0 278 135 A38 38 0 1 1 235 66 Z" fill="#ffe4e6" fill-opacity="0.88"/>
            <circle cx="120" cy="82" r="2" fill="#fff"/><circle cx="155" cy="54" r="1.5" fill="#fda4af"/>
            <circle cx="310" cy="86" r="2" fill="#fda4af"/><circle cx="84" cy="120" r="1.4" fill="#fff"/>
            <path d="M0 245 Q110 215 200 238 T400 232 L400 300 L0 300 Z" fill="#060103"/>
            <text x="200" y="272" text-anchor="middle" fill="#fda4af" font-family="Georgia, serif" font-style="italic" font-size="15">Under one quiet sky</text>
          </svg>`
      },
      {
        tag: 'Chapter III',
        title: '22,000 Roses',
        desc: 'Every petal in this universe carries your name, Minakshi — soft, fierce, and unforgettable.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="300" fill="#090205"/>
            <circle cx="200" cy="135" r="95" fill="#e11d48" fill-opacity="0.16"/>
            <g transform="translate(200,132)" fill="none" stroke="#fb7185" stroke-width="1.6">
              <path d="M0 -48 C28 -48 42 -20 30 8 C18 32 -18 32 -30 8 C-42 -20 -28 -48 0 -48 Z" fill="#9f1239" fill-opacity="0.45"/>
              <path d="M0 -34 C20 -34 28 -10 18 10 C8 24 -8 24 -18 10 C-28 -10 -20 -34 0 -34 Z" fill="#e11d48" fill-opacity="0.5"/>
              <path d="M0 -18 C10 -18 14 -4 8 8 C3 14 -3 14 -8 8 C-14 -4 -10 -18 0 -18 Z" fill="#fda4af" fill-opacity="0.55"/>
              <path d="M0 24 L0 95" stroke="#22c55e" stroke-width="2.5"/>
              <path d="M0 58 Q28 45 36 62 Q18 75 0 58 Z" fill="#166534" stroke="#4ade80"/>
            </g>
            <text x="200" y="268" text-anchor="middle" fill="#fecdd3" font-family="Georgia, serif" font-style="italic" font-size="15">Blooming for Babieeeeee</text>
          </svg>`
      },
      {
        tag: 'Chapter IV',
        title: 'Lantern Wishes',
        desc: 'If I could send a lantern into the sky for every reason I adore you, night would turn to gold.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="300" fill="#0b0206"/>
            <radialGradient id="gl" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fda4af" stop-opacity="0.9"/>
              <stop offset="100%" stop-color="#be123c" stop-opacity="0"/>
            </radialGradient>
            <circle cx="135" cy="115" r="46" fill="url(#gl)" fill-opacity="0.45"/>
            <circle cx="255" cy="88" r="54" fill="url(#gl)" fill-opacity="0.55"/>
            <circle cx="205" cy="168" r="38" fill="url(#gl)" fill-opacity="0.4"/>
            <rect x="123" y="96" width="24" height="34" rx="8" fill="#fb7185" fill-opacity="0.85"/>
            <rect x="240" y="66" width="30" height="42" rx="10" fill="#ffe4e6" fill-opacity="0.9"/>
            <rect x="194" y="152" width="22" height="30" rx="7" fill="#f43f5e" fill-opacity="0.85"/>
            <text x="200" y="266" text-anchor="middle" fill="#fda4af" font-family="Georgia, serif" font-style="italic" font-size="15">Every wish is you</text>
          </svg>`
      },
      {
        tag: 'Chapter V',
        title: 'Your Favorite Song',
        desc: 'Even in silence, my heart hums the melody of your voice, my sweet Babieeeeee.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <rect width="400" height="300" fill="#080104"/>
            <path d="M30 165 Q95 95 160 165 T290 165 T380 140" stroke="#e11d48" stroke-width="2.5" fill="none" stroke-opacity="0.7"/>
            <path d="M20 175 Q105 225 190 155 T370 175" stroke="#fda4af" stroke-width="1.6" fill="none" stroke-opacity="0.55"/>
            <circle cx="200" cy="148" r="44" fill="#be123c" fill-opacity="0.28" stroke="#fb7185" stroke-opacity="0.5"/>
            <text x="200" y="156" text-anchor="middle" fill="#fff1f2" font-size="28">♥</text>
            <text x="200" y="266" text-anchor="middle" fill="#fecdd3" font-family="Georgia, serif" font-style="italic" font-size="15">Our heartbeat rhythm</text>
          </svg>`
      },
      {
        tag: 'Chapter VI',
        title: 'Forever Ahead',
        desc: 'Here is to every birthday yet to come — holding your hand through all of them.',
        art: `
          <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="g6" cx="50%" cy="55%" r="60%">
                <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.48"/>
                <stop offset="100%" stop-color="#050103"/>
              </radialGradient>
            </defs>
            <rect width="400" height="300" fill="url(#g6)"/>
            <path d="M135 140 C135 112 175 112 200 142 C225 112 265 112 265 140 C265 168 225 168 200 142 C175 168 135 168 135 140 Z" fill="none" stroke="#fda4af" stroke-width="3"/>
            <text x="200" y="266" text-anchor="middle" fill="#fff1f2" font-family="Georgia, serif" font-style="italic" font-size="15">Always &amp; forever, Minakshi</text>
          </svg>`
      }
    ];

    const galleryGrid = document.getElementById('gallery-grid');
    const galleryModal = document.getElementById('gallery-modal');
    const galleryModalMedia = document.getElementById('gallery-modal-media');
    const galleryModalTag = document.getElementById('gallery-modal-tag');
    const galleryModalTitle = document.getElementById('gallery-modal-title');
    const galleryModalDesc = document.getElementById('gallery-modal-desc');
    const galleryModalClose = document.getElementById('gallery-modal-close');

    function openMemoryModal(mem) {
      galleryModalMedia.innerHTML = mem.customSrc
        ? `<img src="${mem.customSrc}" alt="${mem.title}" />`
        : mem.art;
      galleryModalTag.textContent = mem.tag;
      galleryModalTitle.textContent = mem.title;
      galleryModalDesc.textContent = mem.desc;
      galleryModal.hidden = false;
    }

    MEMORIES.forEach(function (mem, index) {
      const card = document.createElement('article');
      card.className = 'memory-card';

      const media = document.createElement('div');
      media.className = 'memory-media';
      media.innerHTML = mem.art + `<span class="memory-tag">${mem.tag}</span>`;
      media.addEventListener('click', function () {
        openMemoryModal(mem);
      });

      const body = document.createElement('div');
      body.className = 'memory-body';
      body.innerHTML = `<h3>${mem.title}</h3><p>${mem.desc}</p>`;

      const actions = document.createElement('div');
      actions.className = 'memory-actions';

      const inputId = `photo-upload-${index}`;
      const label = document.createElement('label');
      label.className = 'upload-photo-label';
      label.setAttribute('for', inputId);
      label.textContent = 'Add Photo';

      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.id = inputId;
      input.className = 'upload-photo-input';
      input.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          mem.customSrc = ev.target.result;
          media.innerHTML = `<img src="${mem.customSrc}" alt="${mem.title}" /><span class="memory-tag">${mem.tag}</span>`;
        };
        reader.readAsDataURL(file);
      });

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'view-memory-btn';
      viewBtn.textContent = 'View Frame →';
      viewBtn.addEventListener('click', function () {
        openMemoryModal(mem);
      });

      actions.appendChild(label);
      actions.appendChild(input);
      actions.appendChild(viewBtn);
      body.appendChild(actions);

      card.appendChild(media);
      card.appendChild(body);
      galleryGrid.appendChild(card);
    });

    galleryModalClose.addEventListener('click', function () {
      galleryModal.hidden = true;
    });
    galleryModal.addEventListener('click', function (e) {
      if (e.target === galleryModal) galleryModal.hidden = true;
    });

    // =========================================================
    // INTERACTIVE HEART SECTION
    // =========================================================
    const heartBtn = document.getElementById('interactive-heart-btn');
    const heartCountEl = document.getElementById('heart-count');
    const heartQuoteEl = document.getElementById('heart-whisper-quote');
    const heartLangBadge = document.getElementById('heart-lang-badge');
    const heartBurstContainer = document.getElementById('heart-burst-container');

    const LOVE_NOTES = [
      '"In every lifetime, my heart would still search the crowd and choose you, Babieeeeee."',
      '"Your laugh is my favorite sound in any of the 120 languages on Earth."',
      '"Every day with you, Minakshi, feels like my favorite chapter being written."',
      '"Even 22,000 roses couldn’t outshine the way you light up a room."',
      '"Happy Birthday to my safest place, my brightest dream, and my forever."',
      '"No matter where life takes us, my hand belongs in yours."'
    ];

    let heartCounter = 22000;
    let noteIndex = 0;

    heartBtn.addEventListener('click', function () {
      heartCounter += 1;
      heartCountEl.textContent = heartCounter.toLocaleString();

      const langEntry = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
      heartLangBadge.textContent = `${langEntry.lang} — ${langEntry.text}`;

      noteIndex = (noteIndex + 1) % LOVE_NOTES.length;
      heartQuoteEl.textContent = LOVE_NOTES[noteIndex];

      // Launch 3 floating language whispers out from the heart
      for (let i = 0; i < 3; i++) {
        const pick = LANGUAGES[Math.floor(Math.random() * LANGUAGES.length)];
        const pill = document.createElement('span');
        pill.className = 'heart-whisper-burst';
        pill.textContent = `${pick.text} ♥`;
        pill.style.setProperty('--bx', ((Math.random() - 0.5) * 260).toFixed(0) + 'px');
        pill.style.setProperty('--by', (-90 - Math.random() * 110).toFixed(0) + 'px');
        heartBurstContainer.appendChild(pill);
        setTimeout(function () {
          if (pill.parentNode) pill.parentNode.removeChild(pill);
        }, 1850);
      }
    });

    // =========================================================
    // 120 LANGUAGES EXPLORER MODAL
    // =========================================================
    const langModal = document.getElementById('languages-modal');
    const openLangModalBtn = document.getElementById('languages-modal-btn');
    const closeLangModalBtn = document.getElementById('languages-modal-close');
    const langSearch = document.getElementById('languages-search');
    const langGrid = document.getElementById('languages-grid');

    function renderLanguagesGrid(filterText) {
      const q = (filterText || '').trim().toLowerCase();
      langGrid.innerHTML = '';
      const filtered = LANGUAGES.filter(function (item) {
        return !q || item.lang.toLowerCase().includes(q) || item.text.toLowerCase().includes(q);
      });
      filtered.forEach(function (item, i) {
        const chip = document.createElement('div');
        chip.className = 'lang-chip';
        chip.innerHTML = `<span class="lang-chip-name">${item.lang}</span><span class="lang-chip-phrase">${item.text}</span>`;
        langGrid.appendChild(chip);
      });
    }

    openLangModalBtn.addEventListener('click', function () {
      renderLanguagesGrid('');
      langSearch.value = '';
      langModal.hidden = false;
    });
    closeLangModalBtn.addEventListener('click', function () {
      langModal.hidden = true;
    });
    langModal.addEventListener('click', function (e) {
      if (e.target === langModal) langModal.hidden = true;
    });
    langSearch.addEventListener('input', function () {
      renderLanguagesGrid(langSearch.value);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        galleryModal.hidden = true;
        langModal.hidden = true;
      }
    });
  });
})();
