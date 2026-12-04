/**
 * Sub-pixel HTML5 Canvas ORP Renderer
 * Aligns the ORP character's geometric center strictly to canvas centerX
 * with HiDPI devicePixelRatio scaling and optional focus reticle guides.
 */
(function (global) {
  'use strict';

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
        showGuides: true
      };
      this.lastWord = '';
      this.lastOrpIndex = 0;

      this.resize();
      if (typeof ResizeObserver !== 'undefined') {
        this._ro = new ResizeObserver(() => {
          this.resize();
          this.render(this.lastWord, this.lastOrpIndex);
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
          await document.fonts.load(`${this.config.fontWeight} ${this.config.fontSize}px ${this.config.fontFamily}`, 'Türkçe şğüöçıİ');
        } catch (_) {
          // Ignore offline font load rejections; system fallback handles it
        }
      }
      this.render(this.lastWord, this.lastOrpIndex);
    }

    render(word, orpIndex = 0) {
      this.lastWord = word || '';
      this.lastOrpIndex = orpIndex;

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
        const railOffset = Math.max(46, this.config.fontSize * 0.82);
        const tickHeight = 14;

        ctx.save();
        ctx.strokeStyle = this.config.guideColor;
        ctx.lineWidth = 1.5;

        // Top & bottom horizontal rails
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(w * 0.14, centerY - railOffset);
        ctx.lineTo(w * 0.86, centerY - railOffset);
        ctx.moveTo(w * 0.14, centerY + railOffset);
        ctx.lineTo(w * 0.86, centerY + railOffset);
        ctx.stroke();

        // Exact ORP center vertical ticks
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

      if (!word) return;

      // Adaptive font scaling if a very wide word overflows canvas width
      let fontSize = this.config.fontSize;
      const maxAllowableWidth = w * 0.88;
      ctx.font = `${this.config.fontWeight} ${fontSize}px ${this.config.fontFamily}`;
      const fullWidth = ctx.measureText(word).width;
      if (fullWidth > maxAllowableWidth && fullWidth > 0) {
        fontSize = Math.max(20, Math.floor(fontSize * (maxAllowableWidth / fullWidth)));
        ctx.font = `${this.config.fontWeight} ${fontSize}px ${this.config.fontFamily}`;
      }

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';

      const safeIdx = Math.max(0, Math.min(orpIndex, word.length - 1));
      const leftPart = word.slice(0, safeIdx);
      const orpChar = word[safeIdx] || '';
      const rightPart = word.slice(safeIdx + 1);

      const leftWidth = ctx.measureText(leftPart).width;
      const orpWidth = ctx.measureText(orpChar).width;

      // Exact geometric center lock for the ORP character
      const startX = centerX - (leftWidth + orpWidth / 2);

      // Left portion
      if (leftPart) {
        ctx.fillStyle = this.config.textColor;
        ctx.fillText(leftPart, startX, centerY);
      }

      // Highlighted ORP focal character
      if (orpChar) {
        ctx.fillStyle = this.config.orpColor;
        ctx.fillText(orpChar, startX + leftWidth, centerY);
      }

      // Right portion
      if (rightPart) {
        ctx.fillStyle = this.config.textColor;
        ctx.fillText(rightPart, startX + leftWidth + orpWidth, centerY);
      }
    }
  }

  global.HizliOkuCanvas = { ORPCanvasRenderer };
})(window);
