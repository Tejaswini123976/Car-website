(function () {
  'use strict';

  const cfg = window.NOCTIS_CONFIG;
  if (!cfg) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const lerp = (a, b, t) => a + (b - a) * t;

  function padNum(n, width) {
    return String(n).padStart(width, '0');
  }

  function isMobileViewport() {
    return window.innerWidth < cfg.mobileBreakpoint;
  }

  function getFrameUrl(seqCfg, index, mobile) {
    const base = mobile ? seqCfg.mobilePath : seqCfg.path;
    return `${base}${padNum(index + 1, seqCfg.pad)}${seqCfg.ext}`;
  }

  // DOM References
  const preloader = document.getElementById('preloader');
  const preloaderLine = document.getElementById('preloader-line');
  const preloaderCounter = document.getElementById('preloader-counter');
  const siteNav = document.getElementById('site-nav');

  const heroSection = document.getElementById('hero');
  const heroCanvas = document.getElementById('hero-canvas');
  const heroCtx = heroCanvas.getContext('2d', { alpha: false });
  const heroProgressBar = document.getElementById('hero-progress-bar');
  const heroChapters = Array.from(document.querySelectorAll('.hero-chapter'));
  const hudChapterEl = document.getElementById('hud-chapter');
  const hudSpeedEl = document.getElementById('hud-speed');
  const hudDistanceEl = document.getElementById('hud-distance');

  const statementSection = document.getElementById('statement');
  const statementText = document.getElementById('statement-text');

  const dismantleSection = document.getElementById('dismantle');
  const dismantleCanvas = document.getElementById('dismantle-canvas');
  const dismantleCtx = dismantleCanvas.getContext('2d', { alpha: false });
  const dismantleProgressBar = document.getElementById('dismantle-progress-bar');
  const dismantleSvg = document.getElementById('dismantle-svg');
  const dismantleNodes = document.getElementById('dismantle-nodes');

  const lineupAccordion = document.getElementById('lineup-accordion');

  const reserveTrigger = document.getElementById('reserve-trigger');
  const reservePanel = document.getElementById('reserve-panel');
  const reserveForm = document.getElementById('reserve-form');
  const reserveModel = document.getElementById('reserve-model');
  const reserveFinish = document.getElementById('reserve-finish');
  const reserveEmail = document.getElementById('reserve-email');
  const reserveStatus = document.getElementById('reserve-status');

  // State
  const state = {
    mobileFrames: isMobileViewport(),
    heroCount: cfg.frames.hero.count,
    dismantleCount: cfg.frames.dismantle.count,
    heroFrames: [],
    dismantleFrames: [],
    heroCurrent: 0,
    heroTarget: 0,
    heroLastDrawn: -1,
    dismantleCurrent: 0,
    dismantleTarget: 0,
    dismantleLastDrawn: -1,
    dismantleLastRect: null,
    heroProgress: 0,
    dismantleProgress: 0,
    statementWords: [],
    selectedSwatches: {},
    openModelId: cfg.lineup.defaultOpenId
  };

  // Apply configured heights to pinned sections (when motion is allowed)
  if (!prefersReducedMotion) {
    heroSection.style.height = `${cfg.scroll.heroHeightVh}vh`;
    dismantleSection.style.height = `${cfg.scroll.dismantleHeightVh}vh`;
  }

  // ------------------------------------------------------------
  // 1. STATEMENT WORD SPLIT
  // ------------------------------------------------------------
  function initStatementWords() {
    if (!statementText) return;
    const raw = statementText.textContent.trim();
    const words = raw.split(/\s+/);
    statementText.textContent = '';
    state.statementWords = words.map((word, idx) => {
      const span = document.createElement('span');
      span.className = 'statement-word';
      span.textContent = idx < words.length - 1 ? `${word}\u00A0` : word;
      statementText.appendChild(span);
      return span;
    });
  }

  function updateStatementWords() {
    if (prefersReducedMotion || !state.statementWords.length) return;
    const rect = statementSection.getBoundingClientRect();
    const vh = window.innerHeight;
    // Progress spans from when section enters bottom (0.85*vh) to when it centers/passes upper third
    const raw = (vh * 0.85 - rect.top) / (vh * 0.72);
    const p = clamp(raw, 0, 1);
    const total = state.statementWords.length;

    for (let i = 0; i < total; i++) {
      const start = (i / total) * 0.78;
      const end = start + 0.22;
      const wordP = clamp((p - start) / (end - start), 0, 1);
      state.statementWords[i].style.opacity = (0.15 + wordP * 0.85).toFixed(3);
    }
  }

  // ------------------------------------------------------------
  // 2. FILM GRAIN OVERLAY
  // ------------------------------------------------------------
  function initGrain() {
    if (prefersReducedMotion) return;
    const grainCanvas = document.getElementById('grain-canvas');
    if (!grainCanvas) return;
    const gCtx = grainCanvas.getContext('2d');
    const tileSize = cfg.grain.size;

    const tile = document.createElement('canvas');
    tile.width = tileSize;
    tile.height = tileSize;
    const tCtx = tile.getContext('2d');
    const imgData = tCtx.createImageData(tileSize, tileSize);
    const data = imgData.data;

    for (let i = 0; i < data.length; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    tCtx.putImageData(imgData, 0, 0);

    let pattern = null;
    function resizeGrain() {
      grainCanvas.width = window.innerWidth;
      grainCanvas.height = window.innerHeight;
      pattern = gCtx.createPattern(tile, 'repeat');
    }

    function tickGrain() {
      if (!pattern) return;
      const ox = Math.floor(Math.random() * tileSize);
      const oy = Math.floor(Math.random() * tileSize);
      gCtx.save();
      gCtx.clearRect(0, 0, grainCanvas.width, grainCanvas.height);
      gCtx.translate(-ox, -oy);
      gCtx.fillStyle = pattern;
      gCtx.fillRect(ox, oy, grainCanvas.width + tileSize, grainCanvas.height + tileSize);
      gCtx.restore();
    }

    resizeGrain();
    tickGrain();
    window.addEventListener('resize', resizeGrain, { passive: true });
    window.setInterval(tickGrain, Math.round(1000 / cfg.grain.fps));
  }

  // ------------------------------------------------------------
  // 3. CUSTOM HEADLIGHT CURSOR
  // ------------------------------------------------------------
  const cursorState = {
    active: hasFinePointer && !prefersReducedMotion,
    el: document.getElementById('cursor'),
    labelEl: document.getElementById('cursor-label'),
    mouseX: -200,
    mouseY: -200,
    x: -200,
    y: -200,
    visible: false,
    pressTimer: 0
  };

  function initCursor() {
    if (!cursorState.active || !cursorState.el) return;
    document.documentElement.classList.add('has-custom-cursor');
    cursorState.el.classList.add('is-enabled');

    window.addEventListener(
      'mousemove',
      (e) => {
        cursorState.mouseX = e.clientX;
        cursorState.mouseY = e.clientY;
        if (!cursorState.visible) {
          cursorState.x = e.clientX;
          cursorState.y = e.clientY;
          cursorState.visible = true;
        }
        updateCursorTarget(e.target);
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      cursorState.visible = false;
      cursorState.el.style.transform = 'translate3d(-200px, -200px, 0)';
    });

    window.addEventListener('mousedown', () => {
      cursorState.el.classList.add('is-pressed');
      window.clearTimeout(cursorState.pressTimer);
      cursorState.pressTimer = window.setTimeout(() => {
        cursorState.el.classList.remove('is-pressed');
      }, cfg.cursor.pressFlashMs);
    });
  }

  function updateCursorTarget(target) {
    if (!cursorState.active || !target) return;
    const interactive = target.closest('a, button, select, input, [data-cursor-label]');
    if (!interactive) {
      cursorState.el.classList.remove('is-hovering');
      cursorState.labelEl.textContent = '';
      return;
    }

    let label = interactive.getAttribute('data-cursor-label') || 'VIEW';
    const slide = interactive.closest('.lineup-slide');
    if (slide) {
      if (interactive.classList.contains('lineup-swatch')) {
        label = 'FINISH';
      } else if (slide.classList.contains('is-open')) {
        label = 'CONFIGURE';
      } else {
        label = 'OPEN';
      }
    }

    cursorState.labelEl.textContent = label;
    cursorState.el.classList.add('is-hovering');
  }

  function updateCursorPosition() {
    if (!cursorState.active || !cursorState.visible) return;
    const t = cfg.cursor.lerpFactor;
    cursorState.x = lerp(cursorState.x, cursorState.mouseX, t);
    cursorState.y = lerp(cursorState.y, cursorState.mouseY, t);
    cursorState.el.style.transform = `translate3d(${cursorState.x.toFixed(2)}px, ${cursorState.y.toFixed(2)}px, 0)`;
  }

  // ------------------------------------------------------------
  // 4. NAV HIDE / SHOW ON SCROLL
  // ------------------------------------------------------------
  function initNav() {
    if (!siteNav) return;
    let lastY = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        if (y < 48) {
          siteNav.classList.remove('is-hidden');
        } else if (y > lastY + 6) {
          siteNav.classList.add('is-hidden');
        } else if (y < lastY - 6) {
          siteNav.classList.remove('is-hidden');
        }
        lastY = y;
      },
      { passive: true }
    );
  }

  // ------------------------------------------------------------
  // 5. INTERSECTION OBSERVER REVEALS
  // ------------------------------------------------------------
  function initObservers() {
    const revealTargets = document.querySelectorAll('[data-observe-reveal]');
    if (prefersReducedMotion) {
      revealTargets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    revealTargets.forEach((el) => obs.observe(el));
  }

  // ------------------------------------------------------------
  // 6. CANVAS SIZING & RENDERING
  // ------------------------------------------------------------
  function sizeCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.scroll.maxDpr);
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const pw = Math.max(1, Math.round(w * dpr));
    const ph = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
  }

  function drawFrame(canvas, ctx, img) {
    sizeCanvas(canvas);
    const cw = canvas.width;
    const ch = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.scroll.maxDpr);

    ctx.fillStyle = '#07080A';
    ctx.fillRect(0, 0, cw, ch);

    if (!img || !img.naturalWidth) return null;

    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const isPortrait = ch > cw;
    const scale = isPortrait ? Math.min(cw / iw, ch / ih) : Math.max(cw / iw, ch / ih);

    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.drawImage(img, dx, dy, dw, dh);

    return {
      x: dx / dpr,
      y: dy / dpr,
      width: dw / dpr,
      height: dh / dpr
    };
  }

  function createFrameSlots(count) {
    const arr = new Array(count);
    for (let i = 0; i < count; i++) {
      arr[i] = { img: null, loaded: false, loading: false };
    }
    return arr;
  }

  function loadSingleFrame(slots, seqCfg, index, mobile) {
    const slot = slots[index];
    if (!slot || slot.loaded || slot.loading) return Promise.resolve(slot);
    slot.loading = true;

    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const done = () => {
          slot.img = img;
          slot.loaded = true;
          slot.loading = false;
          resolve(slot);
        };
        if (typeof img.decode === 'function') {
          img.decode().then(done).catch(done);
        } else {
          done();
        }
      };
      img.onerror = () => {
        slot.loading = false;
        resolve(slot);
      };
      img.src = getFrameUrl(seqCfg, index, mobile);
    });
  }

  function getNearestLoadedFrame(slots, targetIdx) {
    if (!slots.length) return -1;
    const idx = clamp(targetIdx, 0, slots.length - 1);
    if (slots[idx] && slots[idx].loaded) return idx;
    for (let offset = 1; offset < slots.length; offset++) {
      const right = idx + offset;
      if (right < slots.length && slots[right] && slots[right].loaded) return right;
      const left = idx - offset;
      if (left >= 0 && slots[left] && slots[left].loaded) return left;
    }
    return -1;
  }

  // ------------------------------------------------------------
  // 7. DISMANTLE CALLOUTS
  // ------------------------------------------------------------
  const calloutEls = [];

  function initDismantleCallouts() {
    if (!dismantleSvg || !dismantleNodes) return;
    const ns = 'http://www.w3.org/2000/svg';
    dismantleSvg.innerHTML = '';
    dismantleNodes.innerHTML = '';
    calloutEls.length = 0;

    cfg.dismantleCallouts.items.forEach((item) => {
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('class', 'dismantle-svg__line');
      dismantleSvg.appendChild(line);

      const dot = document.createElement('div');
      dot.className = 'dismantle-dot';
      dot.setAttribute('aria-hidden', 'true');
      dismantleNodes.appendChild(dot);

      const box = document.createElement('div');
      box.className = `dismantle-callout ${item.align === 'right' ? 'dismantle-callout--right' : ''}`;
      box.innerHTML = `
        <div class="dismantle-callout__label mono">${item.label}</div>
        <p class="dismantle-callout__text">${item.text}</p>
      `;
      dismantleNodes.appendChild(box);

      calloutEls.push({ item, line, dot, box });
    });
  }

  function positionDismantleCallouts(rect) {
    if (!rect || prefersReducedMotion) return;
    const sw = dismantleCanvas.clientWidth || window.innerWidth;
    const sh = dismantleCanvas.clientHeight || window.innerHeight;

    calloutEls.forEach(({ item, line, dot, box }) => {
      const dx = clamp(rect.x + (item.dotX / 100) * rect.width, 16, sw - 16);
      const dy = clamp(rect.y + (item.dotY / 100) * rect.height, 16, sh - 16);

      const lx = clamp(rect.x + (item.labelX / 100) * rect.width, item.align === 'right' ? 160 : 24, item.align === 'right' ? sw - 24 : sw - 170);
      const ly = clamp(rect.y + (item.labelY / 100) * rect.height, 96, sh - 72);

      dot.style.left = `${dx.toFixed(1)}px`;
      dot.style.top = `${dy.toFixed(1)}px`;

      box.style.left = `${lx.toFixed(1)}px`;
      box.style.top = `${ly.toFixed(1)}px`;

      line.setAttribute('x1', dx.toFixed(1));
      line.setAttribute('y1', dy.toFixed(1));
      line.setAttribute('x2', lx.toFixed(1));
      line.setAttribute('y2', (ly + 6).toFixed(1));
    });
  }

  function updateDismantleCalloutsVisibility(progress) {
    if (prefersReducedMotion) return;
    const { revealStart, revealStep } = cfg.dismantleCallouts;
    calloutEls.forEach(({ line, dot, box }, idx) => {
      const show = progress >= revealStart + idx * revealStep;
      line.classList.toggle('is-visible', show);
      dot.classList.toggle('is-visible', show);
      box.classList.toggle('is-visible', show);
    });
  }

  // ------------------------------------------------------------
  // 8. PRELOADER & SEQUENTIAL LOADING
  // ------------------------------------------------------------
  async function loadBatch(slots, seqCfg, indices, mobile, onStep) {
    const concurrency = 6;
    let cursor = 0;

    async function worker() {
      while (cursor < indices.length) {
        const i = indices[cursor++];
        await loadSingleFrame(slots, seqCfg, i, mobile);
        if (onStep) onStep(i);
      }
    }

    const workers = [];
    for (let w = 0; w < concurrency; w++) workers.push(worker());
    await Promise.all(workers);
  }

  function finishPreloader() {
    if (!preloader) return;
    preloaderLine.style.transform = 'scaleX(1)';
    preloaderCounter.textContent = '100';
    preloader.classList.add('is-exiting');

    window.setTimeout(() => {
      preloader.classList.add('is-done');
      window.setTimeout(() => {
        preloader.setAttribute('hidden', '');
      }, 720);
    }, 180);
  }

  async function startPreloading() {
    const mobile = state.mobileFrames;
    state.heroFrames = createFrameSlots(state.heroCount);
    state.dismantleFrames = createFrameSlots(state.dismantleCount);

    const firstCount = Math.min(cfg.frames.hero.preloadFirst, state.heroCount);
    const firstIndices = Array.from({ length: firstCount }, (_, i) => i);
    let doneCount = 0;

    await loadBatch(state.heroFrames, cfg.frames.hero, firstIndices, mobile, (idx) => {
      doneCount++;
      const pct = Math.round((doneCount / firstCount) * 100);
      preloaderLine.style.transform = `scaleX(${(doneCount / firstCount).toFixed(3)})`;
      preloaderCounter.textContent = padNum(pct, 3);
      if (idx === 0 && state.heroLastDrawn === -1) {
        drawFrame(heroCanvas, heroCtx, state.heroFrames[0].img);
        state.heroLastDrawn = 0;
      }
    });

    // Draw frame 0 cleanly before revealing
    const initialHero = getNearestLoadedFrame(state.heroFrames, 0);
    if (initialHero >= 0) {
      drawFrame(heroCanvas, heroCtx, state.heroFrames[initialHero].img);
      state.heroLastDrawn = initialHero;
    }

    finishPreloader();

    // Load remaining hero frames, then dismantle frames in background in order
    const restHero = Array.from({ length: state.heroCount - firstCount }, (_, i) => i + firstCount);
    await loadBatch(state.heroFrames, cfg.frames.hero, restHero, mobile, (idx) => {
      if (Math.round(state.heroCurrent) === idx) {
        state.heroLastDrawn = -1; // Force crisp redraw on exact frame arrival
      }
    });

    const allDismantle = Array.from({ length: state.dismantleCount }, (_, i) => i);
    await loadBatch(state.dismantleFrames, cfg.frames.dismantle, allDismantle, mobile, (idx) => {
      if (idx === 0 && state.dismantleLastDrawn === -1) {
        const rect = drawFrame(dismantleCanvas, dismantleCtx, state.dismantleFrames[0].img);
        state.dismantleLastDrawn = 0;
        if (rect) {
          state.dismantleLastRect = rect;
          positionDismantleCallouts(rect);
        }
      } else if (Math.round(state.dismantleCurrent) === idx) {
        state.dismantleLastDrawn = -1;
      }
    });
  }

  // ------------------------------------------------------------
  // 9. SCROLLYTELLING LOOP (SINGLE rAF)
  // ------------------------------------------------------------
  function computeSectionProgress(sectionEl) {
    const rect = sectionEl.getBoundingClientRect();
    const scrollable = Math.max(1, sectionEl.offsetHeight - window.innerHeight);
    return clamp(-rect.top / scrollable, 0, 1);
  }

  function updateHeroOverlays(progress) {
    let activeIdx = 0;
    for (let i = 0; i < cfg.heroChapters.length; i++) {
      const ch = cfg.heroChapters[i];
      if (progress >= ch.start && progress <= ch.end) {
        activeIdx = i;
        break;
      }
      if (progress > ch.end) {
        activeIdx = i;
      }
    }

    // Only display chapter text inside its active window (plus brief grace on 0 and 3)
    heroChapters.forEach((el, idx) => {
      const ch = cfg.heroChapters[idx];
      const inRange = progress >= ch.start && progress <= ch.end;
      el.classList.toggle('is-active', inRange);
      if (inRange) activeIdx = idx;
    });

    if (hudChapterEl) {
      hudChapterEl.textContent = `${padNum(activeIdx + 1, 2)}/04`;
    }
    if (hudSpeedEl) {
      const spd = Math.round(progress * cfg.heroTelemetry.maxSpeedKmh);
      hudSpeedEl.textContent = `${padNum(spd, 3)} KM/H`;
    }
    if (hudDistanceEl) {
      const dst = (progress * cfg.heroTelemetry.maxDistanceKm).toFixed(1);
      hudDistanceEl.textContent = `${dst} KM`;
    }

    // Fade canvas to black over last 5% of hero scroll
    if (progress >= cfg.heroFadeToBlackStart) {
      const fadeP = clamp((progress - cfg.heroFadeToBlackStart) / (1 - cfg.heroFadeToBlackStart), 0, 1);
      heroCanvas.style.opacity = (1 - fadeP).toFixed(3);
    } else if (heroCanvas.style.opacity !== '1') {
      heroCanvas.style.opacity = '1';
    }

    if (heroProgressBar) {
      heroProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
    }
  }

  function animationLoop() {
    // Hero progress & frame scrubbing
    const hp = computeSectionProgress(heroSection);
    if (Math.abs(hp - state.heroProgress) > 0.0002) {
      state.heroProgress = hp;
      updateHeroOverlays(hp);
    }
    state.heroTarget = Math.round(hp * (state.heroCount - 1));
    state.heroCurrent += (state.heroTarget - state.heroCurrent) * cfg.scroll.lerpFactor;
    const heroIdx = Math.round(state.heroCurrent);

    if (heroIdx !== state.heroLastDrawn) {
      const loadedIdx = getNearestLoadedFrame(state.heroFrames, heroIdx);
      if (loadedIdx >= 0) {
        drawFrame(heroCanvas, heroCtx, state.heroFrames[loadedIdx].img);
        state.heroLastDrawn = heroIdx;
      }
    }

    // Dismantle progress & frame scrubbing
    const dp = computeSectionProgress(dismantleSection);
    if (Math.abs(dp - state.dismantleProgress) > 0.0002) {
      state.dismantleProgress = dp;
      if (dismantleProgressBar) {
        dismantleProgressBar.style.transform = `scaleX(${dp.toFixed(4)})`;
      }
      updateDismantleCalloutsVisibility(dp);
    }
    state.dismantleTarget = Math.round(dp * (state.dismantleCount - 1));
    state.dismantleCurrent += (state.dismantleTarget - state.dismantleCurrent) * cfg.scroll.lerpFactor;
    const disIdx = Math.round(state.dismantleCurrent);

    if (disIdx !== state.dismantleLastDrawn) {
      // Prioritize loading the target dismantle frame if user jumped down early
      if (state.dismantleFrames[disIdx] && !state.dismantleFrames[disIdx].loaded && !state.dismantleFrames[disIdx].loading) {
        loadSingleFrame(state.dismantleFrames, cfg.frames.dismantle, disIdx, state.mobileFrames).then(() => {
          state.dismantleLastDrawn = -1;
        });
      }
      const loadedDis = getNearestLoadedFrame(state.dismantleFrames, disIdx);
      if (loadedDis >= 0) {
        const rect = drawFrame(dismantleCanvas, dismantleCtx, state.dismantleFrames[loadedDis].img);
        state.dismantleLastDrawn = disIdx;
        if (rect) {
          state.dismantleLastRect = rect;
          positionDismantleCallouts(rect);
        }
      }
    }

    // Statement word-by-word reveal
    updateStatementWords();

    // Custom cursor lerp
    updateCursorPosition();

    window.requestAnimationFrame(animationLoop);
  }

  // ------------------------------------------------------------
  // 10. REDUCED MOTION STATIC MODE
  // ------------------------------------------------------------
  function initReducedMotionMode() {
    const mobile = state.mobileFrames;
    const heroIndices = [
      0,
      Math.round((state.heroCount - 1) * 0.35),
      Math.round((state.heroCount - 1) * 0.65),
      state.heroCount - 1
    ];

    heroChapters.forEach((chapterEl, i) => {
      const img = document.createElement('img');
      img.className = 'hero-chapter__static-img';
      img.src = getFrameUrl(cfg.frames.hero, heroIndices[i], mobile);
      img.alt = `NOCTIS GT-E chapter ${i + 1}`;
      img.loading = i === 0 ? 'eager' : 'lazy';
      chapterEl.appendChild(img);
    });

    const reducedDismantle = document.querySelector('.reduced-dismantle-frames');
    if (reducedDismantle) {
      const firstImg = document.createElement('img');
      firstImg.src = getFrameUrl(cfg.frames.dismantle, 0, mobile);
      firstImg.alt = 'NOCTIS GT-E fully assembled';
      firstImg.loading = 'lazy';

      const lastImg = document.createElement('img');
      lastImg.src = getFrameUrl(cfg.frames.dismantle, state.dismantleCount - 1, mobile);
      lastImg.alt = 'NOCTIS GT-E dismantled architecture';
      lastImg.loading = 'lazy';

      reducedDismantle.appendChild(firstImg);
      reducedDismantle.appendChild(lastImg);
    }

    initDismantleCallouts();

    // Quick reveal for preloader in reduced motion mode
    preloaderLine.style.transform = 'scaleX(1)';
    preloaderCounter.textContent = '100';
    preloader.classList.add('is-done');
    preloader.setAttribute('hidden', '');
  }

  // ------------------------------------------------------------
  // 11. LINEUP ACCORDION
  // ------------------------------------------------------------
  function initLineup() {
    if (!lineupAccordion) return;
    lineupAccordion.innerHTML = '';

    const models = cfg.lineup.models;
    let hoverTimer = 0;
    const slideRefs = [];

    function openSlide(id) {
      state.openModelId = id;
      slideRefs.forEach(({ model, el, trigger }) => {
        const isOpen = model.id === id;
        el.classList.toggle('is-open', isOpen);
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    }

    models.forEach((model, idx) => {
      state.selectedSwatches[model.id] = model.swatches[0].name;

      const slide = document.createElement('article');
      slide.className = `lineup-slide ${model.id === state.openModelId ? 'is-open' : ''}`;
      slide.dataset.modelId = model.id;

      // Full-slide accessible button (no nested buttons/links inside it)
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'lineup-slide__trigger';
      trigger.setAttribute('aria-expanded', String(model.id === state.openModelId));
      trigger.setAttribute('aria-label', `NOCTIS ${model.name} — ${model.tagline}`);
      trigger.setAttribute('data-cursor-label', model.id === state.openModelId ? 'CONFIGURE' : 'OPEN');

      // Closed state front-light crop image
      const cropImg = document.createElement('img');
      cropImg.className = 'lineup-slide__crop';
      cropImg.src = model.image;
      cropImg.alt = '';
      cropImg.loading = 'lazy';
      cropImg.decoding = 'async';
      cropImg.style.objectPosition = `${model.cropX} ${model.cropY}`;

      // Closed UI (number + rotated 90deg name)
      const closedUi = document.createElement('div');
      closedUi.className = 'lineup-slide__closed-ui';
      closedUi.innerHTML = `
        <span class="lineup-slide__num mono">${model.number}</span>
        <span class="lineup-slide__vertical-name mono">${model.name}</span>
      `;

      // Open state side profile stage
      const openStage = document.createElement('div');
      openStage.className = 'lineup-slide__open-stage';
      const carWrap = document.createElement('div');
      carWrap.className = 'lineup-slide__car-wrap';
      const carImg = document.createElement('img');
      carImg.className = 'lineup-slide__car';
      carImg.src = model.image;
      carImg.alt = model.alt;
      carImg.loading = 'lazy';
      carImg.decoding = 'async';
      carWrap.appendChild(carImg);
      openStage.appendChild(carWrap);

      // Open UI overlay
      const openUi = document.createElement('div');
      openUi.className = 'lineup-slide__open-ui';

      const topBar = document.createElement('div');
      topBar.className = 'lineup-slide__top';
      topBar.innerHTML = `
        <span class="lineup-slide__top-num mono">${model.number}</span>
        <h3 class="display-title lineup-slide__name">${model.name}</h3>
      `;

      const bottomBar = document.createElement('div');
      bottomBar.className = 'lineup-slide__bottom';

      const infoCol = document.createElement('div');
      infoCol.className = 'lineup-slide__info';

      const taglineWrap = document.createElement('div');
      taglineWrap.className = 'lineup-reveal-item';
      const taglineP = document.createElement('p');
      taglineP.className = 'lineup-slide__tagline';
      taglineP.textContent = model.tagline;
      taglineWrap.appendChild(taglineP);

      const specsWrap = document.createElement('div');
      specsWrap.className = 'lineup-reveal-item';
      const specsGrid = document.createElement('div');
      specsGrid.className = 'lineup-slide__specs';
      model.specs.forEach((sp) => {
        const spEl = document.createElement('div');
        spEl.className = 'lineup-spec';
        spEl.innerHTML = `
          <span class="lineup-spec__label mono">${sp.label}</span>
          <span class="lineup-spec__value mono">${sp.value}</span>
        `;
        specsGrid.appendChild(spEl);
      });
      specsWrap.appendChild(specsGrid);

      infoCol.appendChild(taglineWrap);
      infoCol.appendChild(specsWrap);

      const controlsCol = document.createElement('div');
      controlsCol.className = 'lineup-slide__controls lineup-reveal-item';
      const controlsInner = document.createElement('div');
      controlsInner.className = 'lineup-slide__controls';

      const swatchesWrap = document.createElement('div');
      swatchesWrap.className = 'lineup-swatches';
      swatchesWrap.setAttribute('role', 'group');
      swatchesWrap.setAttribute('aria-label', `${model.name} exterior finishes`);

      const swatchButtons = [];
      model.swatches.forEach((sw, swIdx) => {
        const swBtn = document.createElement('button');
        swBtn.type = 'button';
        swBtn.className = `lineup-swatch ${swIdx === 0 ? 'is-selected' : ''}`;
        swBtn.style.backgroundColor = sw.hex;
        swBtn.setAttribute('aria-label', `${sw.name} finish`);
        swBtn.setAttribute('aria-pressed', String(swIdx === 0));
        swBtn.setAttribute('data-cursor-label', 'FINISH');
        swBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          state.selectedSwatches[model.id] = sw.name;
          swatchButtons.forEach((b, bi) => {
            const active = bi === swIdx;
            b.classList.toggle('is-selected', active);
            b.setAttribute('aria-pressed', String(active));
          });
          if (reserveModel && reserveModel.value === model.name && reserveFinish) {
            reserveFinish.value = sw.name;
          }
        });
        swatchButtons.push(swBtn);
        swatchesWrap.appendChild(swBtn);
      });

      const configureLink = document.createElement('a');
      configureLink.href = '#reserve';
      configureLink.className = 'lineup-configure mono';
      configureLink.textContent = 'Configure →';
      configureLink.setAttribute('data-cursor-label', 'CONFIGURE');
      configureLink.addEventListener('click', (e) => {
        e.preventDefault();
        openReserveForModel(model.name, state.selectedSwatches[model.id]);
      });

      controlsInner.appendChild(swatchesWrap);
      controlsInner.appendChild(configureLink);
      controlsCol.appendChild(controlsInner);

      bottomBar.appendChild(infoCol);
      bottomBar.appendChild(controlsCol);

      openUi.appendChild(topBar);
      openUi.appendChild(bottomBar);

      slide.appendChild(cropImg);
      slide.appendChild(closedUi);
      slide.appendChild(openStage);
      slide.appendChild(openUi);
      slide.appendChild(trigger);

      // Debounced hover on desktop
      slide.addEventListener('mouseenter', () => {
        if (!hasFinePointer || isMobileViewport()) return;
        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          openSlide(model.id);
        }, cfg.lineup.hoverDebounceMs);
      });

      slide.addEventListener('mouseleave', () => {
        window.clearTimeout(hoverTimer);
      });

      // Click / tap / focus
      trigger.addEventListener('click', () => {
        if (state.openModelId === model.id && !isMobileViewport()) {
          openReserveForModel(model.name, state.selectedSwatches[model.id]);
        } else {
          openSlide(model.id);
        }
      });

      trigger.addEventListener('focus', () => {
        openSlide(model.id);
      });

      // Arrow keys navigate between slides
      trigger.addEventListener('keydown', (e) => {
        let nextIdx = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          nextIdx = (idx + 1) % slideRefs.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          nextIdx = (idx - 1 + slideRefs.length) % slideRefs.length;
        }
        if (nextIdx >= 0) {
          e.preventDefault();
          openSlide(slideRefs[nextIdx].model.id);
          slideRefs[nextIdx].trigger.focus();
        }
      });

      slideRefs.push({ model, el: slide, trigger });
      lineupAccordion.appendChild(slide);
    });

    // Entrance animation on scroll into view
    if (prefersReducedMotion) {
      lineupAccordion.classList.add('is-in-view', 'is-entered');
    } else {
      const lineupObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              lineupAccordion.classList.add('is-in-view');
              window.setTimeout(() => {
                lineupAccordion.classList.add('is-entered');
              }, 1100);
              lineupObs.unobserve(lineupAccordion);
            }
          });
        },
        { threshold: 0.15 }
      );
      lineupObs.observe(lineupAccordion);
    }
  }

  // ------------------------------------------------------------
  // 12. RESERVE PANEL
  // ------------------------------------------------------------
  function openReserveForModel(modelName, finishName) {
    if (reservePanel && reservePanel.hasAttribute('hidden')) {
      reservePanel.removeAttribute('hidden');
      reserveTrigger.setAttribute('aria-expanded', 'true');
    }
    if (reserveModel && modelName) {
      reserveModel.value = modelName;
    }
    if (reserveFinish && finishName) {
      reserveFinish.value = finishName;
    }
    document.getElementById('reserve').scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    window.setTimeout(() => {
      if (reserveEmail) reserveEmail.focus({ preventScroll: true });
    }, 450);
  }

  function initReserve() {
    if (!reserveTrigger || !reservePanel || !reserveForm) return;

    reserveTrigger.addEventListener('click', () => {
      const isHidden = reservePanel.hasAttribute('hidden');
      if (isHidden) {
        reservePanel.removeAttribute('hidden');
        reserveTrigger.setAttribute('aria-expanded', 'true');
        const activeModel = cfg.lineup.models.find((m) => m.id === state.openModelId);
        if (activeModel) {
          reserveModel.value = activeModel.name;
          reserveFinish.value = state.selectedSwatches[activeModel.id] || activeModel.swatches[0].name;
        }
        reserveEmail.focus();
      } else {
        reservePanel.setAttribute('hidden', '');
        reserveTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    reserveModel.addEventListener('change', () => {
      const match = cfg.lineup.models.find((m) => m.name === reserveModel.value);
      if (match) {
        reserveFinish.value = state.selectedSwatches[match.id] || match.swatches[0].name;
      }
    });

    reserveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = reserveEmail.value.trim();
      if (!email || !email.includes('@')) {
        reserveStatus.textContent = 'ENTER A VALID EMAIL ADDRESS.';
        reserveEmail.focus();
        return;
      }
      reserveStatus.textContent = `ALLOCATION LOGGED — NOCTIS ${reserveModel.value} · ${reserveFinish.value.toUpperCase()}`;
      reserveForm.querySelector('.reserve-submit').textContent = 'LOGGED';
    });
  }

  // ------------------------------------------------------------
  // 13. RESIZE HANDLING
  // ------------------------------------------------------------
  function initResize() {
    let resizeTimer = 0;
    window.addEventListener(
      'resize',
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          const nowMobile = isMobileViewport();
          if (nowMobile !== state.mobileFrames && !prefersReducedMotion) {
            state.mobileFrames = nowMobile;
            // Reload active frames at new breakpoint resolution without blocking UI
            const hIdx = getNearestLoadedFrame(state.heroFrames, Math.round(state.heroCurrent));
            if (hIdx >= 0) {
              state.heroFrames[hIdx].loaded = false;
              loadSingleFrame(state.heroFrames, cfg.frames.hero, hIdx, nowMobile).then(() => {
                state.heroLastDrawn = -1;
              });
            }
          }
          state.heroLastDrawn = -1;
          state.dismantleLastDrawn = -1;
        }, 120);
      },
      { passive: true }
    );
  }

  // ------------------------------------------------------------
  // BOOT
  // ------------------------------------------------------------
  initStatementWords();
  initGrain();
  initCursor();
  initNav();
  initObservers();
  initLineup();
  initReserve();
  initResize();

  if (prefersReducedMotion) {
    initReducedMotionMode();
  } else {
    initDismantleCallouts();
    startPreloading();
    window.requestAnimationFrame(animationLoop);
  }
})();
