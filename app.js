/* =========================================================
   In Every Language — Main App Controller
   Drives the 6-stage cinematic story timeline, live
   for-her.ts code typing, interactive zoom/pan/glow lens,
   photo upload, customization drawer, and PNG/WebM/HTML export.
   ========================================================= */

(function () {
  const $ = (id) => document.getElementById(id);

  // DOM Elements
  const appShell = $("appShell");
  const canvasZone = $("canvasZone");
  const canvas = $("portraitCanvas");
  const storyCaption = $("storyCaption");
  const heroPhrase = $("heroPhrase");
  const cursorRing = $("cursorRing");
  const langTooltip = $("langTooltip");
  const tooltipLang = $("tooltipLang");
  const tooltipText = $("tooltipText");
  const exploreHint = $("exploreHint");
  const dropOverlay = $("dropOverlay");
  const stageDots = Array.from(document.querySelectorAll("#stageDots button"));

  const captionLine1 = $("captionLine1");
  const captionLine2 = $("captionLine2");
  const codeFilename = $("codeFilename");
  const codeCounter = $("codeCounter");
  const codeBody = $("codeBody");
  const watermarkText = $("watermarkText");

  const playPauseBtn = $("playPauseBtn");
  const playPauseIcon = $("playPauseIcon");
  const zoomOutBtn = $("zoomOutBtn");
  const zoomInBtn = $("zoomInBtn");
  const resetZoomBtn = $("resetZoomBtn");
  const zoomReadout = $("zoomReadout");

  const uploadTriggerBtn = $("uploadTriggerBtn");
  const drawerUploadBtn = $("drawerUploadBtn");
  const resetPhotoBtn = $("resetPhotoBtn");
  const photoInput = $("photoInput");
  const replayBtn = $("replayBtn");
  const viewModeBtn = $("viewModeBtn");
  const viewModeLabel = $("viewModeLabel");
  const customizeBtn = $("customizeBtn");
  const closeDrawerBtn = $("closeDrawerBtn");
  const studioDrawer = $("studioDrawer");
  const wordsPanelBtn = $("wordsPanelBtn");
  const wordsDrawer = $("wordsDrawer");
  const closeWordsBtn = $("closeWordsBtn");
  const wordPoolInput = $("wordPoolInput");
  const wordPoolCount = $("wordPoolCount");
  const wordPoolStatus = $("wordPoolStatus");
  const applyWordsBtn = $("applyWordsBtn");
  const resetWordsPoolBtn = $("resetWordsPoolBtn");
  const llmPromptBox = $("llmPromptBox");
  const copyPromptBtn = $("copyPromptBtn");

  const themeSwatches = Array.from(document.querySelectorAll("#themeSwatches .swatch"));
  const phraseModeSelect = $("phraseModeSelect");
  const customPhraseInput = $("customPhraseInput");
  const introInput = $("introInput");
  const heroInput = $("heroInput");
  const story1Input = $("story1Input");
  const story2Input = $("story2Input");
  const story3Input = $("story3Input");
  const cap1Input = $("cap1Input");
  const cap2Input = $("cap2Input");
  const filenameInput = $("filenameInput");
  const watermarkInput = $("watermarkInput");
  const codeLinesInput = $("codeLinesInput");
  const resetCodeBtn = $("resetCodeBtn");
  const codeCardEl = document.querySelector(".code-card");

  const contrastSlider = $("contrastSlider");
  const brightnessSlider = $("brightnessSlider");
  const glowSlider = $("glowSlider");
  const wordCountSlider = $("wordCountSlider");
  const contrastVal = $("contrastVal");
  const brightnessVal = $("brightnessVal");
  const glowVal = $("glowVal");
  const wordCountVal = $("wordCountVal");

  const exportPngBtn = $("exportPngBtn");
  const recordVideoBtn = $("recordVideoBtn");
  const recordVideoLabel = $("recordVideoLabel");
  const exportHtmlBtn = $("exportHtmlBtn");
  const exportStatus = $("exportStatus");
  const recordingBadge = $("recordingBadge");
  const recordingText = $("recordingText");

  // App config (persisted cleanly in memory & exported into gift HTML)
  const initialConfig = window.INITIAL_GIFT_CONFIG || null;
  const config = {
    theme: initialConfig?.theme || "sepia",
    phraseMode: initialConfig?.phraseMode || "60lang",
    customPhrase: initialConfig?.customPhrase || "I love you",
    introText: initialConfig?.introText || "before 2026 ends,\nhe sent me this",
    heroText: initialConfig?.heroText || "I love you",
    story1: initialConfig?.story1 || "one love,",
    story2: initialConfig?.story2 || "one love, every language",
    story3: initialConfig?.story3 || "until it became you",
    cap1: initialConfig?.cap1 || "he wrote “I love you” in 60 languages",
    cap2: initialConfig?.cap2 || "and it turned into me",
    filename: initialConfig?.filename || "for-her.ts",
    watermark: initialConfig?.watermark || "yours forever",
    contrast: initialConfig?.contrast ?? 1.35,
    brightness: initialConfig?.brightness ?? 1.08,
    glow: initialConfig?.glow ?? 0.8,
    targetWords: initialConfig?.targetWords ?? 13500,
    customCodeLines: Array.isArray(initialConfig?.customCodeLines) ? initialConfig.customCodeLines : null,
    customWordPool: Array.isArray(initialConfig?.customWordPool) ? initialConfig.customWordPool : null
  };

  let currentPhotoDataUri = initialConfig?.photoDataUri || window.SAMPLE_PORTRAIT_DATA_URI;

  // Story stage definitions (seconds) — slow hypnotic zoom-out & word-carving reveal
  const STAGES = [
    { start: 0.0,  end: 1.8,  code: () => `type('${shortPhrase()}')` },
    { start: 1.8,  end: 3.8,  code: () => config.phraseMode === "custom"
        ? `const words = repeat('${shortPhrase()}', 1000)`
        : `const words = inEveryLanguage(60)` },
    { start: 3.8,  end: 8.2,  code: () => `camera.pullOut({ slowly: true })` },
    { start: 8.2,  end: 11.8, code: () => `words.turnInto(herPhoto)` },
    { start: 11.8, end: 18.0, code: () => `touch(eyes, smile, pearl).glow()` },
    { start: 18.0, end: 20.5, code: () => `send(herLink)` }
  ];
  const TOTAL_DURATION = STAGES[STAGES.length - 1].end;

  function getCodeLine(idx) {
    if (Array.isArray(config.customCodeLines)) {
      return config.customCodeLines[idx] ?? "";
    }
    return STAGES[idx].code();
  }

  function getDefaultCodeLines() {
    return STAGES.map((st) => st.code());
  }

  function shortPhrase() {
    const p = (config.customPhrase || "I love you").replace(/'/g, "");
    return p.length > 18 ? p.slice(0, 17) + "…" : p;
  }

  // Easing helpers
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

  // Initialize engine
  const engine = new window.PortraitMosaicEngine(canvas);

  // Playback & interaction state
  let mode = "cinematic"; // "cinematic" | "explore"
  let isPlaying = true;
  let timelineTime = 0;
  let lastFrameTs = performance.now();
  let lastCodeSignature = "";
  let hintTimeout = null;

  // Pointer & pan/zoom state
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let camStartX = 0.5;
  let camStartY = 0.46;
  let pointerInside = false;
  let pointerClientX = 0;
  let pointerClientY = 0;
  let smoothCursorX = 0;
  let smoothCursorY = 0;
  let targetZoom = 1.06;
  let targetCamX = 0.5;
  let targetCamY = 0.46;

  // Recording state
  let isRecording = false;
  let mediaRecorder = null;
  let recCanvas = null;
  let recCtx = null;
  let recStartTime = 0;

  // Syntax highlighter (clean, dependency-free, warm tones matching reel)
  function highlightCode(text) {
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Tokenize single-quoted strings, keywords, numbers, and identifiers
    return escaped.replace(
      /('[^']*'?)|\b(const|true|false)\b|\b(\d+)\b/g,
      (m, str, kw, num) => {
        if (str) return `<span class="tok-str">${str}</span>`;
        if (kw) return `<span class="tok-kw">${kw}</span>`;
        if (num) return `<span class="tok-num">${num}</span>`;
        return m;
      }
    );
  }

  function formatCounter(n) {
    const phrase = config.phraseMode === "custom" ? shortPhrase() : "I love you";
    const formatted = Math.max(1, Math.round(n)).toLocaleString("en-US");
    return n <= 1 ? `${formatted} “${phrase}”` : `${formatted} “${phrase}”s`;
  }

  function getActiveStageIndex(t) {
    for (let i = STAGES.length - 1; i >= 0; i--) {
      if (t >= STAGES[i].start) return i;
    }
    return 0;
  }

  function updateCodeWidget(t, forceAll = false) {
    const totalWords = engine.totalWords || 12480;
    let activeIdx = forceAll ? STAGES.length - 1 : getActiveStageIndex(t);
    const stage = STAGES[activeIdx];
    const lineProgress = forceAll ? 1 : clamp((t - stage.start) / 0.95, 0, 1);

    // Counter curve matching dramatic climb from 1 -> 19 -> 14,000+
    let countVal = 1;
    if (forceAll || t >= STAGES[2].end) {
      countVal = totalWords;
    } else if (t >= STAGES[2].start) {
      const p = easeOutCubic(seg(t, STAGES[2].start, STAGES[2].end));
      countVal = lerp(420, totalWords, p);
    } else if (t >= STAGES[1].start) {
      const p = easeInOutCubic(seg(t, STAGES[1].start, STAGES[1].end));
      countVal = lerp(1, 420, Math.pow(p, 1.35));
    } else {
      countVal = t > 0.7 ? Math.min(19, Math.round(seg(t, 0.7, 2.5) * 19)) : 1;
    }
    const counterText = formatCounter(countVal);
    codeCounter.textContent = counterText;

    const sig = `${activeIdx}|${Math.round(lineProgress * 40)}|${forceAll}|${config.phraseMode}|${config.customPhrase}|${JSON.stringify(config.customCodeLines)}`;
    if (sig === lastCodeSignature) return;
    lastCodeSignature = sig;

    const html = STAGES.map((st, idx) => {
      const fullLine = getCodeLine(idx);
      const isTyped = idx < activeIdx || forceAll;
      const isActive = idx === activeIdx;
      let shown = "";
      let caret = "";

      if (isTyped) {
        shown = fullLine;
      } else if (isActive) {
        const chars = Math.max(1, Math.floor(fullLine.length * easeOutCubic(lineProgress)));
        shown = fullLine.slice(0, chars);
        caret = `<span class="typing-caret"></span>`;
      } else {
        shown = fullLine;
      }

      const cls = `code-line${isTyped || isActive ? " typed" : ""}${isActive ? " active" : ""}`;
      return `<div class="${cls}"><span class="ln">${idx + 1}</span><span>${highlightCode(shown)}${caret}</span></div>`;
    }).join("");

    codeBody.innerHTML = html;

    stageDots.forEach((dot, i) => {
      dot.classList.toggle("active", i === activeIdx);
    });
  }

  function setPlayIcon(playing) {
    playPauseIcon.innerHTML = playing
      ? '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'
      : '<polygon points="6,4 20,12 6,20"/>';
  }

  function updateCursorOverlay(nx, ny, visible, showTip = true, includeTranslation = true) {
    if (!visible) {
      cursorRing.classList.remove("active");
      langTooltip.classList.remove("active");
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const pos = engine.worldToScreen(nx, ny, rect.width, rect.height);
    const clampedX = clamp(pos.sx, 14, rect.width - 14);
    const clampedY = clamp(pos.sy, 14, rect.height - 14);

    cursorRing.style.left = `${clampedX}px`;
    cursorRing.style.top = `${clampedY}px`;
    cursorRing.classList.add("active");

    if (showTip) {
      const hit = engine.lookupWord(nx * engine.worldW, ny * engine.worldH);
      if (hit) {
        tooltipLang.textContent = hit.lang;
        const showTrans = includeTranslation && config.phraseMode !== "custom";
        tooltipText.textContent = showTrans ? hit.text : "";
        tooltipText.style.display = showTrans ? "inline" : "none";

        // Keep tooltip cleanly inside canvas bounds
        const tipX = clamp(clampedX, 76, rect.width - 76);
        const tipY = clampedY < 62 ? clampedY + 86 : clampedY;
        langTooltip.style.left = `${tipX}px`;
        langTooltip.style.top = `${tipY}px`;
        langTooltip.classList.add("active");
      } else {
        langTooltip.classList.remove("active");
      }
    } else {
      langTooltip.classList.remove("active");
    }
  }

  function applyCinematicState(t) {
    const fps = engine.focalPoints || [
      { x: 0.49, y: 0.33, zoom: 3.15 },
      { x: 0.44, y: 0.54, zoom: 2.95 },
      { x: 0.69, y: 0.43, zoom: 3.65 }
    ];
    const [fp0, fp1, fp2] = fps;

    // Default visible state
    let storyText = "";
    let showStory = false;
    let showHero = false;
    let storyClip = "inset(0 0 0 0)";
    let lensShow = false;
    let lensX = 0.5;
    let lensY = 0.45;
    let lensInt = 0;

    if (t < STAGES[1].start) {
      // Stage 0: type('I love you') — huge glowing serif phrase over faint dark multilingual text
      const p = seg(t, 0, STAGES[1].start);
      engine.camera.x = 0.5;
      engine.camera.y = 0.46;
      engine.camera.zoom = lerp(4.2, 3.65, p);
      engine.state.wordsOpacity = lerp(0.18, 0.54, easeInOutCubic(p));
      engine.state.portraitOpacity = 0;
      engine.state.morphProgress = 0;
      engine.state.vignetteBoost = lerp(0.76, 0.46, p);
      storyText = config.introText;
      showStory = t > 0.08 && t < STAGES[1].start - 0.05;
      showHero = t > 0.06;
      heroPhrase.textContent = config.heroText;
    } else if (t < STAGES[2].start) {
      // Stage 1: inEveryLanguage(60) — hero lingers briefly as sweeping serif wall streams past
      const p = seg(t, STAGES[1].start, STAGES[2].start);
      engine.camera.x = lerp(0.5, 0.48, easeInOutCubic(p));
      engine.camera.y = lerp(0.46, 0.44, easeInOutCubic(p));
      engine.camera.zoom = lerp(3.65, 3.05, easeOutCubic(p));
      engine.state.wordsOpacity = lerp(0.54, 1.0, seg(p, 0, 0.35));
      engine.state.portraitOpacity = 0;
      engine.state.morphProgress = 0;
      engine.state.vignetteBoost = lerp(0.46, 0.2, p);
      storyText = config.story1;
      showStory = true;
      showHero = p < 0.38;
      heroPhrase.textContent = config.heroText;
    } else if (t < STAGES[3].start) {
      // Stage 2: camera.pullOut({ slowly: true }) — slow, unhurried zoom out as words begin carving shadows
      const p = easeInOutCubic(seg(t, STAGES[2].start, STAGES[3].start));
      engine.camera.x = lerp(0.48, 0.5, p);
      engine.camera.y = lerp(0.44, 0.45, p);
      engine.camera.zoom = lerp(3.05, 1.08, p);
      engine.state.wordsOpacity = 1;
      engine.state.morphProgress = p > 0.42 ? easeInOutCubic(seg(p, 0.42, 1)) * 0.42 : 0;
      engine.state.portraitOpacity = p > 0.62 ? easeInOutCubic(seg(p, 0.62, 1)) * 0.28 : 0;
      engine.state.vignetteBoost = lerp(0.2, 0.06, p);
      storyText = config.story2;
      showStory = true;
    } else if (t < STAGES[4].start) {
      // Stage 3: words.turnInto(herPhoto) — exact same words dim in shadows & brighten in highlights!
      const p = easeInOutCubic(seg(t, STAGES[3].start, STAGES[4].start));
      engine.camera.x = 0.5;
      engine.camera.y = lerp(0.45, 0.43, p);
      engine.camera.zoom = lerp(1.08, 1.14, p);
      engine.state.morphProgress = lerp(0.42, 1.0, seg(p, 0, 0.85));
      engine.state.wordsOpacity = 1;
      engine.state.portraitOpacity = lerp(0.28, 1.0, seg(p, 0, 0.72));
      engine.state.vignetteBoost = 0.04;
      storyText = config.story3;
      showStory = p > 0.06 && p < 0.96;
      const revealRight = Math.max(0, 100 - easeOutCubic(seg(p, 0.06, 0.68)) * 100);
      storyClip = `inset(0 ${revealRight.toFixed(1)}% 0 0)`;
    } else if (t < STAGES[5].start) {
      // Stage 4: touch(eyes, smile, pearl).glow() — deep close-ups with dynamic color-matched glow!
      const p = seg(t, STAGES[4].start, STAGES[5].start);
      engine.state.wordsOpacity = 0;
      engine.state.portraitOpacity = 1;
      engine.state.morphProgress = 1;
      engine.state.vignetteBoost = 0.03;
      lensShow = true;
      lensInt = Math.sin(clamp(p / 0.08, 0, 1) * Math.PI * 0.5);

      if (p < 0.36) {
        // Eyes & cheek (warm gold glow)
        const s = easeInOutCubic(p / 0.36);
        engine.camera.x = lerp(0.5, fp0.x, s);
        engine.camera.y = lerp(0.43, fp0.y, s);
        engine.camera.zoom = lerp(1.15, Math.max(3.6, fp0.zoom * 1.18), s);
        lensX = lerp(0.49, fp0.x + Math.sin(s * Math.PI * 2) * 0.032, s);
        lensY = lerp(0.41, fp0.y + 0.025 + Math.cos(s * Math.PI * 2) * 0.012, s);
      } else if (p < 0.70) {
        // Lips / smile (warm rose-pink glow matching photo lip tint!)
        const s = easeInOutCubic((p - 0.36) / 0.34);
        engine.camera.x = lerp(fp0.x, fp1.x, s);
        engine.camera.y = lerp(fp0.y, fp1.y, s);
        engine.camera.zoom = lerp(Math.max(3.6, fp0.zoom * 1.18), Math.max(3.8, fp1.zoom * 1.28), s);
        lensX = lerp(fp0.x, fp1.x, s) + Math.sin(s * Math.PI * 1.5) * 0.018;
        lensY = lerp(fp0.y + 0.02, fp1.y + 0.01, s);
      } else {
        // Pearl earring (radiant pure pearl-white / gold bloom!)
        const s = easeInOutCubic((p - 0.70) / 0.30);
        engine.camera.x = lerp(fp1.x, fp2.x, s);
        engine.camera.y = lerp(fp1.y, fp2.y, s);
        engine.camera.zoom = lerp(Math.max(3.8, fp1.zoom * 1.28), Math.max(4.1, fp2.zoom * 1.16), s);
        lensX = lerp(fp1.x, fp2.x, s);
        lensY = lerp(fp1.y, fp2.y, s);
      }
      engine.state.lensRadius = 0.062;
    } else {
      // Stage 5: send(herLink) — radiant hold on pearl then smooth pull out to full portrait
      const p = easeInOutCubic(seg(t, STAGES[5].start, STAGES[5].end));
      engine.camera.x = lerp(fp2.x, 0.5, p);
      engine.camera.y = lerp(fp2.y, 0.45, p);
      engine.camera.zoom = lerp(Math.max(4.1, fp2.zoom * 1.16), 1.06, p);
      engine.state.wordsOpacity = 0;
      engine.state.portraitOpacity = 1;
      engine.state.morphProgress = 1;
      engine.state.vignetteBoost = 0.02;
      lensShow = p < 0.72;
      lensX = fp2.x;
      lensY = fp2.y;
      lensInt = 1 - seg(p, 0.35, 0.75);
      engine.state.lensRadius = 0.066;
    }

    engine.state.lensActive = lensShow;
    engine.state.lensX = lensX;
    engine.state.lensY = lensY;
    engine.state.lensIntensity = lensInt;

    storyCaption.textContent = storyText;
    storyCaption.style.clipPath = storyClip;
    storyCaption.classList.toggle("visible", showStory);
    heroPhrase.classList.toggle("visible", showHero);
    canvasZone.classList.toggle("show-cursor", false);
    // Match hover mode: show ring cursor + language & translation pill during playback AND recording
    updateCursorOverlay(lensX, lensY, lensShow, true, true);
    updateCodeWidget(t, false);
    zoomReadout.textContent = `${engine.camera.zoom.toFixed(1)}×`;
  }

  function enterExploreMode() {
    mode = "explore";
    isPlaying = false;
    setPlayIcon(false);
    targetZoom = engine.camera.zoom;
    targetCamX = engine.camera.x;
    targetCamY = engine.camera.y;
    engine.state.wordsOpacity = 0;
    engine.state.portraitOpacity = 1;
    engine.state.morphProgress = 1;
    engine.state.vignetteBoost = 0.02;
    storyCaption.classList.remove("visible");
    heroPhrase.classList.remove("visible");
    canvasZone.classList.add("show-cursor");
    updateCodeWidget(TOTAL_DURATION, true);

    exploreHint.classList.add("visible");
    clearTimeout(hintTimeout);
    hintTimeout = setTimeout(() => {
      exploreHint.classList.remove("visible");
    }, 4200);
  }

  function startReplay() {
    mode = "cinematic";
    timelineTime = 0;
    isPlaying = true;
    lastCodeSignature = "";
    setPlayIcon(true);
    exploreHint.classList.remove("visible");
    cursorRing.classList.remove("active");
    langTooltip.classList.remove("active");
  }

  function clampCamera(x, y, zoom) {
    const pad = 0.5 / Math.max(1, zoom);
    const minX = Math.min(0.5, pad * 0.72);
    const maxX = Math.max(0.5, 1 - pad * 0.72);
    const minY = Math.min(0.5, pad * 0.62);
    const maxY = Math.max(0.5, 1 - pad * 0.62);
    return [clamp(x, minX, maxX), clamp(y, minY, maxY)];
  }

  // Main animation loop
  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
    lastFrameTs = now;

    if (mode === "cinematic") {
      if (isPlaying) {
        timelineTime += dt;
        if (timelineTime >= TOTAL_DURATION) {
          timelineTime = TOTAL_DURATION;
          applyCinematicState(timelineTime);
          engine.render();
          enterExploreMode();
          if (isRecording) {
            finishRecording();
          }
          requestAnimationFrame(tick);
          return;
        }
      }
      applyCinematicState(timelineTime);
      engine.render();
      if (isRecording) {
        renderCompositeFrame(recCtx, recCanvas.width, recCanvas.height, timelineTime);
      }
    } else {
      // Smooth interactive zoom/pan easing
      const k = 1 - Math.exp(-10 * dt);
      engine.camera.zoom = lerp(engine.camera.zoom, targetZoom, k);
      engine.camera.x = lerp(engine.camera.x, targetCamX, k);
      engine.camera.y = lerp(engine.camera.y, targetCamY, k);
      zoomReadout.textContent = `${engine.camera.zoom.toFixed(1)}×`;

      if (pointerInside && !isDragging) {
        smoothCursorX = lerp(smoothCursorX, pointerClientX, 1 - Math.exp(-18 * dt));
        smoothCursorY = lerp(smoothCursorY, pointerClientY, 1 - Math.exp(-18 * dt));
        const world = engine.screenToWorld(smoothCursorX, smoothCursorY);
        engine.state.lensActive = true;
        engine.state.lensX = world.nx;
        engine.state.lensY = world.ny;
        engine.state.lensRadius = clamp(0.095 / Math.pow(engine.camera.zoom, 0.35), 0.045, 0.11);
        engine.state.lensIntensity = 0.95;
        updateCursorOverlay(world.nx, world.ny, true, true);
      } else {
        engine.state.lensActive = false;
        updateCursorOverlay(0, 0, false, false);
      }

      engine.render();
    }

    requestAnimationFrame(tick);
  }

  // Resize observer
  function syncCanvasSize() {
    const rect = canvasZone.getBoundingClientRect();
    engine.setSize(rect.width, rect.height);
    engine.render();
  }
  const ro = new ResizeObserver(syncCanvasSize);
  ro.observe(canvasZone);

  // Sync UI copy from config
  function applyCopyToUI() {
    captionLine1.textContent = config.cap1;
    captionLine2.textContent = config.cap2;
    codeFilename.textContent = config.filename;
    watermarkText.textContent = config.watermark;
    document.documentElement.setAttribute("data-theme", config.theme);

    themeSwatches.forEach((sw) => {
      sw.classList.toggle("active", sw.dataset.theme === config.theme);
    });
    phraseModeSelect.value = config.phraseMode;
    customPhraseInput.value = config.customPhrase;
    customPhraseInput.classList.toggle("hidden", config.phraseMode !== "custom");
    introInput.value = config.introText;
    if (heroInput) heroInput.value = config.heroText;
    if (story1Input) story1Input.value = config.story1;
    if (story2Input) story2Input.value = config.story2;
    if (story3Input) story3Input.value = config.story3;
    cap1Input.value = config.cap1;
    cap2Input.value = config.cap2;
    filenameInput.value = config.filename;
    watermarkInput.value = config.watermark;
    if (codeLinesInput && document.activeElement !== codeLinesInput) {
      codeLinesInput.value = (config.customCodeLines || getDefaultCodeLines()).join("\n");
    }

    contrastSlider.value = config.contrast;
    brightnessSlider.value = config.brightness;
    glowSlider.value = config.glow;
    wordCountSlider.value = config.targetWords;
    contrastVal.textContent = Number(config.contrast).toFixed(2);
    brightnessVal.textContent = Number(config.brightness).toFixed(2);
    glowVal.textContent = Number(config.glow).toFixed(2);
    wordCountVal.textContent = (engine.totalWords || config.targetWords).toLocaleString("en-US");

    engine.settings.theme = config.theme;
    engine.settings.contrast = config.contrast;
    engine.settings.brightness = config.brightness;
    engine.settings.glow = config.glow;
    engine.settings.targetWords = config.targetWords;
    engine.settings.customWordPool = config.customWordPool;
    engine.settings.phraseMode = config.phraseMode;
    engine.settings.customPhrase = config.customPhrase;
    lastCodeSignature = "";
  }

  // =========================================================
  // Word Studio (Custom Word Pool + LLM Prompt Generator)
  // =========================================================
  function formatWordPoolText(entries) {
    return (entries || [])
      .map((e) => (e[0] === e[1] ? e[1] : `${e[0]} | ${e[1]}`))
      .join("\n");
  }

  function parseWordPoolText(rawText) {
    const trimmed = (rawText || "").trim();
    if (!trimmed) return [];

    const unfenced = trimmed
      .replace(/^```[a-zA-Z]*\s*/m, "")
      .replace(/```\s*$/m, "")
      .trim();

    if (unfenced.startsWith("[")) {
      try {
        const arr = JSON.parse(unfenced);
        if (Array.isArray(arr)) {
          const out = [];
          for (const item of arr) {
            if (Array.isArray(item) && item.length >= 2) {
              const lbl = String(item[0] || item[1]).trim();
              const txt = String(item[1] || item[0]).trim();
              if (txt) out.push([lbl, txt, String(item[2] || "").trim()]);
            } else if (item && typeof item === "object") {
              const lbl = String(item.label || item.language || item.word || item.text || "").trim();
              const txt = String(item.text || item.translation || item.value || item.word || "").trim();
              if (txt) out.push([lbl || txt, txt, ""]);
            } else if (typeof item === "string" && item.trim()) {
              const w = item.trim();
              out.push([w, w, ""]);
            }
          }
          if (out.length) return out;
        }
      } catch (_) {}
    }

    const out = [];
    const lines = unfenced.split(/\r?\n/);
    for (let line of lines) {
      line = line.replace(/^[-*•\d.)\s]+/, "").trim();
      if (!line) continue;
      if (line.includes("|")) {
        const parts = line.split("|").map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 2) {
          out.push([parts[0], parts[1], parts[2] || ""]);
        } else if (parts.length === 1) {
          out.push([parts[0], parts[0], ""]);
        }
      } else if (line.includes(",") && lines.length <= 3) {
        for (const chunk of line.split(",")) {
          const w = chunk.trim();
          if (w) out.push([w, w, ""]);
        }
      } else {
        out.push([line, line, ""]);
      }
    }
    return out;
  }

  function buildLLMPrompt(rawWordsText) {
    const defaultText = formatWordPoolText(window.LOVE_LANGUAGES || []);
    let wordList = "I love you";
    if (rawWordsText && rawWordsText.trim() && rawWordsText.trim() !== defaultText.trim()) {
      const parsed = parseWordPoolText(rawWordsText);
      const plainWords = [];
      const seen = new Set();
      for (const item of parsed) {
        const base = item[0].split("·")[0].trim();
        if (base && !seen.has(base.toLowerCase()) && plainWords.length < 24) {
          seen.add(base.toLowerCase());
          plainWords.push(base);
        }
      }
      if (plainWords.length) wordList = plainWords.join("\n");
    }

    return `Translate and transliterate each of the words/phrases below into 20–60 languages & scripts (Hindi, Gujarati, Bengali, Marathi, Punjabi, Tamil, Telugu, Japanese, Korean, Chinese, French, Spanish, Italian, German, Arabic, Russian, Thai, Greek, etc.).

Output ONLY plain lines in this exact format (no numbering, no bullet points, no markdown):
Language | Translation
(or Word · Language | Translation when translating multiple words)

Example:
English | I love you
Hindi | मुझे तुमसे प्यार है
Japanese | 愛してる

Words / phrases to translate:
${wordList}`;
  }

  function refreshWordStudioUI() {
    const activePool = config.customWordPool || window.LOVE_LANGUAGES || [];
    if (wordPoolInput && document.activeElement !== wordPoolInput) {
      wordPoolInput.value = formatWordPoolText(activePool);
    }
    if (wordPoolCount) {
      wordPoolCount.textContent = `${activePool.length} entries`;
    }
    if (llmPromptBox) {
      llmPromptBox.value = buildLLMPrompt(wordPoolInput ? wordPoolInput.value : "");
    }
  }

  wordPoolInput?.addEventListener("input", () => {
    if (llmPromptBox) {
      llmPromptBox.value = buildLLMPrompt(wordPoolInput.value);
    }
  });

  applyWordsBtn?.addEventListener("click", () => {
    const entries = parseWordPoolText(wordPoolInput?.value || "");
    if (!entries.length) {
      if (wordPoolStatus) wordPoolStatus.textContent = "Please enter at least one word or Label | Word line.";
      return;
    }
    config.customWordPool = entries;
    engine.settings.customWordPool = entries;
    if (wordPoolCount) wordPoolCount.textContent = `${entries.length} entries`;
    engine.rebuildAll();
    if (wordCountVal) wordCountVal.textContent = engine.totalWords.toLocaleString("en-US");
    lastCodeSignature = "";
    updateCodeWidget(mode === "explore" ? TOTAL_DURATION : timelineTime, mode === "explore");
    if (wordPoolStatus) {
      wordPoolStatus.textContent = `Applied ${entries.length} word entries (${engine.totalWords.toLocaleString()} words in portrait).`;
    }
  });

  resetWordsPoolBtn?.addEventListener("click", () => {
    config.customWordPool = null;
    engine.settings.customWordPool = null;
    refreshWordStudioUI();
    engine.rebuildAll();
    if (wordCountVal) wordCountVal.textContent = engine.totalWords.toLocaleString("en-US");
    lastCodeSignature = "";
    updateCodeWidget(mode === "explore" ? TOTAL_DURATION : timelineTime, mode === "explore");
    if (wordPoolStatus) {
      wordPoolStatus.textContent = "Restored default 60 languages (“I love you”).";
    }
  });

  copyPromptBtn?.addEventListener("click", async () => {
    const text = llmPromptBox?.value || "";
    try {
      await navigator.clipboard.writeText(text);
      copyPromptBtn.textContent = "Copied!";
      if (wordPoolStatus) wordPoolStatus.textContent = "Prompt copied — paste into any LLM, then paste its reply above.";
      setTimeout(() => { copyPromptBtn.textContent = "Copy Prompt"; }, 1800);
    } catch (_) {
      llmPromptBox?.select();
      document.execCommand?.("copy");
      copyPromptBtn.textContent = "Copied!";
      setTimeout(() => { copyPromptBtn.textContent = "Copy Prompt"; }, 1800);
    }
  });

  // Handle user photo file
  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const rawUri = ev.target.result;
      // Downscale gracefully for fast mosaic rendering & clean gift HTML export
      const img = new Image();
      img.onload = async () => {
        const maxSide = 960;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        currentPhotoDataUri = c.toDataURL("image/jpeg", 0.88);
        await engine.loadImage(currentPhotoDataUri, false);
        exportStatus.textContent = `Loaded “${file.name}” (${engine.totalWords.toLocaleString()} words).`;
        startReplay();
      };
      img.src = rawUri;
    };
    reader.readAsDataURL(file);
  }

  // =========================================================
  // Event Listeners — Interactive Controls
  // =========================================================
  canvasZone.addEventListener("pointerenter", (e) => {
    pointerInside = true;
    pointerClientX = smoothCursorX = e.clientX;
    pointerClientY = smoothCursorY = e.clientY;
  });

  canvasZone.addEventListener("pointerleave", () => {
    pointerInside = false;
    isDragging = false;
    canvasZone.classList.remove("dragging");
  });

  canvasZone.addEventListener("pointermove", (e) => {
    pointerInside = true;
    pointerClientX = e.clientX;
    pointerClientY = e.clientY;

    if (mode === "explore" && isDragging) {
      const rect = canvas.getBoundingClientRect();
      const baseScale = Math.max(rect.width / engine.worldW, rect.height / engine.worldH);
      const scale = baseScale * targetZoom;
      const dx = (e.clientX - dragStartX) / (engine.worldW * scale);
      const dy = (e.clientY - dragStartY) / (engine.worldH * scale);
      const [cx, cy] = clampCamera(camStartX - dx, camStartY - dy, targetZoom);
      targetCamX = cx;
      targetCamY = cy;
    }
  });

  canvasZone.addEventListener("pointerdown", (e) => {
    if (e.target.closest("#stageDots")) return;
    if (mode === "cinematic") {
      // Clicking during intro/story jumps smoothly to explore mode for impatient viewers
      if (e.detail === 2) enterExploreMode();
      return;
    }
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    camStartX = targetCamX;
    camStartY = targetCamY;
    canvasZone.classList.add("dragging");
    canvasZone.setPointerCapture?.(e.pointerId);
  });

  canvasZone.addEventListener("pointerup", (e) => {
    isDragging = false;
    canvasZone.classList.remove("dragging");
    canvasZone.releasePointerCapture?.(e.pointerId);
  });

  canvasZone.addEventListener("dblclick", (e) => {
    if (e.target.closest("#stageDots")) return;
    if (mode === "cinematic") {
      enterExploreMode();
      return;
    }
    if (targetZoom > 1.8) {
      targetZoom = 1.06;
      targetCamX = 0.5;
      targetCamY = 0.45;
    } else {
      const w = engine.screenToWorld(e.clientX, e.clientY);
      targetZoom = 3.2;
      const [cx, cy] = clampCamera(w.nx, w.ny, targetZoom);
      targetCamX = cx;
      targetCamY = cy;
    }
  });

  canvasZone.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      if (mode === "cinematic") enterExploreMode();
      const before = engine.screenToWorld(e.clientX, e.clientY);
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      const nextZoom = clamp(targetZoom * factor, 1.0, 6.5);
      // Zoom smoothly toward pointer position
      const blend = 0.45;
      const [cx, cy] = clampCamera(
        lerp(targetCamX, before.nx, e.deltaY < 0 ? blend : 0.12),
        lerp(targetCamY, before.ny, e.deltaY < 0 ? blend : 0.12),
        nextZoom
      );
      targetZoom = nextZoom;
      targetCamX = cx;
      targetCamY = cy;
    },
    { passive: false }
  );

  // Drag-and-drop photo upload
  ["dragenter", "dragover"].forEach((ev) => {
    canvasZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropOverlay.classList.add("active");
    });
  });
  ["dragleave", "drop"].forEach((ev) => {
    canvasZone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropOverlay.classList.remove("active");
    });
  });
  canvasZone.addEventListener("drop", (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handlePhotoFile(file);
  });

  // Stage progress dots
  stageDots.forEach((dot) => {
    dot.addEventListener("click", (e) => {
      e.stopPropagation();
      const idx = Number(dot.dataset.stage);
      mode = "cinematic";
      timelineTime = STAGES[idx].start + 0.05;
      isPlaying = true;
      setPlayIcon(true);
      lastCodeSignature = "";
    });
  });

  // Top & Bottom Toolbar
  uploadTriggerBtn.addEventListener("click", () => photoInput.click());
  drawerUploadBtn.addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    if (f) handlePhotoFile(f);
    photoInput.value = "";
  });

  resetPhotoBtn.addEventListener("click", async () => {
    currentPhotoDataUri = window.SAMPLE_PORTRAIT_DATA_URI;
    await engine.loadImage(currentPhotoDataUri, true);
    exportStatus.textContent = "Restored built-in sample portrait.";
    startReplay();
  });

  replayBtn.addEventListener("click", startReplay);

  playPauseBtn.addEventListener("click", () => {
    if (mode === "explore") {
      startReplay();
    } else {
      isPlaying = !isPlaying;
      setPlayIcon(isPlaying);
    }
  });

  zoomInBtn.addEventListener("click", () => {
    if (mode === "cinematic") enterExploreMode();
    targetZoom = clamp(targetZoom * 1.35, 1.0, 6.5);
  });
  zoomOutBtn.addEventListener("click", () => {
    if (mode === "cinematic") enterExploreMode();
    targetZoom = clamp(targetZoom / 1.35, 1.0, 6.5);
    const [cx, cy] = clampCamera(targetCamX, targetCamY, targetZoom);
    targetCamX = cx;
    targetCamY = cy;
  });
  resetZoomBtn.addEventListener("click", () => {
    if (mode === "cinematic") enterExploreMode();
    targetZoom = 1.06;
    targetCamX = 0.5;
    targetCamY = 0.45;
  });

  viewModeBtn.addEventListener("click", () => {
    const full = appShell.classList.toggle("full-mode");
    viewModeLabel.textContent = full ? "9:16" : "Full";
    setTimeout(syncCanvasSize, 40);
    setTimeout(syncCanvasSize, 400);
  });

  customizeBtn.addEventListener("click", () => {
    const open = studioDrawer.classList.toggle("open");
    studioDrawer.setAttribute("aria-hidden", String(!open));
  });
  closeDrawerBtn.addEventListener("click", () => {
    studioDrawer.classList.remove("open");
    studioDrawer.setAttribute("aria-hidden", "true");
  });

  wordsPanelBtn?.addEventListener("click", () => {
    const open = wordsDrawer.classList.toggle("open");
    wordsDrawer.setAttribute("aria-hidden", String(!open));
  });
  closeWordsBtn?.addEventListener("click", () => {
    wordsDrawer.classList.remove("open");
    wordsDrawer.setAttribute("aria-hidden", "true");
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.target.tagName === "TEXTAREA") return;
    if (e.key === " " || e.code === "Space") {
      e.preventDefault();
      playPauseBtn.click();
    } else if (e.key === "r" || e.key === "R") {
      startReplay();
    } else if (e.key === "Escape") {
      studioDrawer.classList.remove("open");
      studioDrawer.setAttribute("aria-hidden", "true");
      wordsDrawer?.classList.remove("open");
      wordsDrawer?.setAttribute("aria-hidden", "true");
    }
  });

  // =========================================================
  // Studio Controls Binding
  // =========================================================
  themeSwatches.forEach((sw) => {
    sw.addEventListener("click", () => {
      config.theme = sw.dataset.theme;
      applyCopyToUI();
      engine.rebuildAll();
    });
  });

  phraseModeSelect.addEventListener("change", () => {
    config.phraseMode = phraseModeSelect.value;
    applyCopyToUI();
    engine.rebuildAll();
  });

  let rebuildDebounce = null;
  function scheduleRebuild(fullMask = false) {
    clearTimeout(rebuildDebounce);
    rebuildDebounce = setTimeout(() => {
      if (fullMask) {
        engine.rebuildAll();
        if (wordCountVal) {
          wordCountVal.textContent = (engine.totalWords || config.targetWords).toLocaleString("en-US");
        }
      } else {
        engine.rebuildShadedMosaic();
      }
      lastCodeSignature = "";
      updateCodeWidget(mode === "explore" ? TOTAL_DURATION : timelineTime, mode === "explore");
    }, 90);
  }

  customPhraseInput.addEventListener("input", () => {
    config.customPhrase = customPhraseInput.value || "I love you";
    engine.settings.customPhrase = config.customPhrase;
    if (config.phraseMode === "custom") scheduleRebuild(true);
  });

  introInput.addEventListener("input", () => {
    config.introText = introInput.value;
    if (mode === "cinematic" && timelineTime < STAGES[1].start) {
      storyCaption.textContent = config.introText;
    }
  });
  heroInput?.addEventListener("input", () => {
    config.heroText = heroInput.value;
    heroPhrase.textContent = config.heroText;
  });
  story1Input?.addEventListener("input", () => {
    config.story1 = story1Input.value;
    if (mode === "cinematic" && timelineTime >= STAGES[1].start && timelineTime < STAGES[2].start) {
      storyCaption.textContent = config.story1;
    }
  });
  story2Input?.addEventListener("input", () => {
    config.story2 = story2Input.value;
    if (mode === "cinematic" && timelineTime >= STAGES[2].start && timelineTime < STAGES[3].start) {
      storyCaption.textContent = config.story2;
    }
  });
  story3Input?.addEventListener("input", () => {
    config.story3 = story3Input.value;
    if (mode === "cinematic" && timelineTime >= STAGES[3].start && timelineTime < STAGES[4].start) {
      storyCaption.textContent = config.story3;
    }
  });
  cap1Input.addEventListener("input", () => {
    config.cap1 = cap1Input.value;
    captionLine1.textContent = config.cap1;
  });
  cap2Input.addEventListener("input", () => {
    config.cap2 = cap2Input.value;
    captionLine2.textContent = config.cap2;
  });
  filenameInput.addEventListener("input", () => {
    config.filename = filenameInput.value;
    codeFilename.textContent = config.filename;
  });
  watermarkInput.addEventListener("input", () => {
    config.watermark = watermarkInput.value;
    watermarkText.textContent = config.watermark;
  });

  codeLinesInput?.addEventListener("input", () => {
    const raw = codeLinesInput.value.split("\n");
    config.customCodeLines = Array.from({ length: STAGES.length }, (_, i) => raw[i] ?? "");
    lastCodeSignature = "";
    updateCodeWidget(mode === "explore" ? TOTAL_DURATION : timelineTime, mode === "explore");
  });

  resetCodeBtn?.addEventListener("click", () => {
    config.customCodeLines = null;
    if (codeLinesInput) {
      codeLinesInput.value = getDefaultCodeLines().join("\n");
    }
    lastCodeSignature = "";
    updateCodeWidget(mode === "explore" ? TOTAL_DURATION : timelineTime, mode === "explore");
  });

  codeCardEl?.addEventListener("dblclick", () => {
    studioDrawer.classList.add("open");
    studioDrawer.setAttribute("aria-hidden", "false");
    setTimeout(() => codeLinesInput?.focus(), 220);
  });
  if (codeCardEl) codeCardEl.title = "Double-click to edit code lines";

  contrastSlider.addEventListener("input", () => {
    config.contrast = Number(contrastSlider.value);
    engine.settings.contrast = config.contrast;
    contrastVal.textContent = config.contrast.toFixed(2);
    scheduleRebuild(false);
  });
  brightnessSlider.addEventListener("input", () => {
    config.brightness = Number(brightnessSlider.value);
    engine.settings.brightness = config.brightness;
    brightnessVal.textContent = config.brightness.toFixed(2);
    scheduleRebuild(false);
  });
  glowSlider.addEventListener("input", () => {
    config.glow = Number(glowSlider.value);
    engine.settings.glow = config.glow;
    glowVal.textContent = config.glow.toFixed(2);
    scheduleRebuild(false);
  });
  wordCountSlider.addEventListener("input", () => {
    config.targetWords = Number(wordCountSlider.value);
    engine.settings.targetWords = config.targetWords;
    wordCountVal.textContent = `~${config.targetWords.toLocaleString("en-US")}`;
    scheduleRebuild(true);
  });

  // =========================================================
  // Composite 9:16 Renderer (shared by PNG & WebM Video Export)
  // =========================================================
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderCompositeFrame(ctx, W, H, t, isPoster = false) {
    const theme = engine.getTheme();
    const bgHex = `rgb(${theme.bg[0]}, ${theme.bg[1]}, ${theme.bg[2]})`;
    const canvasH = Math.round(H * 0.64);
    const padX = Math.round(W * 0.055);
    const s = W / 720;

    // Full background
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, W, H);

    // Upper typographic mosaic canvas (explicitly clipped to upper zone)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, canvasH);
    ctx.clip();
    engine.render(ctx, W, canvasH);

    // Soft bottom vignette blending canvas into story zone
    const vg = ctx.createLinearGradient(0, canvasH * 0.66, 0, canvasH);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, bgHex);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, canvasH);
    ctx.restore();

    // Ensure lower caption/code zone is always pure solid background (zero bleed)
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, canvasH, W, H - canvasH);

    // Story captions during video frames
    if (!isPoster) {
      let topCap = "";
      let topAlpha = 0;
      if (t > 0.08 && t < STAGES[1].start - 0.05) {
        topCap = config.introText;
        topAlpha = Math.min(1, seg(t, 0.08, 0.35), 1 - seg(t, STAGES[1].start - 0.35, STAGES[1].start - 0.05));
      } else if (t >= STAGES[1].start && t < STAGES[2].start) {
        topCap = config.story1;
        topAlpha = 1;
      } else if (t >= STAGES[2].start && t < STAGES[3].start) {
        topCap = config.story2;
        topAlpha = 1;
      } else if (t >= STAGES[3].start + 0.1 && t < STAGES[4].start - 0.1) {
        topCap = config.story3;
        topAlpha = Math.min(1, seg(t, STAGES[3].start + 0.1, STAGES[3].start + 0.6), 1 - seg(t, STAGES[4].start - 0.5, STAGES[4].start - 0.1));
      }
      if (topAlpha > 0.02 && topCap) {
        ctx.save();
        ctx.globalAlpha = topAlpha;
        ctx.font = `italic ${Math.round(42 * s)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillStyle = "#fcf4e8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = theme.glow;
        ctx.shadowBlur = 18 * s;
        const lines = String(topCap).split("\n");
        lines.forEach((line, li) => {
          ctx.fillText(line, W * 0.5, (52 + li * 48) * s);
        });
        ctx.restore();
      }

      // Hero center phrase in Stage 0-1
      if (t > 0.06 && t < 2.2) {
        const ha = Math.min(1, seg(t, 0.06, 0.35), 1 - seg(t, 1.75, 2.2));
        ctx.save();
        ctx.globalAlpha = ha;
        ctx.font = `600 ${Math.round(78 * s)}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillStyle = "#fff7ea";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = theme.glow;
        ctx.shadowBlur = 32 * s;
        const hp = config.heroText;
        ctx.fillText(hp, W * 0.5, canvasH * 0.52);
        ctx.restore();
      }

      // Glowing compact ring cursor + language & translation pill tooltip in Stage 4-5
      if (engine.state.lensActive && engine.state.lensIntensity > 0.05) {
        const lp = engine.worldToScreen(engine.state.lensX, engine.state.lensY, W, canvasH);
        const r = 24 * s;
        ctx.save();
        ctx.globalAlpha = engine.state.lensIntensity;
        ctx.strokeStyle = "rgba(255,250,240,0.96)";
        ctx.lineWidth = 2.6 * s;
        ctx.shadowColor = theme.glow;
        ctx.shadowBlur = 18 * s;
        ctx.beginPath();
        ctx.arc(lp.sx, lp.sy, r, 0, Math.PI * 2);
        ctx.stroke();

        const hit = engine.lookupWord(engine.state.lensX * engine.worldW, engine.state.lensY * engine.worldH);
        if (hit) {
          ctx.shadowBlur = 0;
          const showTrans = config.phraseMode !== "custom" && hit.text;
          const accentColor = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#e5b37c";
          ctx.font = `italic 500 ${Math.round(28 * s)}px "Cormorant Garamond", Georgia, serif`;
          const langW = ctx.measureText(hit.lang).width;
          ctx.font = `400 ${Math.round(20 * s)}px "Inter", -apple-system, sans-serif`;
          const textW = showTrans ? ctx.measureText(hit.text).width : 0;
          const gap = showTrans ? 12 * s : 0;
          const padPillX = 22 * s;
          const tw = langW + gap + textW + padPillX * 2;
          const th = 46 * s;
          const tx = clamp(lp.sx - tw / 2, 18 * s, W - tw - 18 * s);
          const ty = lp.sy < 110 * s ? lp.sy + r + 14 * s : lp.sy - r - th - 14 * s;
          ctx.fillStyle = "rgba(16, 12, 10, 0.78)";
          ctx.strokeStyle = "rgba(255, 238, 214, 0.28)";
          ctx.lineWidth = 1.6 * s;
          roundRect(ctx, tx, ty, tw, th, th / 2);
          ctx.fill();
          ctx.stroke();
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          ctx.font = `italic 500 ${Math.round(28 * s)}px "Cormorant Garamond", Georgia, serif`;
          ctx.fillStyle = "#fff6e8";
          ctx.fillText(hit.lang, tx + padPillX, ty + th / 2 + 1 * s);
          if (showTrans) {
            ctx.font = `400 ${Math.round(20 * s)}px "Inter", -apple-system, sans-serif`;
            ctx.fillStyle = accentColor;
            ctx.fillText(hit.text, tx + padPillX + langW + gap, ty + th / 2 + 1 * s);
          }
        }
        ctx.restore();
      }
    }

    // Middle two-line subtitle
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `500 ${Math.round(30 * s)}px "Inter", -apple-system, sans-serif`;
    ctx.fillStyle = "#fbf3e6";
    const subY = canvasH + 14 * s;
    ctx.fillText(config.cap1, W * 0.5, subY);
    ctx.fillText(config.cap2, W * 0.5, subY + 40 * s);
    ctx.restore();

    // Code card (`for-her.ts`)
    const cardX = padX;
    const cardY = subY + 102 * s;
    const cardW = W - padX * 2;
    const cardH = Math.round(268 * s);
    const headerH = Math.round(42 * s);

    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, cardH, 16 * s);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg-card").trim() || "#120c08";
    ctx.fill();
    ctx.lineWidth = 1.8 * s;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--border-card").trim() || "#2c2118";
    ctx.stroke();
    ctx.clip();

    // Header
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--bg-card-header").trim() || "#18100a";
    ctx.fillRect(cardX, cardY, cardW, headerH);
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--border-card").trim() || "#2c2118";
    ctx.beginPath();
    ctx.moveTo(cardX, cardY + headerH);
    ctx.lineTo(cardX + cardW, cardY + headerH);
    ctx.stroke();

    ctx.font = `${Math.round(18 * s)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = "#9e8a76";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(config.filename, cardX + 20 * s, cardY + headerH / 2);
    ctx.textAlign = "right";
    ctx.fillText(codeCounter.textContent, cardX + cardW - 20 * s, cardY + headerH / 2);

    // Code lines
    const activeIdx = isPoster ? STAGES.length - 1 : getActiveStageIndex(t);
    const lineH = 34 * s;
    const startLineY = cardY + headerH + 28 * s;
    ctx.font = `${Math.round(19.5 * s)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "left";
    STAGES.forEach((st, idx) => {
      const ly = startLineY + idx * lineH;
      const isTyped = isPoster || idx <= activeIdx;
      const isActive = !isPoster && idx === activeIdx;
      ctx.globalAlpha = 1;
      if (isActive) {
        ctx.fillStyle = "rgba(196, 138, 78, 0.14)";
        ctx.fillRect(cardX, ly - lineH * 0.48, cardW, lineH);
      }
      ctx.globalAlpha = isActive ? 1 : isTyped ? 0.9 : 0.25;
      ctx.fillStyle = "#6c5b4c";
      ctx.fillText(String(idx + 1), cardX + 18 * s, ly);
      ctx.fillStyle = isTyped ? "#f7e6ce" : "#9e8a76";
      const lineStr = getCodeLine(idx);
      const shown = isActive
        ? lineStr.slice(0, Math.max(1, Math.floor(lineStr.length * easeOutCubic(clamp((t - st.start) / 0.95, 0, 1)))))
        : lineStr;
      ctx.fillText(shown, cardX + 48 * s, ly);
    });
    ctx.restore();

    // Bottom watermark
    ctx.save();
    ctx.font = `600 ${Math.round(21 * s)}px "Inter", sans-serif`;
    ctx.fillStyle = "rgba(251, 243, 230, 0.86)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(config.watermark, W * 0.5, H - 36 * s);
    ctx.restore();
  }

  // Export High-Res PNG Poster
  exportPngBtn.addEventListener("click", () => {
    const out = document.createElement("canvas");
    out.width = 1080;
    out.height = 1920;
    const prevCam = { ...engine.camera };
    const prevState = { ...engine.state };
    engine.camera = { x: 0.5, y: 0.45, zoom: 1.06 };
    engine.state.wordsOpacity = 0;
    engine.state.portraitOpacity = 1;
    engine.state.morphProgress = 1;
    engine.state.lensActive = false;
    engine.state.vignetteBoost = 0.04;
    renderCompositeFrame(out.getContext("2d"), 1080, 1920, TOTAL_DURATION, true);
    engine.camera = prevCam;
    engine.state = prevState;
    engine.render();

    const a = document.createElement("a");
    a.download = "in-every-language-poster.png";
    a.href = out.toDataURL("image/png");
    a.click();
    exportStatus.textContent = "Saved 1080×1920 PNG poster!";
  });

  // Record 9:16 Video (.webm)
  function finishRecording() {
    if (!mediaRecorder || mediaRecorder.state === "inactive") return;
    mediaRecorder.stop();
  }

  recordVideoBtn.addEventListener("click", () => {
    if (isRecording) {
      finishRecording();
      return;
    }
    if (!window.MediaRecorder) {
      exportStatus.textContent = "Video recording isn't supported in this browser.";
      return;
    }
    recCanvas = document.createElement("canvas");
    recCanvas.width = 720;
    recCanvas.height = 1280;
    recCtx = recCanvas.getContext("2d");

    const stream = recCanvas.captureStream(30);
    const mimeCandidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm"
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
    const chunks = [];
    try {
      mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 4_500_000 } : undefined);
    } catch (err) {
      exportStatus.textContent = "Could not start recorder in this browser.";
      return;
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      isRecording = false;
      recordingBadge.classList.add("hidden");
      recordVideoLabel.textContent = "Record 9:16 Video (.webm)";
      const blob = new Blob(chunks, { type: mimeType || "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = "in-every-language-reel.webm";
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      exportStatus.textContent = "Saved 9:16 video (.webm)!";
    };

    isRecording = true;
    recStartTime = performance.now();
    recordingBadge.classList.remove("hidden");
    recordingText.textContent = "Recording 9:16 video… (auto-stops at end)";
    recordVideoLabel.textContent = "Stop Recording";
    exportStatus.textContent = "Playing & recording full 18s reel…";
    studioDrawer.classList.remove("open");
    studioDrawer.setAttribute("aria-hidden", "true");
    startReplay();
    mediaRecorder.start(200);
  });

  // Download Self-Contained Shareable Gift HTML
  exportHtmlBtn.addEventListener("click", async () => {
    exportStatus.textContent = "Bundling standalone gift HTML…";
    try {
      const [cssRes, langRes, engRes, appRes] = await Promise.all([
        fetch("styles.css").then((r) => r.text()),
        fetch("languages.js").then((r) => r.text()),
        fetch("engine.js").then((r) => r.text()),
        fetch("app.js").then((r) => r.text())
      ]);
      const giftCfg = { ...config, photoDataUri: currentPhotoDataUri };
      const bodyMatch = document.body.innerHTML
        .replace(/<script[\s\S]*?<\/script>/gi, "");

      const html = `<!doctype html>
<html lang="en" data-theme="${config.theme}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>For You — In Every Language</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
<style>${cssRes}</style>
</head>
<body>
${bodyMatch}
<script>window.INITIAL_GIFT_CONFIG = ${JSON.stringify(giftCfg)};<\/script>
<script>${langRes}<\/script>
<script>${engRes}<\/script>
<script>${appRes}<\/script>
</body>
</html>`;

      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = "for-you-gift.html";
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      exportStatus.textContent = "Saved self-contained gift HTML! Send it to anyone.";
    } catch (err) {
      exportStatus.textContent = "Gift export needs a local server (http://) to bundle scripts.";
    }
  });

  // =========================================================
  // Boot
  // =========================================================
  async function boot() {
    applyCopyToUI();
    refreshWordStudioUI();
    syncCanvasSize();
    await engine.loadImage(currentPhotoDataUri, !initialConfig?.photoDataUri);
    wordCountVal.textContent = engine.totalWords.toLocaleString("en-US");
    lastCodeSignature = "";
    startReplay();
    lastFrameTs = performance.now();
    requestAnimationFrame(tick);
  }

  boot();
})();
