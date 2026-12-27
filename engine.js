/* =========================================================
   Typographic Portrait Engine
   Builds a high-resolution text mosaic from 60 languages
   (or a custom phrase) with fast O(log n) hover lookup,
   uniform->portrait crossfade, local glow lens, and
   cinematic camera transforms.
   ========================================================= */

(function () {
  const THEMES = {
    sepia: {
      bg: [11, 7, 5],
      shadow: [20, 12, 8],
      mid: [152, 102, 62],
      high: [252, 228, 188],
      glow: "rgba(255, 204, 134, 0.55)",
      lensInner: "rgba(255, 228, 178, 0.42)",
      lensMid: "rgba(235, 168, 96, 0.14)",
      wordTint: [250, 228, 198]
    },
    rose: {
      bg: [12, 6, 8],
      shadow: [26, 11, 16],
      mid: [168, 96, 112],
      high: [255, 222, 226],
      glow: "rgba(255, 172, 186, 0.52)",
      lensInner: "rgba(255, 214, 220, 0.4)",
      lensMid: "rgba(224, 122, 142, 0.14)",
      wordTint: [252, 226, 230]
    },
    moon: {
      bg: [6, 9, 14],
      shadow: [12, 18, 28],
      mid: [108, 136, 174],
      high: [232, 242, 255],
      glow: "rgba(176, 210, 255, 0.48)",
      lensInner: "rgba(218, 235, 255, 0.4)",
      lensMid: "rgba(128, 168, 224, 0.14)",
      wordTint: [228, 238, 252]
    },
    emerald: {
      bg: [5, 11, 8],
      shadow: [10, 24, 17],
      mid: [82, 148, 116],
      high: [218, 248, 230],
      glow: "rgba(142, 230, 186, 0.46)",
      lensInner: "rgba(208, 246, 224, 0.38)",
      lensMid: "rgba(96, 194, 146, 0.14)",
      wordTint: [222, 246, 232]
    }
  };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // Fast deterministic PRNG (Mulberry32)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function colorGradePixel(r, g, b, theme, contrast, brightness, keepHue) {
    // Perceived luminance 0..1
    let lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    // Gently lift very deep shadows slightly so faint woven text still breathes in background
    const lifted = Math.max(lum, 0.045 * (1 - lum));
    let cLum = (lifted - 0.5) * contrast + 0.5;
    cLum = cLum * brightness;
    cLum = clamp(cLum, 0, 1);
    const curved = Math.pow(cLum, 0.88);

    let outR, outG, outB;
    if (curved < 0.48) {
      const t = curved / 0.48;
      outR = lerp(theme.shadow[0], theme.mid[0], t);
      outG = lerp(theme.shadow[1], theme.mid[1], t);
      outB = lerp(theme.shadow[2], theme.mid[2], t);
    } else {
      const t = (curved - 0.48) / 0.52;
      outR = lerp(theme.mid[0], theme.high[0], t);
      outG = lerp(theme.mid[1], theme.high[1], t);
      outB = lerp(theme.mid[2], theme.high[2], t);
    }

    // Retain true photo color warmth (rose-pink lips, honey skin, pearly white highlights)
    if (keepHue > 0) {
      const satBoost = 1.18;
      const avg = (r + g + b) / 3;
      const sr = clamp(avg + (r - avg) * satBoost, 0, 255);
      const sg = clamp(avg + (g - avg) * satBoost, 0, 255);
      const sb = clamp(avg + (b - avg) * satBoost, 0, 255);
      const k = keepHue * clamp(curved * 1.15, 0.15, 1);
      outR = lerp(outR, clamp(sr * brightness * 1.06, 0, 255), k);
      outG = lerp(outG, clamp(sg * brightness * 1.0, 0, 255), k);
      outB = lerp(outB, clamp(sb * brightness * 0.98, 0, 255), k);
    }

    // Push pure highlights toward luminous warm pearl-white (eye catchlight & earring)
    if (curved > 0.84) {
      const wt = (curved - 0.84) / 0.16;
      outR = lerp(outR, 255, wt * 0.65);
      outG = lerp(outG, 248, wt * 0.6);
      outB = lerp(outB, 236, wt * 0.55);
    }

    return [outR, outG, outB, curved];
  }

  class PortraitMosaicEngine {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");

      // Offscreen master buffers
      this.worldSize = 2100; // high-res mosaic workspace for crisp zoom & ~12k+ phrases
      this.worldW = 2100;
      this.worldH = 2100;

      this.textMaskCanvas = document.createElement("canvas");
      this.uniformWordsCanvas = document.createElement("canvas");
      this.mosaicCanvas = document.createElement("canvas");
      this.wordsOnlyCanvas = document.createElement("canvas");
      this.shadowMaskCanvas = document.createElement("canvas");
      this.bloomCanvas = document.createElement("canvas");
      this.brightTextCanvas = document.createElement("canvas");
      this.photoCanvas = document.createElement("canvas");

      this.rows = []; // [{ y, h, items: [{ x0, x1, lang, text, roman }] }]
      this.totalWords = 0;
      this.image = null;
      this.isSample = true;
      this.focalPoints = [
        { x: 0.49, y: 0.33, zoom: 3.15, label: "eyes" },
        { x: 0.44, y: 0.54, zoom: 2.95, label: "smile" },
        { x: 0.69, y: 0.43, zoom: 3.65, label: "pearl" }
      ];

      // Settings
      this.settings = {
        theme: "sepia",
        contrast: 1.35,
        brightness: 1.08,
        glow: 0.8,
        targetWords: 13500, // continuous slider 800..24000 (fewer words -> bigger font!)
        phraseMode: "60lang",
        customPhrase: "I love you",
        customWordPool: null
      };

      // Camera state (world coords normalized: focusX/focusY in 0..1, zoom=1 fits canvas zone)
      this.camera = {
        x: 0.5,
        y: 0.46,
        zoom: 1.08
      };

      // Render state driven by timeline/interactions
      this.state = {
        wordsOpacity: 1,       // uniform multilingual words visibility
        portraitOpacity: 1,    // sculpted words intensity
        morphProgress: 1,      // 0 = all words uniformly lit, 1 = shadows carved & highlights lit by words
        vignetteBoost: 0,
        lensActive: false,
        lensX: 0.5,            // normalized in world 0..1
        lensY: 0.45,
        lensRadius: 0.085,     // normalized world radius
        lensIntensity: 1
      };

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = 400;
      this.viewH = 520;
    }

    getTheme() {
      return THEMES[this.settings.theme] || THEMES.sepia;
    }

    setSize(w, h) {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.viewW = Math.max(10, Math.round(w));
      this.viewH = Math.max(10, Math.round(h));
      this.canvas.width = Math.round(this.viewW * this.dpr);
      this.canvas.height = Math.round(this.viewH * this.dpr);
    }

    async loadImage(src, isSample = false) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          this.image = img;
          this.isSample = isSample;
          if (isSample && window.SAMPLE_FOCAL_POINTS) {
            this.focalPoints = window.SAMPLE_FOCAL_POINTS.map((p) => ({ ...p }));
          } else {
            this.focalPoints = this.detectFocalPoints(img);
          }
          this.rebuildAll();
          resolve(img);
        };
        img.onerror = reject;
        img.src = src;
      });
    }

    detectFocalPoints(img) {
      // Sample 48x48 luminance + local contrast to find 3 interesting face/highlight points
      const s = 48;
      const c = document.createElement("canvas");
      c.width = s;
      c.height = s;
      const g = c.getContext("2d");
      this.drawCover(g, img, s, s);
      const data = g.getImageData(0, 0, s, s).data;
      const lum = new Float32Array(s * s);
      for (let i = 0; i < s * s; i++) {
        lum[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
      }

      const candidates = [];
      for (let y = 8; y < s - 10; y += 2) {
        for (let x = 8; x < s - 8; x += 2) {
          const i = y * s + x;
          const dx = Math.abs(lum[i + 1] - lum[i - 1]);
          const dy = Math.abs(lum[i + s] - lum[i - s]);
          const edge = dx + dy;
          // Favor bright features near portrait sweet spot
          const dist = Math.hypot(x / s - 0.5, y / s - 0.42);
          const weight = Math.max(0.15, 1.1 - dist * 1.45);
          const score = (edge * 1.6 + lum[i] * 0.65) * weight;
          candidates.push({ x: x / s, y: y / s, score });
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      const picked = [];
      for (const cand of candidates) {
        if (picked.length >= 3) break;
        const tooClose = picked.some((p) => Math.hypot(p.x - cand.x, p.y - cand.y) < 0.17);
        if (!tooClose) {
          picked.push({
            x: cand.x,
            y: cand.y,
            zoom: picked.length === 2 ? 3.2 : 2.9,
            label: ["focus", "smile", "detail"][picked.length]
          });
        }
      }
      while (picked.length < 3) {
        picked.push({ x: 0.45 + picked.length * 0.08, y: 0.36 + picked.length * 0.08, zoom: 2.8, label: "detail" });
      }
      return picked;
    }

    drawCover(ctx, img, w, h) {
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const ox = (w - dw) * 0.5;
      // Slightly favor upper portion for portraits
      const oy = (h - dh) * (ih > iw ? 0.25 : 0.42);
      ctx.drawImage(img, ox, oy, dw, dh);
    }

    rebuildAll() {
      if (!this.image) return;
      this.rebuildTextMask();
      this.rebuildShadedMosaic();
    }

    rebuildTextMask() {
      const W = this.worldW;
      const H = this.worldH;
      this.textMaskCanvas.width = W;
      this.textMaskCanvas.height = H;
      this.uniformWordsCanvas.width = W;
      this.uniformWordsCanvas.height = H;

      const mCtx = this.textMaskCanvas.getContext("2d");
      const uCtx = this.uniformWordsCanvas.getContext("2d");
      mCtx.clearRect(0, 0, W, H);
      uCtx.clearRect(0, 0, W, H);

      const theme = this.getTheme();
      // Continuous inverse scaling: wordCount ∝ 1 / fontSize²  =>  fontSize = refFont * √(refCount / targetWords)
      const targetWords = clamp(Number(this.settings.targetWords) || 13500, 400, 30000);
      const refCount = 13731;
      const refFont = 7.0;
      const computedFs = clamp(refFont * Math.sqrt(refCount / targetWords), 5.0, 44.0);
      const densityCfg = {
        fontSize: computedFs,
        rowH: computedFs * 1.07,
        seed: 77
      };

      const rand = mulberry32(densityCfg.seed);
      const customPool = Array.isArray(this.settings.customWordPool) && this.settings.customWordPool.length > 0
        ? this.settings.customWordPool
        : null;
      const langs = customPool || window.LOVE_LANGUAGES || [["English", "I love you", ""]];
      const useCustom = this.settings.phraseMode === "custom";
      const customText = (this.settings.customPhrase || "I love you").trim() || "I love you";

      // Prepare shuffled deck for rich variety
      let deck = [];
      const refillDeck = () => {
        deck = langs.map((item, idx) => idx);
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          const tmp = deck[i];
          deck[i] = deck[j];
          deck[j] = tmp;
        }
      };
      refillDeck();

      const fontFamily = '"Cormorant Garamond", "Georgia", "Times New Roman", "Noto Serif", serif';
      mCtx.textBaseline = "middle";
      uCtx.textBaseline = "middle";

      this.rows = [];
      let count = 0;

      // Two slightly staggered passes emulate woven horizontal letterpress texture from the reel
      const stepY = densityCfg.rowH;
      for (let y = stepY * 0.5; y < H + stepY; y += stepY) {
        const items = [];
        let x = -rand() * 55;
        const sizeJitter = 0.94 + rand() * 0.14;
        const fs = densityCfg.fontSize * sizeJitter;
        const weight = rand() > 0.65 ? "600" : "500";
        const italic = rand() > 0.78 ? "italic " : "";
        const fontStr = `${italic}${weight} ${fs.toFixed(2)}px ${fontFamily}`;

        mCtx.font = fontStr;
        uCtx.font = fontStr;

        while (x < W + 24) {
          if (deck.length === 0) refillDeck();
          const idx = deck.pop();
          const entry = useCustom
            ? [customText, customText, ""]
            : langs[idx];
          const text = entry[1];
          const gap = fs * (0.45 + rand() * 0.25);
          const tw = mCtx.measureText(text).width;

          const yOff = (rand() - 0.5) * 1.1;
          // Solid white mask for photo shading
          mCtx.fillStyle = `rgba(255, 255, 255, ${(0.88 + rand() * 0.12).toFixed(2)})`;
          mCtx.fillText(text, x, y + yOff);

          // Uniform multilingual wall for Stages 2 & 3
          const ua = (0.34 + rand() * 0.58).toFixed(2);
          uCtx.fillStyle = `rgba(${theme.wordTint[0]}, ${theme.wordTint[1]}, ${theme.wordTint[2]}, ${ua})`;
          uCtx.fillText(text, x, y + yOff);

          if (x + tw > 0 && x < W && y > 0 && y < H) {
            items.push({
              x0: x,
              x1: x + tw,
              lang: useCustom ? "Your phrase" : entry[0],
              text: entry[1],
              roman: entry[2] || ""
            });
            count++;
          }
          x += tw + gap;
        }
        this.rows.push({ y, h: stepY, items });
      }

      // Add a crisp subtle second-layer offset pass only for dense micro-text (keeps large words razor sharp)
      if (densityCfg.fontSize <= 14) {
        mCtx.save();
        mCtx.globalAlpha = 0.28;
        mCtx.drawImage(this.textMaskCanvas, 2.2, 0.7);
        mCtx.restore();
      }

      this.totalWords = count;
    }

    rebuildShadedMosaic() {
      if (!this.image) return;
      const W = this.worldW;
      const H = this.worldH;
      const theme = this.getTheme();

      // 1. Draw & color-grade photo buffer
      this.photoCanvas.width = W;
      this.photoCanvas.height = H;
      const pCtx = this.photoCanvas.getContext("2d");
      pCtx.fillStyle = `rgb(${theme.bg[0]}, ${theme.bg[1]}, ${theme.bg[2]})`;
      pCtx.fillRect(0, 0, W, H);
      this.drawCover(pCtx, this.image, W, H);

      const imgData = pCtx.getImageData(0, 0, W, H);
      const d = imgData.data;
      const contrast = this.settings.contrast;
      const brightness = this.settings.brightness;
      const keepHue = this.settings.theme === "sepia" ? 0.56 : this.settings.theme === "rose" ? 0.4 : 0.1;

      // Save a compact 64x64 color map for dynamic color-matched glow lens (rose on lips, gold on cheek, white on pearl)
      const sc = document.createElement("canvas");
      sc.width = 64;
      sc.height = 64;
      const sCtx = sc.getContext("2d");
      this.drawCover(sCtx, this.image, 64, 64);
      this.lensColorData = sCtx.getImageData(0, 0, 64, 64).data;

      // Also build highlight-only glow map on downscaled bloom buffer
      for (let i = 0; i < d.length; i += 4) {
        const [or, og, ob] = colorGradePixel(
          d[i], d[i + 1], d[i + 2],
          theme, contrast, brightness, keepHue
        );
        d[i] = or;
        d[i + 1] = og;
        d[i + 2] = ob;
      }
      pCtx.putImageData(imgData, 0, 0);

      // 2. Build masked typographic portrait canvas
      this.mosaicCanvas.width = W;
      this.mosaicCanvas.height = H;
      const cCtx = this.mosaicCanvas.getContext("2d");
      cCtx.fillStyle = `rgb(${theme.bg[0]}, ${theme.bg[1]}, ${theme.bg[2]})`;
      cCtx.fillRect(0, 0, W, H);

      // Very subtle woven ghost-text layer across the entire dark background (matches reel fabric texture)
      cCtx.save();
      cCtx.globalAlpha = 0.085;
      cCtx.drawImage(this.uniformWordsCanvas, 0, 0);
      cCtx.restore();

      // Whisper-light tonal base (0.06) so the words themselves unambiguously sculpt the portrait
      cCtx.save();
      cCtx.globalAlpha = 0.06;
      cCtx.drawImage(this.photoCanvas, 0, 0);
      cCtx.restore();

      // Main crisp typographic portrait layer (photo clipped to sharp words)
      const wordsLayer = document.createElement("canvas");
      wordsLayer.width = W;
      wordsLayer.height = H;
      const wlCtx = wordsLayer.getContext("2d");
      wlCtx.drawImage(this.textMaskCanvas, 0, 0);
      wlCtx.globalCompositeOperation = "source-in";
      wlCtx.drawImage(this.photoCanvas, 0, 0);

      // Keep pure words-only buffer for seamless word-carving luminance morph
      this.wordsOnlyCanvas.width = W;
      this.wordsOnlyCanvas.height = H;
      const woCtx = this.wordsOnlyCanvas.getContext("2d");
      woCtx.clearRect(0, 0, W, H);
      woCtx.drawImage(wordsLayer, 0, 0);
      woCtx.globalCompositeOperation = "screen";
      woCtx.globalAlpha = 0.56 * Math.max(0.45, this.settings.glow);
      woCtx.drawImage(wordsLayer, 0, 0);

      // Build inverted shadow-carving mask (opaque dark espresso in shadows, transparent in bright highlights)
      const smSize = 384;
      this.shadowMaskCanvas.width = smSize;
      this.shadowMaskCanvas.height = smSize;
      const smCtx = this.shadowMaskCanvas.getContext("2d");
      smCtx.drawImage(this.photoCanvas, 0, 0, smSize, smSize);
      const smData = smCtx.getImageData(0, 0, smSize, smSize);
      const sd = smData.data;
      for (let i = 0; i < sd.length; i += 4) {
        const lum = (0.299 * sd[i] + 0.587 * sd[i + 1] + 0.114 * sd[i + 2]) / 255;
        // Dark pixels carve away uniform words; bright skin/eyes/pearl stay luminous
        const shadowAlpha = clamp(Math.pow(1 - lum, 1.35) * 255, 0, 245);
        sd[i] = theme.bg[0];
        sd[i + 1] = theme.bg[1];
        sd[i + 2] = theme.bg[2];
        sd[i + 3] = shadowAlpha;
      }
      smCtx.putImageData(smData, 0, 0);

      // Draw slightly amplified luminous text pass
      cCtx.save();
      cCtx.globalAlpha = 1.0;
      cCtx.drawImage(wordsLayer, 0, 0);
      cCtx.restore();

      // Extra screen pass boosts bright skin/eyes/pearl highlights purely on the words themselves
      cCtx.save();
      cCtx.globalCompositeOperation = "screen";
      cCtx.globalAlpha = 0.62 * Math.max(0.4, this.settings.glow);
      cCtx.drawImage(wordsLayer, 0, 0);
      cCtx.restore();

      // 3. Build bright highlight canvas for interactive hover glow lens
      this.brightTextCanvas.width = W;
      this.brightTextCanvas.height = H;
      const btCtx = this.brightTextCanvas.getContext("2d");
      btCtx.drawImage(wordsLayer, 0, 0);
      btCtx.globalCompositeOperation = "screen";
      btCtx.globalAlpha = 0.9;
      btCtx.drawImage(wordsLayer, 0, 0);
      btCtx.fillStyle = theme.lensInner;
      btCtx.globalCompositeOperation = "source-atop";
      btCtx.fillRect(0, 0, W, H);

      // 4. Downscaled blurred bloom buffer (soft candlelight halo)
      const bw = 320;
      const bh = 320;
      this.bloomCanvas.width = bw;
      this.bloomCanvas.height = bh;
      const bCtx = this.bloomCanvas.getContext("2d");
      bCtx.clearRect(0, 0, bw, bh);
      try {
        bCtx.filter = "blur(10px) brightness(1.18)";
      } catch (_) {}
      bCtx.drawImage(wordsLayer, 0, 0, bw, bh);
      try {
        bCtx.filter = "none";
      } catch (_) {}
    }

    // Compute world -> view rectangle mapping for current camera & viewport
    getCameraTransform(viewW = this.viewW, viewH = this.viewH) {
      // Base scale covers viewport cleanly without empty bars
      const baseScale = Math.max(viewW / this.worldW, viewH / this.worldH);
      const scale = baseScale * this.camera.zoom;
      const drawW = this.worldW * scale;
      const drawH = this.worldH * scale;
      const dx = viewW * 0.5 - this.camera.x * this.worldW * scale;
      const dy = viewH * 0.5 - this.camera.y * this.worldH * scale;
      return { scale, drawW, drawH, dx, dy };
    }

    screenToWorld(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const t = this.getCameraTransform(rect.width, rect.height);
      const wx = (sx - t.dx) / t.scale;
      const wy = (sy - t.dy) / t.scale;
      return {
        sx,
        sy,
        wx,
        wy,
        nx: wx / this.worldW,
        ny: wy / this.worldH
      };
    }

    worldToScreen(nx, ny, viewW = this.viewW, viewH = this.viewH) {
      const t = this.getCameraTransform(viewW, viewH);
      return {
        sx: t.dx + nx * this.worldW * t.scale,
        sy: t.dy + ny * this.worldH * t.scale
      };
    }

    lookupWord(wx, wy) {
      if (!this.rows.length) return null;
      // Direct row estimate
      const rowH = this.rows[0].h;
      const idx = clamp(Math.floor(wy / rowH), 0, this.rows.length - 1);
      const row = this.rows[idx];
      if (!row || !row.items.length) return null;

      // Binary search on items by x0
      const items = row.items;
      let lo = 0;
      let hi = items.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const it = items[mid];
        if (wx < it.x0) {
          hi = mid - 1;
        } else if (wx > it.x1) {
          lo = mid + 1;
        } else {
          return it;
        }
      }
      // Return nearest neighbor if hovering tiny gap between words
      const near = items[clamp(lo, 0, items.length - 1)];
      return near || null;
    }

    sampleLensColor(nx, ny) {
      const theme = this.getTheme();
      if (!this.lensColorData) return { inner: theme.lensInner, mid: theme.lensMid };
      const px = clamp(Math.floor(nx * 63), 0, 63);
      const py = clamp(Math.floor(ny * 63), 0, 63);
      const i = (py * 64 + px) * 4;
      let r = this.lensColorData[i];
      let g = this.lensColorData[i + 1];
      let b = this.lensColorData[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

        // Boost warmth & vibrancy while turning very bright spots (pearl/eye) into luminous pearl-white
        if (this.settings.theme === "sepia" || this.settings.theme === "rose") {
          const sat = 1.75;
          const avg = (r + g + b) / 3;
          r = clamp(avg + (r - avg) * sat + 42, 130, 255);
          g = clamp(avg + (g - avg) * sat + 8, 60, 246);
          b = clamp(avg + (b - avg) * sat + 8, 60, 238);
          if (lum > 0.62) {
            r = lerp(r, 255, 0.58);
            g = lerp(g, 246, 0.52);
            b = lerp(b, 232, 0.45);
          }
          return {
            inner: `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.62)`,
            mid: `rgba(${Math.round(r)}, ${Math.round(g * 0.85)}, ${Math.round(b * 0.82)}, 0.24)`
          };
        }
      return { inner: theme.lensInner, mid: theme.lensMid };
    }

    render(targetCtx = null, targetW = null, targetH = null) {
      const ctx = targetCtx || this.ctx;
      const isMain = !targetCtx;
      const W = targetW || this.viewW;
      const H = targetH || this.viewH;
      const theme = this.getTheme();

      ctx.save();
      if (isMain) {
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }

      // Strictly clip rendering to the target viewport so zoomed text never spills into lower video panels
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.clip();

      // Base espresso-black background
      ctx.fillStyle = `rgb(${theme.bg[0]}, ${theme.bg[1]}, ${theme.bg[2]})`;
      ctx.fillRect(0, 0, W, H);

      const t = this.getCameraTransform(W, H);

      // 1 & 2. Word-carving luminance morph:
      // The exact same rows of words dim in shadows & illuminate in highlights to FORM the portrait!
      const morph = clamp(this.state.morphProgress ?? (this.state.portraitOpacity > 0.5 ? 1 : 0), 0, 1);

      if (this.state.wordsOpacity > 0.01) {
        // Uniform glowing words layer (dims cleanly in shadows as morph climbs 0 -> 1!)
        ctx.save();
        ctx.globalAlpha = clamp(this.state.wordsOpacity, 0, 1) * (1 - clamp((morph - 0.55) / 0.45, 0, 1) * 0.88);
        ctx.drawImage(this.uniformWordsCanvas, t.dx, t.dy, t.drawW, t.drawH);
        ctx.restore();

        // Carve shadows directly out of those uniform words so the face silhouette emerges purely from text brightness!
        if (morph > 0.01 && this.shadowMaskCanvas.width > 0) {
          const carve = clamp(morph / 0.72, 0, 1);
          ctx.save();
          ctx.globalAlpha = carve * 0.95;
          ctx.drawImage(this.shadowMaskCanvas, t.dx, t.dy, t.drawW, t.drawH);
          ctx.restore();
        }
      }

      // Crisp true-color sculpted words illuminate cleanly across the exact same letter positions!
      if (this.state.portraitOpacity > 0.01) {
        const po = clamp(this.state.portraitOpacity, 0, 1);
        const wordsTarget = morph < 0.999 ? this.wordsOnlyCanvas : this.mosaicCanvas;
        ctx.save();
        ctx.globalAlpha = po;
        ctx.drawImage(wordsTarget, t.dx, t.dy, t.drawW, t.drawH);
        ctx.restore();

        if (this.settings.glow > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          ctx.globalAlpha = po * 0.42 * this.settings.glow;
          ctx.drawImage(this.bloomCanvas, t.dx, t.dy, t.drawW, t.drawH);
          ctx.restore();
        }
      }

      // 3. Interactive / Cinematic local glow lens around cursor or focal point
      if (this.state.lensActive && this.state.lensIntensity > 0.01) {
        const lx = t.dx + this.state.lensX * this.worldW * t.scale;
        const ly = t.dy + this.state.lensY * this.worldH * t.scale;
        const radius = this.state.lensRadius * this.worldW * t.scale;
        const intensity = clamp(this.state.lensIntensity, 0, 1.25);
        const lc = this.sampleLensColor(this.state.lensX, this.state.lensY);

        // Soft color-matched radial bloom (rose on lips, gold on cheek, white-gold on pearl!)
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const g = ctx.createRadialGradient(lx, ly, radius * 0.05, lx, ly, radius * 1.85);
        g.addColorStop(0, lc.inner);
        g.addColorStop(0.36, lc.mid);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.globalAlpha = 0.92 * intensity * Math.max(0.45, this.settings.glow);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, radius * 1.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Feathered text highlight lens (NO hard cutout edge — soft radial alpha mask!)
        const rx = Math.max(40, Math.round(radius * 1.65));
        const ry = Math.max(30, Math.round(radius * 1.2));
        if (!this.lensMaskCanvas) {
          this.lensMaskCanvas = document.createElement("canvas");
        }
        const lw = rx * 2;
        const lh = ry * 2;
        if (this.lensMaskCanvas.width !== lw || this.lensMaskCanvas.height !== lh) {
          this.lensMaskCanvas.width = lw;
          this.lensMaskCanvas.height = lh;
        }
        const lmCtx = this.lensMaskCanvas.getContext("2d");
        lmCtx.clearRect(0, 0, lw, lh);
        lmCtx.globalCompositeOperation = "source-over";
        lmCtx.drawImage(this.brightTextCanvas, t.dx - (lx - rx), t.dy - (ly - ry), t.drawW, t.drawH);

        // Apply smooth elliptical radial fade mask using destination-in
        lmCtx.save();
        lmCtx.globalCompositeOperation = "destination-in";
        lmCtx.translate(rx, ry);
        lmCtx.scale(1, ry / rx);
        const maskGrad = lmCtx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
        maskGrad.addColorStop(0, "rgba(255,255,255,1)");
        maskGrad.addColorStop(0.42, "rgba(255,255,255,0.68)");
        maskGrad.addColorStop(0.75, "rgba(255,255,255,0.22)");
        maskGrad.addColorStop(1, "rgba(255,255,255,0)");
        lmCtx.fillStyle = maskGrad;
        lmCtx.beginPath();
        lmCtx.arc(0, 0, rx, 0, Math.PI * 2);
        lmCtx.fill();
        lmCtx.restore();

        ctx.save();
        ctx.globalCompositeOperation = "screen";
        ctx.globalAlpha = 0.88 * intensity;
        ctx.drawImage(this.lensMaskCanvas, lx - rx, ly - ry);
        ctx.restore();

        // Subtle crisp luminous dot right under touch point
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        const core = ctx.createRadialGradient(lx, ly, 0, lx, ly, radius * 0.28);
        core.addColorStop(0, "rgba(255, 250, 240, 0.72)");
        core.addColorStop(1, "rgba(255, 220, 180, 0)");
        ctx.globalAlpha = 0.7 * intensity;
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(lx, ly, radius * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Optional soft edge darkening during dramatic intro/transitions
      if (this.state.vignetteBoost > 0.01) {
        const vg = ctx.createRadialGradient(
          W * 0.5, H * 0.48, Math.min(W, H) * 0.14,
          W * 0.5, H * 0.5, Math.max(W, H) * 0.72
        );
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(1, `rgba(${theme.bg[0]}, ${theme.bg[1]}, ${theme.bg[2]}, ${clamp(this.state.vignetteBoost, 0, 0.92)})`);
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();
    }
  }

  window.PortraitMosaicEngine = PortraitMosaicEngine;
})();
