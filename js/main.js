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
      D: 'Love U 3000'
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

    function spawnFloatingLantern() {
      if (!heartsLayer) return;
      const lantern = document.createElement('span');
      lantern.className = 'floating-lantern';
      lantern.style.left = (5 + Math.random() * 90).toFixed(1) + 'vw';
      const w = 15 + Math.random() * 22; // varied distant to foreground sky lanterns
      lantern.style.setProperty('--lw', w.toFixed(0) + 'px');
      const dur = 11 + Math.random() * 7;
      lantern.style.setProperty('--dur', dur.toFixed(2) + 's');
      lantern.style.setProperty('--drift', ((Math.random() - 0.5) * 85).toFixed(0) + 'px');
      lantern.style.setProperty('--rot', ((Math.random() - 0.5) * 12).toFixed(1) + 'deg');
      lantern.style.setProperty('--max-op', (0.62 + Math.random() * 0.34).toFixed(2));
      lantern.style.setProperty('--flick', (1.0 + Math.random() * 0.8).toFixed(2) + 's');
      lantern.innerHTML = '<span class="lantern-body"><span class="lantern-rim"></span><span class="lantern-flame"></span></span>';
      heartsLayer.appendChild(lantern);
      setTimeout(function () {
        if (lantern.parentNode) lantern.parentNode.removeChild(lantern);
      }, (dur + 0.6) * 1000);
    }

    function spawnFloatingHeart() {
      if (!heartsLayer) return;
      const roll = Math.random();
      if (roll < 0.30) {
        spawnFloatingLantern();
        return;
      }
      const el = document.createElement('span');
      el.className = 'floating-heart';
      el.textContent = roll < 0.52 ? '❀' : '♥';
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
      for (let i = 0; i < 4; i++) {
        setTimeout(spawnFloatingLantern, i * 380);
      }
      for (let i = 0; i < 8; i++) {
        setTimeout(spawnFloatingHeart, i * 240);
      }
      heartSpawnerTimer = setInterval(spawnFloatingHeart, 620);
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
      if (typeof audioBirthday !== 'undefined' && audioBirthday && audioRomantic) {
        userPausedMusic = false;
        audioUnlocked = true;
        removeGestureUnlockers();
        if (activeTrack === 1) {
          switchToRomanticSong();
        } else if (audioRomantic.paused) {
          audioRomantic.volume = targetVolume();
          audioRomantic.play().then(function () {
            musicPill.classList.remove('needs-gesture');
            updateMusicUI(true);
          }).catch(function () {});
        }
      }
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
    // MEMORIES WITH LOVE (CODE-GATED PRIVATE COUPLE SECTION)
    // =========================================================
    const MEMORIES_ACCESS_CODE = '25';
    const memoriesSection = document.getElementById('memories-with-love');
    const openMemoriesBtn = document.getElementById('open-memories-btn');
    const navMemoriesBtn = document.getElementById('nav-memories-btn');
    const closeMemoriesBtn = document.getElementById('close-memories-btn');
    const codeModal = document.getElementById('memories-code-modal');
    const codeCloseBtn = document.getElementById('memories-code-close');
    const codeForm = document.getElementById('memories-code-form');
    const codeInput = document.getElementById('memories-code-input');
    const codeError = document.getElementById('memories-code-error');

    function revealMemoriesSection() {
      if (!memoriesSection) return;
      memoriesSection.hidden = false;
      if (openMemoriesBtn) openMemoriesBtn.setAttribute('aria-expanded', 'true');
      setTimeout(function () {
        memoriesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }

    function openCodePrompt() {
      if (!memoriesSection) return;
      if (!memoriesSection.hidden) {
        memoriesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (!codeModal) {
        revealMemoriesSection();
        return;
      }
      codeError.hidden = true;
      codeInput.value = '';
      codeInput.classList.remove('is-shake');
      codeModal.hidden = false;
      setTimeout(function () { codeInput.focus(); }, 60);
    }

    function closeCodePrompt() {
      if (codeModal) codeModal.hidden = true;
    }

    function hideMemoriesWithLove() {
      if (!memoriesSection) return;
      const pv = document.getElementById('proposal-video');
      if (pv && !pv.paused) pv.pause();
      memoriesSection.hidden = true;
      if (openMemoriesBtn) openMemoriesBtn.setAttribute('aria-expanded', 'false');
      const herGallery = document.getElementById('her-gallery');
      if (herGallery) herGallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (openMemoriesBtn) openMemoriesBtn.addEventListener('click', openCodePrompt);
    if (navMemoriesBtn) navMemoriesBtn.addEventListener('click', openCodePrompt);
    if (closeMemoriesBtn) closeMemoriesBtn.addEventListener('click', hideMemoriesWithLove);
    if (codeCloseBtn) codeCloseBtn.addEventListener('click', closeCodePrompt);
    if (codeModal) {
      codeModal.addEventListener('click', function (e) {
        if (e.target === codeModal) closeCodePrompt();
      });
    }
    if (codeForm) {
      codeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (codeInput.value.trim() === MEMORIES_ACCESS_CODE) {
          closeCodePrompt();
          revealMemoriesSection();
        } else {
          codeError.hidden = false;
          codeInput.classList.remove('is-shake');
          void codeInput.offsetWidth; // restart shake animation
          codeInput.classList.add('is-shake');
          codeInput.value = '';
          codeInput.focus();
        }
      });
    }

    // =========================================================
    // PERSONAL FAMILY-SAFE GALLERY (personal_iv/attachments/)
    // =========================================================
    const PERSONAL_BASE = 'personal_iv/attachments/';
    const PERSONAL_GRACE = [
      { src: PERSONAL_BASE + '65475.jpg', pos: 'center 22%', alt: 'Minakshi reading peacefully in a blue saree' },
      { src: PERSONAL_BASE + '65418.jpg', pos: 'center 45%', alt: 'Quiet reading moment' },
      { src: PERSONAL_BASE + '65424.jpg', pos: 'center 18%', alt: 'Graceful traditional saree mirror portrait' }
    ];
    const PERSONAL_NATURE = [
      { src: PERSONAL_BASE + '65473.jpg', pos: 'center 22%', alt: 'Minakshi smiling with lush green hills behind her' },
      { src: PERSONAL_BASE + '65414.jpg', pos: 'center 20%', alt: 'Portrait beside a rustic stone wall' },
      { src: PERSONAL_BASE + '65467.jpg', pos: 'center 22%', alt: 'Playful smile among green trees' },
      { src: PERSONAL_BASE + '65417.jpg', pos: 'center 25%', alt: 'Capturing the beauty of the forest' }
    ];
    const PERSONAL_LIGHTS = [
      { src: PERSONAL_BASE + '65461.jpg', pos: 'center 25%', alt: 'Surrounded by glowing golden lanterns' },
      { src: PERSONAL_BASE + '65455.jpg', pos: 'center 25%', alt: 'Candid joyful laughter' },
      { src: PERSONAL_BASE + '65470.jpg', pos: 'center 20%', alt: 'Graceful evening portrait in blue' },
      { src: PERSONAL_BASE + '65458.jpg', pos: 'center 25%', alt: 'Smiling beneath soft evening lights' },
      { src: PERSONAL_BASE + '65436.jpg', pos: 'center 25%', alt: 'Thoughtful candid moment' },
      { src: PERSONAL_BASE + '65439.jpg', pos: 'center 22%', alt: 'Warm poised portrait' }
    ];
    const PERSONAL_FAMILY = [
      { src: PERSONAL_BASE + '65433.jpg', pos: 'center 30%', alt: 'Family evening at Qutub Minar' },
      { src: PERSONAL_BASE + '65445.jpg', pos: 'center 25%', alt: 'Happy mirror selfie with brother' },
      { src: PERSONAL_BASE + '65451.jpg', pos: 'center 22%', alt: 'Smiling at India Gate at night' },
      { src: PERSONAL_BASE + '65448.jpg', pos: 'center 45%', alt: 'India Gate lit beneath the moon' },
      { src: PERSONAL_BASE + '65430.jpg', pos: 'center 30%', alt: 'Cherished family moment with grandfather' },
      { src: PERSONAL_BASE + '65454.jpg', pos: 'center 22%', alt: 'Adorable little family member smiling' }
    ];
    const PERSONAL_CANDID = [
      { src: PERSONAL_BASE + '65481.jpg', pos: 'center 30%', alt: 'Playful cute selfie' },
      { src: PERSONAL_BASE + '65464.jpg', pos: 'center 30%', alt: 'Warm cafe evening candid' }
    ];
    const PERSONAL_VIDEOS = [
      { file: '65487.mp4', rotate: false },
      { file: '65493.mp4', rotate: false },
      { file: '65482.mp4', rotate: true },
      { file: '65490.mp4', rotate: true }
    ];

    function mountPhotoOnlyGroup(gridId, items) {
      const container = document.getElementById(gridId);
      if (!container) return;
      items.forEach(function (item) {
        container.appendChild(createPhotoOnlyCard(item));
      });
    }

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
    // PHOTO GALLERY (SEPARATED BY: MEETS, MEMORIES, MEM, FAVORITES)
    // =========================================================
    const MEETS = [
      {
        tag: 'First Meet',
        title: 'First Hello',
        src: encodeURI('Image/first meet.jpg'),
        pos: 'center 22%',
        desc: 'A soft pink lotus and your honest grace,\nOne bright smile won my heart in that place.'
      },
      {
        tag: '2nd Meet',
        title: 'Second Magic',
        src: encodeURI('Image/2nd meet.jpg'),
        pos: 'center 22%',
        desc: 'Playful charm and eyes shining bright,\nSeeing you again felt completely right.'
      },
      {
        tag: '3rd Day Meet',
        title: 'Written On My Hand',
        src: encodeURI('Image/3rd day meet add beautifull quote.jpg'),
        pos: 'center 48%',
        featuredQuote: '“Your name stayed on my hand that day,\nAnd never left my heart since.”',
        desc: 'Fearless and real, you speak from the soul,\nBy day three, Minakshi, you had me whole.'
      }
    ];

    const MEMORIES_GROUP = [
      {
        tag: 'Memories',
        title: 'My Whole World',
        src: encodeURI('Image/memories.jpg'),
        pos: 'center 25%',
        desc: 'Beautiful, lively, and wonderfully true,\nMy whole world fits in one frame with you.'
      },
      {
        tag: 'Memories',
        title: 'Pure Sunshine',
        src: encodeURI('Image/memories 1.jpg'),
        pos: 'center 22%',
        desc: 'No script, no filter, just joy on repeat,\nYou turn every simple moment sweet.'
      }
    ];

    const MEM_GROUP = [
      { src: encodeURI('Image/mem3.jpg'), pos: 'center 24%', alt: 'Sweet little memory' },
      { src: encodeURI('Image/mem4.jpg'), pos: 'center 28%', alt: 'Sweet little memory' },
      { src: encodeURI('Image/mem5.jpg'), pos: 'center 22%', alt: 'Sweet little memory' },
      { src: encodeURI('Image/mem6.jpg'), pos: 'center 50%', alt: 'Sweet little memory' },
      { src: encodeURI('Image/mem7.jpg'), pos: 'center 50%', isLandscape: true, alt: 'Sweet little memory' }
    ];

    const FAVORITES = [
      {
        tag: 'Favorite Heroine',
        title: 'Katrina Kaif',
        src: encodeURI('Image/katrina her fav heroine.jpg'),
        pos: 'center top',
        desc: 'Graceful and dazzling on every screen,\nStill second to you, my real-life queen.'
      },
      {
        tag: 'Favorite Hero',
        title: 'Salman Khan',
        src: encodeURI('Image/salman her fav hero.jpg'),
        pos: 'center top',
        desc: 'Bold, iconic, and full of fun,\nSaved right here for my favorite one.'
      }
    ];

    const MOONLIT_MEMORY = {
      tag: 'Under The Moon',
      title: 'Just The Way You Are',
      src: encodeURI('Image/beautiful picture.webp'),
      pos: 'center 45%',
      desc: 'Shine like a star. Glow like the moon.\nStay just the way you are — don’t change yourself for anyone.'
    };

    const meetsGrid = document.getElementById('meets-grid');
    const memoriesGrid = document.getElementById('memories-grid');
    const memGrid = document.getElementById('mem-grid');
    const favoritesGrid = document.getElementById('favorites-grid');
    const moonlitMedia = document.getElementById('moonlit-media');
    const moonlitViewBtn = document.getElementById('moonlit-view-btn');
    const galleryModal = document.getElementById('gallery-modal');
    const galleryModalMedia = document.getElementById('gallery-modal-media');
    const galleryModalTag = document.getElementById('gallery-modal-tag');
    const galleryModalTitle = document.getElementById('gallery-modal-title');
    const galleryModalDesc = document.getElementById('gallery-modal-desc');
    const galleryModalClose = document.getElementById('gallery-modal-close');

    function openMemoryModal(mem) {
      const imgSrc = mem.customSrc || mem.src;
      const altText = mem.title || mem.alt || 'Memory';
      galleryModalMedia.innerHTML = `<img src="${imgSrc}" alt="${altText}" style="object-position:${mem.pos || 'center 24%'}; object-fit:contain; background:#070104;" />`;
      const captionWrap = galleryModal.querySelector('.modal-caption-wrap');
      if (mem.photoOnly) {
        captionWrap.hidden = true;
      } else {
        captionWrap.hidden = false;
        galleryModalTag.textContent = mem.tag || '';
        galleryModalTitle.textContent = mem.title || '';
        galleryModalDesc.textContent = mem.featuredQuote ? `${mem.featuredQuote} — ${mem.desc}` : (mem.desc || '');
      }
      galleryModal.hidden = false;
    }

    function createPhotoOnlyCard(mem) {
      const card = document.createElement('article');
      card.className = 'memory-card is-photo-only' + (mem.isLandscape ? ' is-landscape-card' : '');

      const media = document.createElement('div');
      media.className = 'memory-media' + (mem.isLandscape ? ' is-landscape' : '');
      media.innerHTML = `<img src="${mem.src}" alt="${mem.alt}" loading="lazy" style="object-position:${mem.pos || 'center 24%'}" />`;
      media.addEventListener('click', function () {
        openMemoryModal(Object.assign({ photoOnly: true }, mem));
      });

      card.appendChild(media);
      return card;
    }

    function createGalleryCard(mem, keyPrefix, index, allowReplace) {
      const card = document.createElement('article');
      card.className = 'memory-card'
        + (mem.featuredQuote ? ' is-featured-quote' : '')
        + (mem.isLandscape ? ' is-landscape-card' : '');

      const media = document.createElement('div');
      media.className = 'memory-media' + (mem.isLandscape ? ' is-landscape' : '');
      const quoteOverlay = mem.featuredQuote
        ? `<div class="memory-quote-badge">${mem.featuredQuote}</div>`
        : '';
      media.innerHTML = `<img src="${mem.src}" alt="${mem.title}" loading="lazy" style="object-position:${mem.pos || 'center 24%'}" /><span class="memory-tag">${mem.tag}</span>${quoteOverlay}`;
      media.addEventListener('click', function () {
        openMemoryModal(mem);
      });

      const body = document.createElement('div');
      body.className = 'memory-body';
      body.innerHTML = `<h3>${mem.title}</h3><p>${mem.desc}</p>`;

      const actions = document.createElement('div');
      actions.className = 'memory-actions';

      if (allowReplace) {
        const inputId = `${keyPrefix}-upload-${index}`;
        const label = document.createElement('label');
        label.className = 'upload-photo-label';
        label.setAttribute('for', inputId);
        label.textContent = 'Swap Photo';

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
            media.innerHTML = `<img src="${mem.customSrc}" alt="${mem.title}" style="object-position:${mem.pos || 'center 24%'}" /><span class="memory-tag">${mem.tag}</span>${quoteOverlay}`;
          };
          reader.readAsDataURL(file);
        });

        actions.appendChild(label);
        actions.appendChild(input);
      }

      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'view-memory-btn';
      viewBtn.textContent = 'View Frame →';
      viewBtn.addEventListener('click', function () {
        openMemoryModal(mem);
      });

      actions.appendChild(viewBtn);
      body.appendChild(actions);

      card.appendChild(media);
      card.appendChild(body);
      return card;
    }

    if (meetsGrid) {
      MEETS.forEach(function (mem, index) {
        meetsGrid.appendChild(createGalleryCard(mem, 'meet', index, true));
      });
    }
    if (memoriesGrid) {
      MEMORIES_GROUP.forEach(function (mem, index) {
        memoriesGrid.appendChild(createGalleryCard(mem, 'memories', index, true));
      });
    }
    if (memGrid) {
      MEM_GROUP.forEach(function (mem) {
        memGrid.appendChild(createPhotoOnlyCard(mem));
      });
    }

    // Mount family-safe personal_iv photos
    mountPhotoOnlyGroup('personal-grace-grid', PERSONAL_GRACE);
    mountPhotoOnlyGroup('personal-nature-grid', PERSONAL_NATURE);
    mountPhotoOnlyGroup('personal-lights-grid', PERSONAL_LIGHTS);
    mountPhotoOnlyGroup('personal-family-grid', PERSONAL_FAMILY);
    mountPhotoOnlyGroup('personal-candid-grid', PERSONAL_CANDID);

    if (favoritesGrid) {
      FAVORITES.forEach(function (mem, index) {
        favoritesGrid.appendChild(createGalleryCard(mem, 'fav', index, false));
      });
    }

    if (moonlitMedia) {
      moonlitMedia.addEventListener('click', function () { openMemoryModal(MOONLIT_MEMORY); });
      moonlitMedia.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openMemoryModal(MOONLIT_MEMORY);
        }
      });
    }
    if (moonlitViewBtn) {
      moonlitViewBtn.addEventListener('click', function () { openMemoryModal(MOONLIT_MEMORY); });
    }

    galleryModalClose.addEventListener('click', function () {
      galleryModal.hidden = true;
    });
    galleryModal.addEventListener('click', function (e) {
      if (e.target === galleryModal) galleryModal.hidden = true;
    });

    // =========================================================
    // DUAL-SONG AUDIO ENGINE (40s Birthday Song -> 2nd Song)
    // =========================================================
    const BIRTHDAY_LIMIT_SEC = 40;
    const BASE_VOLUME = 0.85;
    const DUCKED_VOLUME = 0.14;

    const audioBirthday = document.getElementById('audio-birthday');
    const audioRomantic = document.getElementById('audio-romantic');
    const musicPill = document.getElementById('music-player-pill');
    const musicToggleBtn = document.getElementById('music-toggle-btn');
    const musicNextBtn = document.getElementById('music-next-btn');
    const musicBars = document.getElementById('music-bars');
    const musicPlayGlyph = document.getElementById('music-play-glyph');
    const musicTrackName = document.getElementById('music-track-name');
    const musicTrackStatus = document.getElementById('music-track-status');

    let activeTrack = 1; // 1 = Happy Birthday (40s), 2 = Dil Diyan Gallan
    let isSwitchingTrack = false;
    let isVideoDucked = false;
    let userPausedMusic = false;
    let audioUnlocked = false;

    function formatTime(sec) {
      const s = Math.max(0, Math.floor(sec || 0));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${m}:${r < 10 ? '0' : ''}${r}`;
    }

    function targetVolume() {
      return isVideoDucked ? DUCKED_VOLUME : BASE_VOLUME;
    }

    function getActiveAudio() {
      return activeTrack === 1 ? audioBirthday : audioRomantic;
    }

    function updateMusicUI(isPlaying, statusOverride) {
      if (!musicPill) return;
      musicBars.hidden = !isPlaying;
      musicPlayGlyph.hidden = isPlaying;

      if (activeTrack === 1) {
        musicTrackName.textContent = 'Happy Birthday — Diljit Dosanjh';
        const cur = formatTime(audioBirthday.currentTime);
        musicTrackStatus.textContent = statusOverride || `${cur} / 0:40 • Birthday Song`;
      } else {
        musicTrackName.textContent = 'Dil Diyan Gallan';
        musicTrackStatus.textContent = statusOverride || (isPlaying ? 'Now Playing • Forever Yours' : 'Paused');
      }
    }

    function fadeVolume(audioEl, toVol, durationMs, onDone) {
      const fromVol = audioEl.volume;
      const start = performance.now();
      function step(now) {
        const t = Math.min(1, (now - start) / durationMs);
        audioEl.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * t));
        if (t < 1) {
          requestAnimationFrame(step);
        } else if (onDone) {
          onDone();
        }
      }
      requestAnimationFrame(step);
    }

    function switchToRomanticSong() {
      if (isSwitchingTrack || activeTrack === 2) return;
      isSwitchingTrack = true;
      activeTrack = 2;

      if (!audioBirthday.paused) {
        fadeVolume(audioBirthday, 0, 900, function () {
          audioBirthday.pause();
          if (audioBirthday.currentTime > 0.05) audioBirthday.currentTime = 0;
          isSwitchingTrack = false;
        });
      } else {
        audioBirthday.pause();
        if (audioBirthday.currentTime > 0.05) audioBirthday.currentTime = 0;
        isSwitchingTrack = false;
      }

      if (audioRomantic.currentTime > 0.05) audioRomantic.currentTime = 0;
      audioRomantic.volume = 0.02;
      const p = audioRomantic.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          musicPill.classList.remove('needs-gesture');
          fadeVolume(audioRomantic, targetVolume(), 1400);
          updateMusicUI(true);
        }).catch(function () {
          updateMusicUI(false, 'Tap play for Dil Diyan Gallan');
        });
      } else {
        fadeVolume(audioRomantic, targetVolume(), 1400);
        updateMusicUI(true);
      }
    }

    function switchToBirthdaySong() {
      isSwitchingTrack = false;
      activeTrack = 1;
      audioRomantic.pause();
      audioRomantic.currentTime = 0;
      audioBirthday.currentTime = 0;
      audioBirthday.volume = targetVolume();
      audioBirthday.play().then(function () {
        musicPill.classList.remove('needs-gesture');
        updateMusicUI(true);
      }).catch(function () {
        updateMusicUI(false, 'Tap play to start');
      });
    }

    function tryStartAudio() {
      if (userPausedMusic || audioUnlocked) return;
      const el = getActiveAudio();
      el.volume = targetVolume();
      if (!el.paused) {
        audioUnlocked = true;
        musicPill.classList.remove('needs-gesture');
        updateMusicUI(true);
        removeGestureUnlockers();
        return;
      }
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(function () {
          audioUnlocked = true;
          musicPill.classList.remove('needs-gesture');
          updateMusicUI(true);
          removeGestureUnlockers();
        }).catch(function () {
          // Browser blocked unmuted autoplay until first user gesture
          musicPill.classList.add('needs-gesture');
          updateMusicUI(false, 'Tap anywhere to start music');
        });
      }
    }

    function onFirstGesture(e) {
      if (e.target && (e.target.closest('#open-surprise-btn') || e.target.closest('#music-toggle-btn') || e.target.closest('#proposal-video') || e.target.closest('#proposal-play-overlay'))) {
        return;
      }
      tryStartAudio();
    }

    function removeGestureUnlockers() {
      document.removeEventListener('pointerdown', onFirstGesture, true);
      document.removeEventListener('touchstart', onFirstGesture, true);
      document.removeEventListener('click', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
    }

    if (audioBirthday && audioRomantic) {
      audioBirthday.volume = BASE_VOLUME;
      audioRomantic.volume = BASE_VOLUME;

      // Monitor exact 40-second playback mark on the birthday song (plus gentle interval backup)
      function checkBirthdayCutoff() {
        if (activeTrack !== 1) return;
        updateMusicUI(!audioBirthday.paused);
        if (audioBirthday.currentTime >= BIRTHDAY_LIMIT_SEC) {
          switchToRomanticSong();
        }
      }
      audioBirthday.addEventListener('timeupdate', checkBirthdayCutoff);
      setInterval(function () {
        if (activeTrack === 1 && !audioBirthday.paused) {
          checkBirthdayCutoff();
        }
      }, 250);

      // Fallback if birthday track ends before 40s
      audioBirthday.addEventListener('ended', function () {
        if (activeTrack === 1) switchToRomanticSong();
      });

      audioRomantic.addEventListener('play', function () {
        if (activeTrack === 2) updateMusicUI(true);
      });
      audioRomantic.addEventListener('pause', function () {
        if (activeTrack === 2 && !isSwitchingTrack) updateMusicUI(false);
      });
      audioBirthday.addEventListener('pause', function () {
        if (activeTrack === 1 && !isSwitchingTrack) updateMusicUI(false);
      });

      // Attempt instant autoplay on load, canplay & full load, with seamless first-gesture fallback
      tryStartAudio();
      audioBirthday.addEventListener('canplay', tryStartAudio, { once: true });
      window.addEventListener('load', tryStartAudio, { once: true });
      document.addEventListener('pointerdown', onFirstGesture, true);
      document.addEventListener('touchstart', onFirstGesture, true);
      document.addEventListener('click', onFirstGesture, true);
      document.addEventListener('keydown', onFirstGesture, true);

      musicToggleBtn.addEventListener('click', function () {
        const el = getActiveAudio();
        if (el.paused) {
          userPausedMusic = false;
          audioUnlocked = true;
          el.volume = targetVolume();
          el.play().then(function () {
            musicPill.classList.remove('needs-gesture');
            removeGestureUnlockers();
            updateMusicUI(true);
          }).catch(function () {});
        } else {
          userPausedMusic = true;
          el.pause();
          updateMusicUI(false, 'Paused');
        }
      });

      musicNextBtn.addEventListener('click', function () {
        userPausedMusic = false;
        audioUnlocked = true;
        removeGestureUnlockers();
        if (activeTrack === 1) {
          switchToRomanticSong();
        } else {
          switchToBirthdaySong();
        }
      });
    }

    // =========================================================
    // PROPOSAL LIVE TIMER (Since 14 November 2026, 11:30 PM IST)
    // =========================================================
    const PROPOSAL_TIMESTAMP = new Date('2026-11-14T23:30:00+05:30').getTime();
    const timerDaysEl = document.getElementById('timer-days');
    const timerHoursEl = document.getElementById('timer-hours');
    const timerMinutesEl = document.getElementById('timer-minutes');
    const timerSecondsEl = document.getElementById('timer-seconds');

    function pad2(n) {
      return n < 10 ? '0' + n : String(n);
    }

    function updateProposalTimer() {
      if (!timerDaysEl || !timerHoursEl || !timerMinutesEl || !timerSecondsEl) return;
      const diffMs = Math.max(0, Date.now() - PROPOSAL_TIMESTAMP);
      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      timerDaysEl.textContent = pad2(days);
      timerHoursEl.textContent = pad2(hours);
      timerMinutesEl.textContent = pad2(minutes);
      timerSecondsEl.textContent = pad2(seconds);
    }

    updateProposalTimer();
    setInterval(updateProposalTimer, 1000);

    // =========================================================
    // PERSONAL VIDEO REELS (with mutual pause & music ducking)
    // =========================================================
    const herVideosGrid = document.getElementById('her-videos-grid');
    const herVideosLandscapeGrid = document.getElementById('her-videos-landscape-grid');
    const allMediaVideos = [];

    function pauseOtherVideos(currentVideo) {
      allMediaVideos.forEach(function (v) {
        if (v !== currentVideo && !v.paused) v.pause();
      });
    }

    function updateGlobalVideoDucking() {
      const anyPlaying = allMediaVideos.some(function (v) { return !v.paused && !v.ended; });
      isVideoDucked = anyPlaying;
      const el = getActiveAudio();
      if (el && !el.paused) {
        fadeVolume(el, anyPlaying ? DUCKED_VOLUME : BASE_VOLUME, anyPlaying ? 400 : 650);
      }
    }

    if (herVideosGrid) {
      PERSONAL_VIDEOS.forEach(function (item, idx) {
        const card = document.createElement('div');
        card.className = 'personal-video-card' + (item.rotate ? ' is-rotated-landscape' : '');

        const video = document.createElement('video');
        video.src = PERSONAL_BASE + item.file;
        video.playsInline = true;
        // Native controls only on unrotated videos so controls stay upright
        video.controls = !item.rotate;
        video.preload = 'metadata';
        video.setAttribute('aria-label', `Minakshi joyful moment video ${idx + 1}`);
        allMediaVideos.push(video);

        const overlay = document.createElement('button');
        overlay.type = 'button';
        overlay.className = 'personal-video-overlay';
        overlay.setAttribute('aria-label', `Play video ${idx + 1}`);
        overlay.innerHTML = `<span class="personal-video-play"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg></span>`;

        overlay.addEventListener('click', function () {
          overlay.classList.add('is-hidden');
          video.play().catch(function () {});
        });

        if (item.rotate) {
          // Click upright landscape video frame to pause/resume cleanly
          card.addEventListener('click', function (e) {
            if (e.target.closest('.personal-video-overlay')) return;
            if (video.paused) {
              video.play().catch(function () {});
            } else {
              video.pause();
            }
          });
        }

        video.addEventListener('play', function () {
          overlay.classList.add('is-hidden');
          pauseOtherVideos(video);
          updateGlobalVideoDucking();
        });
        video.addEventListener('pause', function () {
          if (item.rotate) overlay.classList.remove('is-hidden');
          updateGlobalVideoDucking();
        });
        video.addEventListener('ended', function () {
          overlay.classList.remove('is-hidden');
          updateGlobalVideoDucking();
        });

        card.appendChild(video);
        card.appendChild(overlay);
        if (item.rotate && herVideosLandscapeGrid) {
          herVideosLandscapeGrid.appendChild(card);
        } else {
          herVideosGrid.appendChild(card);
        }
      });
    }

    // =========================================================
    // PROPOSAL VIDEO CINEMA (with smooth music ducking)
    // =========================================================
    const proposalVideo = document.getElementById('proposal-video');
    const proposalPlayOverlay = document.getElementById('proposal-play-overlay');

    if (proposalVideo && proposalPlayOverlay) {
      allMediaVideos.push(proposalVideo);
      proposalPlayOverlay.addEventListener('click', function () {
        proposalPlayOverlay.classList.add('is-hidden');
        proposalVideo.play().catch(function () {});
      });

      proposalVideo.addEventListener('play', function () {
        proposalPlayOverlay.classList.add('is-hidden');
        pauseOtherVideos(proposalVideo);
        updateGlobalVideoDucking();
      });

      proposalVideo.addEventListener('pause', updateGlobalVideoDucking);
      proposalVideo.addEventListener('ended', function () {
        proposalPlayOverlay.classList.remove('is-hidden');
        updateGlobalVideoDucking();
      });
    }

    // =========================================================
    // INTERACTIVE HEART SECTION
    // =========================================================
    const heartBtn = document.getElementById('interactive-heart-btn');
    const heartCountEl = document.getElementById('heart-count');
    const heartQuoteEl = document.getElementById('heart-whisper-quote');
    const heartLangBadge = document.getElementById('heart-lang-badge');
    const heartBurstContainer = document.getElementById('heart-burst-container');

    const LOVE_NOTES = [
      '“Playful, fearless, honest, and sweet,\nYou make every heartbeat skip a beat.”',
      '“You laugh out loud and speak your mind,\nA rare kind of magic, one of a kind.”',
      '“Non-stop fun with the prettiest grace,\nYou bring instant sunshine to every place.”',
      '“Cute little chaos, endlessly bright,\nYou turn every dull day into pure light.”',
      '“Happy Birthday, Minakshi — stay joyful and free,\nMay you keep smiling eternally.”',
      '“No filter, no fear, just heart through and through,\nThe best part of life is simply you.”'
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
        if (codeModal) codeModal.hidden = true;
      }
    });
  });
})();
