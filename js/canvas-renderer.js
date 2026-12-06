/**
 * Sub-pixel HTML5 Canvas ORP & Parafoveal Renderer (v2)
 * - Aligns the ORP character's geometric center strictly to canvas centerX
 * - HiDPI devicePixelRatio scaling & crisp focus reticle guides
 * - Soft Crossfade opacity envelope & Micro-Breath ISI support
 * - Parafoveal prev/next ghost preview (0.22α / 0.30α) flanking the focal token
 */
(function (global) {
  'use strict';

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  class ORPCanvasRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.config = {
        fontFamily: "'Atkinson Hyperlegible', 'Segoe UI', sans-serif",
        fontSize: 56,
        fontWeight: 500,
        bgColor: '#0b0f17',
        textColor: '#e2e8f0',
        orpColor: '#ef4444',
        guideColor: '#334155',
        showGuides: true,
        showParafoveal: true
      };
      this.lastWord = '';
      this.lastOrpIndex = 0;
      this.lastRenderOptions = {};

      this.resize();
      if (typeof ResizeObserver !== 'undefined') {
        this._ro = new ResizeObserver(() => {
          this.resize();
          this.render(this.lastWord, this.lastOrpIndex, this.lastRenderOptions);
        });
        this._ro.observe(this.canvas.parentElement || this.canvas);
      }
    }

    resize() {
      const parent = this.canvas.parentElement;
      const cssWidth = parent ? parent.clientWidth : this.canvas.clientWidth || 640;
      const cssHeight = parent ? parent.clientHeight : this.canvas.clientHeight || 240;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);

      this.cssWidth = Math.max(200, cssWidth);
      this.cssHeight = Math.max(160, cssHeight);
      this.canvas.width = Math.round(this.cssWidth * dpr);
      this.canvas.height = Math.round(this.cssHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    async updateConfig(partial) {
      this.config = { ...this.config, ...partial };
      if (partial.fontFamily && document.fonts && document.fonts.load) {
        try {
          await document.fonts.load(
            `${this.config.fontWeight} ${this.config.fontSize}px ${this.config.fontFamily}`,
            'Türkçe şğüöçıİ'
          );
        } catch (_) {
          // System fallback handles offline font loading
        }
      }
      this.render(this.lastWord, this.lastOrpIndex, this.lastRenderOptions);
    }

    render(wordOrChunk, orpIndex = 0, options = {}) {
      this.lastWord = wordOrChunk || '';
      this.lastOrpIndex = orpIndex;
      this.lastRenderOptions = options || {};

      const ctx = this.ctx;
      const w = this.cssWidth;
      const h = this.cssHeight;
      const centerX = w / 2;
      const centerY = h / 2;

      // 1. Background
      ctx.fillStyle = this.config.bgColor;
      ctx.fillRect(0, 0, w, h);

      // 2. Focus Reticle Guides
      if (this.config.showGuides) {
        const railOffset = Math.max(46, this.config.fontSize * 0.84);
        const tickHeight = 14;

        ctx.save();
        ctx.strokeStyle = this.config.guideColor;
        ctx.lineWidth = 1.5;

        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(w * 0.12, centerY - railOffset);
        ctx.lineTo(w * 0.88, centerY - railOffset);
        ctx.moveTo(w * 0.12, centerY + railOffset);
        ctx.lineTo(w * 0.88, centerY + railOffset);
        ctx.stroke();

        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - railOffset);
        ctx.lineTo(centerX, centerY - railOffset + tickHeight);
        ctx.moveTo(centerX, centerY + railOffset);
        ctx.lineTo(centerX, centerY + railOffset - tickHeight);
        ctx.stroke();
        ctx.restore();
      }

      if (!wordOrChunk) return;

      // 3. Adaptive font scaling for wide words or multi-word chunks
      let fontSize = this.config.fontSize;
      const maxAllowableWidth = w * 0.84;
      ctx.font = `${this.config.fontWeight} ${fontSize}px ${this.config.fontFamily}`;
      let fullWidth = ctx.measureText(wordOrChunk).width;
      if (fullWidth > maxAllowableWidth && fullWidth > 0) {
        fontSize = Math.max(20, Math.floor(fontSize * (maxAllowableWidth / fullWidth)));
        ctx.font = `${this.config.fontWeight} ${fontSize}px ${this.config.fontFamily}`;
        fullWidth = ctx.measureText(wordOrChunk).width;
      }

      const safeIdx = Math.max(0, Math.min(orpIndex, wordOrChunk.length - 1));
      const leftPart = wordOrChunk.slice(0, safeIdx);
      const orpChar = wordOrChunk[safeIdx] || '';
      const rightPart = wordOrChunk.slice(safeIdx + 1);

      const leftWidth = ctx.measureText(leftPart).width;
      const orpWidth = ctx.measureText(orpChar).width;
      const startX = centerX - (leftWidth + orpWidth / 2);
      const endX = startX + fullWidth;

      // 4. Parafoveal Preview Ghosts (flanking previous & next tokens/chunks)
      const useParafoveal =
        options.showParafoveal !== undefined ? Boolean(options.showParafoveal) : Boolean(this.config.showParafoveal);
      const prevText = options.prevText || '';
      const nextText = options.nextText || '';

      if (useParafoveal && (prevText || nextText)) {
        const ghostSize = Math.max(13, Math.round(fontSize * 0.66));
        const gap = Math.max(20, Math.round(fontSize * 0.45));
        const margin = 16;

        ctx.save();
        ctx.font = `400 ${ghostSize}px ${this.config.fontFamily}`;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = this.config.textColor;

        const availLeft = startX - gap - margin;
        if (prevText && availLeft >= 24) {
          const fittedPrev = this._fitGhostText(ctx, prevText, availLeft, 'left');
          if (fittedPrev) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(margin, 0, Math.max(0, availLeft), h);
            ctx.clip();
            ctx.globalAlpha = 0.24;
            ctx.textAlign = 'right';
            ctx.fillText(fittedPrev, startX - gap, centerY);
            ctx.restore();
          }
        }

        const availRight = w - margin - (endX + gap);
        if (nextText && availRight >= 24) {
          const fittedNext = this._fitGhostText(ctx, nextText, availRight, 'right');
          if (fittedNext) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(endX + gap, 0, Math.max(0, availRight), h);
            ctx.clip();
            ctx.globalAlpha = 0.30;
            ctx.textAlign = 'left';
            ctx.fillText(fittedNext, endX + gap, centerY);
            ctx.restore();
          }
        }
        ctx.restore();
      }

      // 5. Focal Word / Chunk with Soft Crossfade Alpha Envelope
      const alpha = options.isIsiGap
        ? 0.08
        : typeof options.alpha === 'number'
          ? clamp(options.alpha, 0.05, 1.0)
          : 1.0;

      ctx.save();
      ctx.font = `${this.config.fontWeight} ${fontSize}px ${this.config.fontFamily}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.globalAlpha = alpha;

      if (leftPart) {
        ctx.fillStyle = this.config.textColor;
        ctx.fillText(leftPart, startX, centerY);
      }
      if (orpChar) {
        ctx.fillStyle = this.config.orpColor;
        ctx.fillText(orpChar, startX + leftWidth, centerY);
      }
      if (rightPart) {
        ctx.fillStyle = this.config.textColor;
        ctx.fillText(rightPart, startX + leftWidth + orpWidth, centerY);
      }
      ctx.restore();
    }

    _fitGhostText(ctx, text, maxWidth, side) {
      if (!text || maxWidth <= 0) return '';
      if (ctx.measureText(text).width <= maxWidth) return text;
      const ellipsis = '…';
      let lo = 1;
      let hi = text.length;
      let best = '';
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const candidate =
          side === 'left'
            ? ellipsis + text.slice(text.length - mid)
            : text.slice(0, mid) + ellipsis;
        if (ctx.measureText(candidate).width <= maxWidth) {
          best = candidate;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
      return best;
    }

    /**
     * Frame-accurate v2 renderer supporting Soft Crossfade (12ms easeOutCubic fade-in/out),
     * optional Micro-ISI separation gap, and flanking Parafoveal ghosts.
     */
    renderFrame(frame = {}) {
      const text =
        frame.text != null
          ? String(frame.text)
          : frame.item && frame.item.text != null
            ? String(frame.item.text)
            : '';
      const orpIndex =
        typeof frame.orpIndex === 'number'
          ? frame.orpIndex
          : frame.item && typeof frame.item.orpIndex === 'number'
            ? frame.item.orpIndex
            : 0;

      const durationMs = Math.max(40, frame.durationMs || 170);
      const progress01 = clamp(typeof frame.progress01 === 'number' ? frame.progress01 : 0.5, 0, 1);
      const transitionMode = frame.transitionMode || 'soft';
      const microIsiMs = frame.microIsiMs != null ? frame.microIsiMs : 0;
      const isPlaying = frame.isPlaying !== false;

      let alpha = 1.0;
      let isIsiGap = false;

      if (typeof frame.alpha === 'number') {
        alpha = clamp(frame.alpha, 0.05, 1.0);
        isIsiGap = Boolean(frame.isIsiGap);
      } else if (isPlaying && transitionMode !== 'hard' && transitionMode !== 'cut') {
        const elapsedMs = progress01 * durationMs;
        const isi = microIsiMs > 0 ? Math.min(microIsiMs, durationMs * 0.12) : 0;
        const activeDur = Math.max(1, durationMs - isi);
        const fadeMs = Math.min(12, activeDur * 0.25);

        if (isi > 0 && elapsedMs >= activeDur) {
          alpha = 0.08;
          isIsiGap = true;
        } else if (fadeMs > 1 && elapsedMs < fadeMs) {
          const t = clamp(elapsedMs / fadeMs, 0, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          alpha = 0.25 + 0.75 * eased;
        } else if (fadeMs > 1 && elapsedMs > activeDur - fadeMs) {
          const t = clamp((activeDur - elapsedMs) / fadeMs, 0, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          alpha = 0.25 + 0.75 * eased;
        }
      }

      this.render(text, orpIndex, {
        prevText: frame.prevText || '',
        nextText: frame.nextText || '',
        showParafoveal: frame.showParafoveal,
        alpha,
        isIsiGap
      });
    }
  }

  global.HizliOkuCanvas = { ORPCanvasRenderer };
})(window);
