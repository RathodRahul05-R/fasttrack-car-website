/**
 * FASTTRACKSCAR CARE - Core Scrollytelling & Interaction Engine
 * Plain vanilla JavaScript only. Zero frameworks, zero libraries.
 */

(function () {
  'use strict';

  // Check reduced motion preference
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    document.body.classList.add('reduced-motion');
  }

  // Mobile detection
  function isMobile() {
    return window.innerWidth < CONFIG.motion.mobileBreakpoint;
  }

  /* ==========================================================================
     1. Film Grain Generator (Fixed, shifting ~8 times/sec, 3-4% opacity)
     ========================================================================== */
  function initFilmGrain() {
    const canvas = document.getElementById('film-grain');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Create offscreen noise tile (128x128)
    const tileSize = 128;
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = tileSize;
    noiseCanvas.height = tileSize;
    const noiseCtx = noiseCanvas.getContext('2d');
    const imgData = noiseCtx.createImageData(tileSize, tileSize);
    const buffer = new Uint32Array(imgData.data.buffer);

    for (let i = 0; i < buffer.length; i++) {
      const v = (Math.random() * 255) | 0;
      buffer[i] = (255 << 24) | (v << 16) | (v << 8) | v;
    }
    noiseCtx.putImageData(imgData, 0, 0);

    function resizeGrain() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeGrain);
    resizeGrain();

    let lastGrainTime = 0;
    const grainInterval = 125; // ~8 times per second

    function renderGrain(timestamp) {
      if (timestamp - lastGrainTime >= grainInterval) {
        lastGrainTime = timestamp;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const pattern = ctx.createPattern(noiseCanvas, 'repeat');
        if (pattern) {
          ctx.save();
          // Shift pattern origin randomly
          ctx.translate((Math.random() * tileSize) | 0, (Math.random() * tileSize) | 0);
          ctx.fillStyle = pattern;
          ctx.fillRect(-tileSize, -tileSize, canvas.width + tileSize * 2, canvas.height + tileSize * 2);
          ctx.restore();
        }
      }
      requestAnimationFrame(renderGrain);
    }
    requestAnimationFrame(renderGrain);
  }

  /* ==========================================================================
     2. Custom Headlight Cursor (Desktop only, pointer: fine)
     ========================================================================== */
  function initCursor() {
    if (!window.matchMedia('(pointer: fine)').matches || prefersReducedMotion) return;

    const cursorEl = document.getElementById('custom-cursor');
    const labelEl = document.getElementById('cursor-label');
    if (!cursorEl || !labelEl) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let currentX = mouseX;
    let currentY = mouseY;
    let isMorphed = false;
    let activeLabel = '';

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    }, { passive: true });

    // Handle mousedown flash
    window.addEventListener('mousedown', () => {
      cursorEl.classList.add('is-active');
      setTimeout(() => {
        cursorEl.classList.remove('is-active');
      }, 120);
    });

    // Custom cursor hover delegates
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('[data-cursor], a, button, .accordion-slide');
      if (target) {
        isMorphed = true;
        cursorEl.classList.add('is-morphed');
        if (target.dataset.cursor) {
          activeLabel = target.dataset.cursor;
        } else if (target.classList.contains('accordion-slide')) {
          activeLabel = target.classList.contains('is-open') ? 'CONFIGURE' : 'OPEN';
        } else if (target.tagName === 'BUTTON' || target.tagName === 'A') {
          activeLabel = 'VIEW';
        }
        labelEl.textContent = activeLabel;
      }
    });

    document.addEventListener('mouseout', (e) => {
      const target = e.target.closest('[data-cursor], a, button, .accordion-slide');
      if (target) {
        const nextTarget = e.relatedTarget ? e.relatedTarget.closest('[data-cursor], a, button, .accordion-slide') : null;
        if (!nextTarget) {
          isMorphed = false;
          cursorEl.classList.remove('is-morphed');
          activeLabel = '';
          labelEl.textContent = '';
        }
      }
    });

    // Cursor Lerp Loop
    function updateCursor() {
      currentX += (mouseX - currentX) * CONFIG.motion.cursorLerp;
      currentY += (mouseY - currentY) * CONFIG.motion.cursorLerp;
      cursorEl.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      requestAnimationFrame(updateCursor);
    }
    requestAnimationFrame(updateCursor);
  }

  /* ==========================================================================
     3. Frame Loading & Preloading Engine
     ========================================================================== */
  const heroImages = [];
  const dismantleImages = [];
  let heroFramesLoaded = 0;
  let dismantleFramesLoaded = 0;

  function getFramePath(type, index) {
    const mobile = isMobile();
    const config = CONFIG.frames[type];
    const template = mobile ? config.mobilePath : config.desktopPath;
    const formattedIndex = String(index).padStart(4, '0');
    return template.replace('{index}', formattedIndex);
  }

  function preloadSingleFrame(type, index, callback) {
    const img = new Image();
    let handled = false;
    function onDone() {
      if (handled) return;
      handled = true;
      if (callback) callback(img, index);
    }
    img.onload = onDone;
    img.onerror = onDone;
    const path = getFramePath(type, index);
    img.src = path;
    if (img.complete && img.naturalWidth > 0) {
      onDone();
    }
    return img;
  }

  function startFramePreloader(onInitialReady) {
    const heroCount = CONFIG.frames.hero.count;
    const dismantleCount = CONFIG.frames.dismantle.count;
    const initialTarget = CONFIG.frames.hero.initialPreloadCount;

    const preloaderEl = document.getElementById('preloader');
    const barEl = document.getElementById('preloader-bar');
    const counterEl = document.getElementById('preloader-counter');

    let initialLoaded = 0;

    // Load initial 40 hero frames first
    for (let i = 1; i <= initialTarget; i++) {
      const img = preloadSingleFrame('hero', i, () => {
        initialLoaded++;
        heroFramesLoaded++;
        const pct = Math.min(100, Math.round((initialLoaded / initialTarget) * 100));
        if (barEl) barEl.style.width = pct + '%';
        if (counterEl) counterEl.textContent = String(pct).padStart(3, '0');

        if (initialLoaded === initialTarget) {
          // Preloader exit flash
          if (preloaderEl) preloaderEl.classList.add('flash');
          setTimeout(() => {
            if (preloaderEl) preloaderEl.classList.add('is-hidden');
            if (onInitialReady) onInitialReady();

            // Background load remaining hero frames in chunks
            loadRemainingHeroFrames(initialTarget + 1, heroCount);
          }, 300);
        }
      });
      heroImages[i - 1] = img;
    }
  }

  function loadRemainingHeroFrames(startIndex, totalHero) {
    const mobile = isMobile();

    // Immediately preload the initial batch of dismantle frames so the second car renders seamlessly
    const initialDismantleBatch = Math.min(mobile ? 35 : 25, CONFIG.frames.dismantle.count);
    for (let d = 1; d <= initialDismantleBatch; d++) {
      dismantleImages[d - 1] = preloadSingleFrame('dismantle', d, (img, idx) => {
        dismantleFramesLoaded++;
        if (idx === 1) {
          const dismantleCanvas = document.getElementById('dismantle-canvas');
          if (dismantleCanvas) {
            const dismantleCtx = dismantleCanvas.getContext('2d', { alpha: false });
            drawCanvasImage(dismantleCtx, dismantleCanvas, img);
          }
        }
      });
    }

    let currentHero = startIndex;
    let currentDismantle = initialDismantleBatch + 1;
    const totalDismantle = CONFIG.frames.dismantle.count;
    const heroBatchSize = mobile ? 8 : 15;
    const dismantleBatchSize = mobile ? 6 : 10;
    const batchInterval = mobile ? 50 : 25;

    function loadNextBatch() {
      // Load hero frames in smooth batches
      if (currentHero <= totalHero) {
        const endHero = Math.min(currentHero + heroBatchSize, totalHero + 1);
        for (let i = currentHero; i < endHero; i++) {
          heroImages[i - 1] = preloadSingleFrame('hero', i, () => {
            heroFramesLoaded++;
          });
        }
        currentHero = endHero;
      }

      // Concurrently load dismantle frames in smooth batches
      if (currentDismantle <= totalDismantle) {
        const endDismantle = Math.min(currentDismantle + dismantleBatchSize, totalDismantle + 1);
        for (let i = currentDismantle; i < endDismantle; i++) {
          dismantleImages[i - 1] = preloadSingleFrame('dismantle', i, () => {
            dismantleFramesLoaded++;
          });
        }
        currentDismantle = endDismantle;
      }

      if (currentHero <= totalHero || currentDismantle <= totalDismantle) {
        setTimeout(loadNextBatch, batchInterval);
      }
    }
    loadNextBatch();
  }

  // Draw nearest loaded frame if current target isn't ready yet
  function getNearestLoadedFrame(imagesArray, targetIndex, total) {
    if (imagesArray[targetIndex] && imagesArray[targetIndex].complete && imagesArray[targetIndex].naturalWidth > 0) {
      return imagesArray[targetIndex];
    }
    // Search outwards
    for (let offset = 1; offset < total; offset++) {
      const prev = targetIndex - offset;
      if (prev >= 0 && imagesArray[prev] && imagesArray[prev].complete && imagesArray[prev].naturalWidth > 0) {
        return imagesArray[prev];
      }
      const next = targetIndex + offset;
      if (next < total && imagesArray[next] && imagesArray[next].complete && imagesArray[next].naturalWidth > 0) {
        return imagesArray[next];
      }
    }
    return imagesArray[0];
  }

  /* ==========================================================================
     4. Canvas Drawing Helper (Landscape: cover-fit | Portrait: contain-fit)
     ========================================================================== */
  function drawCanvasImage(ctx, canvas, img) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    ctx.clearRect(0, 0, cw, ch);

    const isLandscape = cw >= ch;

    if (isLandscape) {
      // Cover fit
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      // Contain fit vertically centered on --asphalt, car is never cropped
      const scale = Math.min(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (cw - dw) * 0.5;
      const dy = (ch - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }

  /* ==========================================================================
     5. Scrollytelling Setup (Hero & Dismantle)
     ========================================================================== */
  function initScrollytelling() {
    // Hero Elements
    const heroWrapper = document.getElementById('hero-wrapper');
    const heroCanvas = document.getElementById('hero-canvas');
    const heroCtx = heroCanvas.getContext('2d', { alpha: false });
    const heroProgressBar = document.getElementById('hero-progress-bar');
    const heroOverlay = document.getElementById('hero-canvas-overlay');
    const hudChapter = document.getElementById('hud-chapter');
    const hudSpeed = document.getElementById('hud-speed');
    const hudDistance = document.getElementById('hud-distance');

    // Dismantle Elements
    const dismantleWrapper = document.getElementById('dismantle-wrapper');
    const dismantleCanvas = document.getElementById('dismantle-canvas');
    const dismantleCtx = dismantleCanvas.getContext('2d', { alpha: false });
    const dismantleProgressBar = document.getElementById('dismantle-progress-bar');
    const calloutsContainer = document.getElementById('callouts-container');

    // Set wrapper heights from config (responsive for mobile & desktop)
    function applyWrapperHeights() {
      const mobile = isMobile();
      if (heroWrapper) {
        heroWrapper.style.height = mobile ? (CONFIG.frames.hero.mobileWrapperHeight || '220vh') : CONFIG.frames.hero.wrapperHeight;
      }
      if (dismantleWrapper) {
        dismantleWrapper.style.height = mobile ? (CONFIG.frames.dismantle.mobileWrapperHeight || '160vh') : CONFIG.frames.dismantle.wrapperHeight;
      }
    }
    applyWrapperHeights();
    window.addEventListener('resize', applyWrapperHeights);

    // Build Dismantle Callouts in DOM
    if (calloutsContainer) {
      calloutsContainer.innerHTML = '';
      CONFIG.dismantle.callouts.forEach((callout) => {
        const item = document.createElement('div');
        item.className = 'callout-item';
        item.id = `callout-${callout.id}`;
        item.style.left = `${callout.dotX}%`;
        item.style.top = `${callout.dotY}%`;

        item.innerHTML = `
          <div class="callout-dot"></div>
          <div class="callout-hairline" style="transform: rotate(${callout.lineAngle}deg);"></div>
          <div class="callout-info" style="${getCalloutInfoOffset(callout.lineAngle)}">
            <span class="mono-hud callout-label">${callout.label}</span>
            <span class="callout-desc">${callout.text}</span>
          </div>
        `;
        calloutsContainer.appendChild(item);
      });
    }

    function getCalloutInfoOffset(angle) {
      // Offset text based on hairline angle
      const rad = (angle * Math.PI) / 180;
      const x = Math.cos(rad) * 60;
      const y = Math.sin(rad) * 60;
      const alignX = x < 0 ? 'right: calc(100% + 14px);' : 'left: calc(100% + 14px);';
      return `transform: translate(${x > 0 ? 55 : -140}px, ${y - 12}px);`;
    }

    // Render loop state (must be declared BEFORE resizeCanvases runs)
    let heroCurrentFrame = 0;
    let heroTargetFrame = 0;
    let heroLastDrawn = -1;

    let dismantleCurrentFrame = 0;
    let dismantleTargetFrame = 0;
    let dismantleLastDrawn = -1;

    // Canvas Resize handler with devicePixelRatio (capped at 2)
    function resizeCanvases() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;

      if (heroCanvas) {
        heroCanvas.width = w * dpr;
        heroCanvas.height = h * dpr;
        if (heroImages[heroCurrentFrame]) {
          drawCanvasImage(heroCtx, heroCanvas, heroImages[heroCurrentFrame]);
        }
      }
      if (dismantleCanvas) {
        dismantleCanvas.width = w * dpr;
        dismantleCanvas.height = h * dpr;
        if (dismantleImages[dismantleCurrentFrame]) {
          drawCanvasImage(dismantleCtx, dismantleCanvas, dismantleImages[dismantleCurrentFrame]);
        }
      }
    }
    window.addEventListener('resize', resizeCanvases);
    window.addEventListener('orientationchange', () => {
      setTimeout(resizeCanvases, 100);
    });
    resizeCanvases();

    // Fasttracks Legacy Stats Counting Animation
    let legacyAnimationTriggered = false;
    let legacyAnimFrameId = null;

    function triggerLegacyCounters() {
      if (legacyAnimationTriggered) return;
      legacyAnimationTriggered = true;

      const countEls = document.querySelectorAll('.stat-count');
      const scrambleEls = document.querySelectorAll('.stat-scramble');
      const startTime = performance.now();
      const duration = 1600; // ms

      function updateCounters(now) {
        const elapsed = now - startTime;
        const rawProgress = Math.min(elapsed / duration, 1);
        // Cubic ease-out curve
        const easeProgress = 1 - Math.pow(1 - rawProgress, 3);

        countEls.forEach(el => {
          const target = parseInt(el.getAttribute('data-target'), 10) || 0;
          const suffix = el.getAttribute('data-suffix') || '';
          const current = Math.round(target * easeProgress);
          el.textContent = `${current}${suffix}`;
        });

        // Character scramble for text like "ALL"
        scrambleEls.forEach(el => {
          const targetText = el.getAttribute('data-target-text') || 'ALL';
          const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
          if (rawProgress >= 0.85) {
            el.textContent = targetText;
          } else {
            let scrambled = '';
            for (let i = 0; i < targetText.length; i++) {
              if (rawProgress > (i + 1) * 0.25) {
                scrambled += targetText[i];
              } else {
                scrambled += chars[Math.floor(Math.random() * chars.length)];
              }
            }
            el.textContent = scrambled;
          }
        });

        if (rawProgress < 1) {
          legacyAnimFrameId = requestAnimationFrame(updateCounters);
        } else {
          countEls.forEach(el => {
            const target = el.getAttribute('data-target');
            const suffix = el.getAttribute('data-suffix') || '';
            el.textContent = `${target}${suffix}`;
          });
          scrambleEls.forEach(el => {
            el.textContent = el.getAttribute('data-target-text') || 'ALL';
          });
        }
      }

      if (legacyAnimFrameId) cancelAnimationFrame(legacyAnimFrameId);
      legacyAnimFrameId = requestAnimationFrame(updateCounters);
    }

    function resetLegacyCounters() {
      legacyAnimationTriggered = false;
      if (legacyAnimFrameId) {
        cancelAnimationFrame(legacyAnimFrameId);
        legacyAnimFrameId = null;
      }
    }

    function renderLoop() {
      // 1. Hero calculation
      if (heroWrapper) {
        const rect = heroWrapper.getBoundingClientRect();
        const scrollDistance = heroWrapper.offsetHeight - window.innerHeight;
        const heroProgress = Math.max(0, Math.min(1, -rect.top / (scrollDistance || 1)));

        heroTargetFrame = Math.round(heroProgress * (CONFIG.frames.hero.count - 1));
        const heroLerp = isMobile() ? 0.35 : CONFIG.motion.canvasLerp;
        heroCurrentFrame += (heroTargetFrame - heroCurrentFrame) * heroLerp;

        const roundedHeroFrame = Math.round(heroCurrentFrame);
        if (roundedHeroFrame !== heroLastDrawn) {
          const imgToDraw = getNearestLoadedFrame(heroImages, roundedHeroFrame, CONFIG.frames.hero.count);
          if (imgToDraw && imgToDraw.complete && imgToDraw.naturalWidth > 0) {
            heroLastDrawn = roundedHeroFrame;
            drawCanvasImage(heroCtx, heroCanvas, imgToDraw);
          }
        }

        // Hero Progress Bar
        if (heroProgressBar) {
          heroProgressBar.style.width = `${heroProgress * 100}%`;
        }

        // Hero Canvas Overlay Fade to black in final 5%
        if (heroOverlay) {
          if (heroProgress >= CONFIG.hero.fadeToBlackStart) {
            const alpha = (heroProgress - CONFIG.hero.fadeToBlackStart) / (1 - CONFIG.hero.fadeToBlackStart);
            heroOverlay.style.opacity = alpha;
          } else {
            heroOverlay.style.opacity = 0;
          }
        }

        // Hero Chapters Toggle
        CONFIG.hero.chapters.forEach((ch, idx) => {
          const el = document.getElementById(`hero-ch-${idx}`);
          if (el) {
            const inRange = heroProgress >= ch.range[0] && heroProgress <= ch.range[1];
            if (inRange && !el.classList.contains('is-active')) {
              el.classList.add('is-active');
              if (idx === 3) {
                triggerLegacyCounters();
              }
            } else if (!inRange && el.classList.contains('is-active')) {
              el.classList.remove('is-active');
              if (idx === 3) {
                resetLegacyCounters();
              }
            }
          }
        });

        // HUD Telemetry
        if (hudSpeed) {
          const speed = Math.round(heroProgress * CONFIG.hero.hud.maxSpeed);
          hudSpeed.textContent = `${String(speed).padStart(3, '0')} KM/H`;
        }
        if (hudDistance) {
          const dist = (heroProgress * CONFIG.hero.hud.maxDistance).toFixed(1);
          hudDistance.textContent = `${dist} KM`;
        }
        if (hudChapter) {
          let currentChapter = '01/04';
          if (heroProgress >= 0.75) currentChapter = '04/04';
          else if (heroProgress >= 0.50) currentChapter = '03/04';
          else if (heroProgress >= 0.22) currentChapter = '02/04';
          hudChapter.textContent = currentChapter;
        }
      }

      // 2. Dismantle calculation
      if (dismantleWrapper) {
        const rect = dismantleWrapper.getBoundingClientRect();
        const scrollDistance = dismantleWrapper.offsetHeight - window.innerHeight;
        const dismantleProgress = Math.max(0, Math.min(1, -rect.top / (scrollDistance || 1)));

        dismantleTargetFrame = Math.round(dismantleProgress * (CONFIG.frames.dismantle.count - 1));
        const dismantleLerp = isMobile() ? 0.35 : CONFIG.motion.canvasLerp;
        dismantleCurrentFrame += (dismantleTargetFrame - dismantleCurrentFrame) * dismantleLerp;

        const roundedDismantleFrame = Math.round(dismantleCurrentFrame);
        if (roundedDismantleFrame !== dismantleLastDrawn) {
          const imgToDraw = getNearestLoadedFrame(dismantleImages, roundedDismantleFrame, CONFIG.frames.dismantle.count);
          if (imgToDraw && imgToDraw.complete && imgToDraw.naturalWidth > 0) {
            dismantleLastDrawn = roundedDismantleFrame;
            drawCanvasImage(dismantleCtx, dismantleCanvas, imgToDraw);
          }
        }

        // Dismantle Progress Bar
        if (dismantleProgressBar) {
          dismantleProgressBar.style.width = `${dismantleProgress * 100}%`;
        }

        // Dismantle Callouts Activation (after 70% progress)
        CONFIG.dismantle.callouts.forEach((callout) => {
          const el = document.getElementById(`callout-${callout.id}`);
          if (el) {
            if (dismantleProgress >= callout.targetProgress) {
              el.classList.add('is-visible');
            } else {
              el.classList.remove('is-visible');
            }
          }
        });
      }

      requestAnimationFrame(renderLoop);
    }
    requestAnimationFrame(renderLoop);
  }

  /* ==========================================================================
     6. Section 2 — Statement Word-by-Word Scroll Reveal
     ========================================================================== */
  function initStatementReveal() {
    const phraseEl = document.getElementById('statement-phrase');
    const statementSection = document.getElementById('statement-section');
    if (!phraseEl || !statementSection) return;

    const words = CONFIG.statement.text.split(' ');
    phraseEl.innerHTML = words.map(w => `<span class="statement-word">${w}</span>`).join(' ');

    const wordEls = phraseEl.querySelectorAll('.statement-word');

    function updateStatement() {
      const rect = statementSection.getBoundingClientRect();
      const vh = window.innerHeight;
      // Progress from 0 when section enters bottom to 1 when leaving top
      const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height * 0.5)));

      const totalWords = wordEls.length;
      const baseOpacity = isMobile() ? 0.35 : 0.15;
      wordEls.forEach((el, idx) => {
        const wordThreshold = (idx + 0.5) / totalWords;
        if (progress >= wordThreshold) {
          el.style.opacity = '1';
        } else {
          el.style.opacity = String(baseOpacity);
        }
      });
    }

    window.addEventListener('scroll', updateStatement, { passive: true });
    updateStatement();
  }

  /* ==========================================================================
     7. Section 4 — Lineup Hover Accordion (5 slides, debounced hover, a11y)
     ========================================================================== */
  function initLineupAccordion() {
    const container = document.getElementById('lineup-accordion');
    if (!container) return;

    container.innerHTML = '';

    CONFIG.lineup.cars.forEach((car, index) => {
      const isOpen = index === 0; // GT-E open by default

      const slide = document.createElement('div');
      slide.className = `accordion-slide stagger-init ${isOpen ? 'is-open' : ''}`;
      slide.id = `lineup-slide-${car.id}`;
      slide.setAttribute('role', 'button');
      slide.setAttribute('tabindex', '0');
      slide.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      slide.setAttribute('aria-label', `${car.fullName} details`);

      slide.innerHTML = `
        <!-- Background crop for closed state -->
        <div class="slide-bg-image-wrapper">
          <img class="slide-closed-image" src="${car.image}" alt="${car.alt}" loading="lazy">
        </div>

        <!-- Closed slide content -->
        <div class="slide-closed-content">
          <span class="slide-closed-num">${car.num}</span>
          <span class="slide-closed-rotated-name">${car.name}</span>
          <div></div>
        </div>

        <!-- Open car image sitting at 72% height -->
        <img class="slide-open-image" id="car-img-${car.id}" src="${car.image}" alt="${car.alt}" loading="lazy">

        <!-- Open slide content -->
        <div class="slide-open-content">
          <div class="slide-open-header">
            <span class="mono-hud" style="color: var(--fog);">${car.fullName}</span>
            <h3 class="slide-open-model">${car.name}</h3>
          </div>

          <div class="slide-open-bottom">
            <p class="slide-open-tagline">${car.tagline}</p>
            <div class="slide-specs-row">
              <div class="spec-col">
                <span class="spec-col-label">RANGE</span>
                <span class="spec-col-val">${car.specs.range}</span>
              </div>
              <div class="spec-col">
                <span class="spec-col-label">0–100 KM/H</span>
                <span class="spec-col-val">${car.specs.acceleration}</span>
              </div>
              <div class="spec-col">
                <span class="spec-col-label">POWER</span>
                <span class="spec-col-val">${car.specs.power}</span>
              </div>
            </div>

            <div class="slide-controls-row">
              <a href="#reserve" class="configure-link" data-cursor="RESERVE">Configure →</a>
            </div>
          </div>
        </div>
      `;

      container.appendChild(slide);
    });

    const slides = Array.from(container.querySelectorAll('.accordion-slide'));

    function openSlide(targetSlide) {
      if (!targetSlide || targetSlide.classList.contains('is-open')) return;

      slides.forEach((s) => {
        s.classList.remove('is-open');
        s.setAttribute('aria-expanded', 'false');
      });

      targetSlide.classList.add('is-open');
      targetSlide.setAttribute('aria-expanded', 'true');
    }

    // Debounced mouseenter for desktop
    let hoverTimeout = null;
    slides.forEach((slide) => {
      slide.addEventListener('mouseenter', () => {
        if (isMobile()) return;
        clearTimeout(hoverTimeout);
        hoverTimeout = setTimeout(() => {
          openSlide(slide);
        }, CONFIG.lineup.hoverDebounceMs);
      });

      // Tap / click for mobile and focus
      slide.addEventListener('click', (e) => {
        if (e.target.closest('.configure-link')) return;
        openSlide(slide);
      });

      // Keyboard arrow navigation
      slide.addEventListener('keydown', (e) => {
        const currIdx = slides.indexOf(slide);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = slides[(currIdx + 1) % slides.length];
          openSlide(next);
          next.focus();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = slides[(currIdx - 1 + slides.length) % slides.length];
          openSlide(prev);
          prev.focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSlide(slide);
        }
      });
    });

    // Stagger entrance on scroll into view
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          slides.forEach((s, idx) => {
            setTimeout(() => {
              s.classList.remove('stagger-init');
              s.classList.add('stagger-in');
            }, idx * 80);
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    observer.observe(container);
  }

  /* ==========================================================================
     8. Atelier & Trust Entrance Animations
     ========================================================================== */
  function initAtelierEntrance() {
    const reserveSection = document.getElementById('reserve');
    if (!reserveSection) return;

    const cards = Array.from(reserveSection.querySelectorAll('.trust-card, .process-step-card'));
    if (!cards.length) return;

    // Apply initial state
    cards.forEach(card => card.classList.add('stagger-init'));

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          cards.forEach((card, idx) => {
            setTimeout(() => {
              card.classList.remove('stagger-init');
              card.classList.add('stagger-in');
            }, idx * 80);
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    observer.observe(reserveSection);
  }

  /* ==========================================================================
     9. Process Moving Progress Animation
     ========================================================================== */
  function initProcessProgressAnimation() {
    const processSection = document.querySelector('.booking-process-section');
    if (!processSection) return;

    const cards = Array.from(processSection.querySelectorAll('.process-step-card'));
    const telemetryNodes = Array.from(processSection.querySelectorAll('.telemetry-step'));
    const telemetryFill = document.getElementById('telemetry-line-fill');
    if (!cards.length) return;

    let currentStep = 0;
    let isPaused = false;
    let resumeTimeout = null;
    let animFrame = null;
    const STEP_DURATION = 3200; // 3.2s per step
    let stepStartTime = performance.now();

    function setStep(index, resetFill = true) {
      currentStep = index;
      stepStartTime = performance.now();

      cards.forEach((card, idx) => {
        const fill = card.querySelector('.step-progress-fill');
        if (idx === index) {
          card.classList.add('is-active-step');
          if (fill && resetFill) fill.style.width = '0%';
        } else {
          card.classList.remove('is-active-step');
          if (fill) fill.style.width = '0%';
        }
      });

      telemetryNodes.forEach((node, idx) => {
        if (idx === index) {
          node.classList.add('is-active');
        } else {
          node.classList.remove('is-active');
        }
      });

      if (telemetryFill) {
        const percentages = ['33.33%', '66.66%', '100%'];
        telemetryFill.style.width = percentages[index] || '33.33%';
      }
    }

    function tick(now) {
      if (!isPaused) {
        const elapsed = now - stepStartTime;
        const activeCard = cards[currentStep];
        if (activeCard) {
          const fill = activeCard.querySelector('.step-progress-fill');
          if (fill) {
            const pct = Math.min(100, (elapsed / STEP_DURATION) * 100);
            fill.style.width = `${pct}%`;
          }
        }

        if (elapsed >= STEP_DURATION) {
          const nextStep = (currentStep + 1) % cards.length;
          setStep(nextStep);
        }
      }
      animFrame = requestAnimationFrame(tick);
    }

    // Initialize step 0
    setStep(0);
    animFrame = requestAnimationFrame(tick);

    // Hover & interaction: pause on hovered card and fill immediately
    cards.forEach((card, idx) => {
      card.addEventListener('mouseenter', () => {
        clearTimeout(resumeTimeout);
        isPaused = true;
        setStep(idx, false);
        const fill = card.querySelector('.step-progress-fill');
        if (fill) fill.style.width = '100%';
      });

      card.addEventListener('mouseleave', () => {
        clearTimeout(resumeTimeout);
        resumeTimeout = setTimeout(() => {
          stepStartTime = performance.now();
          isPaused = false;
        }, 1200);
      });

      card.addEventListener('click', (e) => {
        if (!e.target.closest('a')) {
          setStep(idx);
        }
      });
    });

    telemetryNodes.forEach((node, idx) => {
      node.addEventListener('click', () => {
        clearTimeout(resumeTimeout);
        setStep(idx);
        isPaused = true;
        const fill = cards[idx].querySelector('.step-progress-fill');
        if (fill) fill.style.width = '100%';
        resumeTimeout = setTimeout(() => {
          stepStartTime = performance.now();
          isPaused = false;
        }, 1500);
      });
    });
  }

  /* ==========================================================================
     10. Navbar Scroll Direction Toggle
     ========================================================================== */
  function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    let lastScrollY = window.scrollY;

    window.addEventListener('scroll', () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY && currentScrollY > 80) {
        navbar.classList.add('nav-hidden');
      } else {
        navbar.classList.remove('nav-hidden');
      }
      lastScrollY = currentScrollY;
    }, { passive: true });
  }

  /* ==========================================================================
     11. Initial Bootstrap
     ========================================================================== */
  window.addEventListener('DOMContentLoaded', () => {
    initFilmGrain();
    initCursor();
    initNavbar();
    initStatementReveal();
    initLineupAccordion();
    initAtelierEntrance();
    initProcessProgressAnimation();

    // Start preloader with hero frames
    startFramePreloader(() => {
      initScrollytelling();
    });
  });

})();

