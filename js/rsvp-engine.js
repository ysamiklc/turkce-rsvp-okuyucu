/**
 * Turkish RSVP + ORP Mathematical & Algorithmic Engine
 * - tr-TR locale-safe tokenization
 * - Turkish-optimized ORP index calculation with apostrophe protection
 * - Long-word (>13 letters) Turkish syllable splitting
 * - Dynamic cognitive/punctuation/length timing & 10-word warm-up ramp
 * - Zero-ISI drift-free requestAnimationFrame timing loop
 */
(function (global) {
  'use strict';

  const VOWELS = new Set(['a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü', 'A', 'E', 'I', 'İ', 'O', 'Ö', 'U', 'Ü']);
  const LETTER_RE = /[a-zçğıöşüA-ZÇĞIİÖŞÜ]/;
  const PURE_LETTERS_RE = /[a-zçğıöşüA-ZÇĞIİÖŞÜ0-9]/g;
  const LEADING_PUNCT_RE = /^[\s"“‘'([{«—–-]+/;
  const TRAILING_PUNCT_RE = /[\s"”’')\]}».,;:!?…—–-]+$/;

  function isVowel(ch) {
    return VOWELS.has(ch);
  }

  function isTurkishLetter(ch) {
    return LETTER_RE.test(ch);
  }

  /**
   * Computes Turkish-optimized ORP character index inside the full display token.
   * Apostrophes and punctuation are excluded from pure letter count L.
   * If the resulting index lands on an apostrophe ('), shifts right by 1.
   */
  function getTurkishORPIndex(rawWord) {
    if (!rawWord) return 0;

    // Collect indices of letters/digits excluding apostrophes and punctuation
    const coreIndices = [];
    for (let i = 0; i < rawWord.length; i++) {
      const ch = rawWord[i];
      if (ch === "'" || ch === '’') continue;
      if (/[a-zçğıöşüA-ZÇĞIİÖŞÜ0-9]/.test(ch)) {
        coreIndices.push(i);
      }
    }

    const L = coreIndices.length;
    if (L === 0) return 0;

    let orpRank = 0;
    if (L === 1) orpRank = 0;
    else if (L <= 5) orpRank = 1;
    else if (L <= 9) orpRank = 2;
    else if (L <= 13) orpRank = 3;
    else orpRank = 4;

    let charIdx = coreIndices[Math.min(orpRank, coreIndices.length - 1)];
    if ((rawWord[charIdx] === "'" || rawWord[charIdx] === '’') && charIdx + 1 < rawWord.length) {
      charIdx += 1;
    }
    return charIdx;
  }

  /**
   * Counts pure Turkish letters (excluding punctuation and apostrophes).
   */
  function countPureLetters(word) {
    const matches = word.match(/[a-zçğıöşüA-ZÇĞIİÖŞÜ]/g);
    return matches ? matches.length : 0;
  }

  /**
   * Finds the best Turkish syllable split point for a long word (>13 letters)
   * near characters 7-10 using Turkish syllable boundary rules:
   *   1) V - C1 C2 - V -> V C1 | C2 V
   *   2) V - C - V     -> V | C V
   */
  function findTurkishSyllableSplitIndex(word) {
    // Strip leading/trailing punctuation bounds
    const leadMatch = word.match(LEADING_PUNCT_RE);
    const leadLen = leadMatch ? leadMatch[0].length : 0;
    const trailMatch = word.match(TRAILING_PUNCT_RE);
    const trailLen = trailMatch ? trailMatch[0].length : 0;

    const coreEnd = word.length - trailLen;
    const core = word.slice(leadLen, coreEnd);
    if (core.length <= 13) return -1;

    // Candidate split positions inside core (around index 7..10)
    const candidates = [];
    for (let i = 3; i < core.length - 3; i++) {
      const prev = core[i - 1];
      const curr = core[i];
      if (!isTurkishLetter(prev) || !isTurkishLetter(curr)) continue;

      // V C1 | C2 V
      if (
        i >= 2 &&
        i + 1 < core.length &&
        isVowel(core[i - 2]) &&
        !isVowel(prev) &&
        !isVowel(curr) &&
        isVowel(core[i + 1])
      ) {
        candidates.push({ pos: i, score: Math.abs(i - 8.5) });
      }
      // V | C V
      else if (
        isVowel(prev) &&
        !isVowel(curr) &&
        i + 1 < core.length &&
        isVowel(core[i + 1])
      ) {
        candidates.push({ pos: i, score: Math.abs(i - 8.5) + 0.6 });
      }
    }

    // Prefer candidates within 6..11 range first
    const inTargetWindow = candidates.filter((c) => c.pos >= 6 && c.pos <= 11);
    const pool = inTargetWindow.length ? inTargetWindow : candidates;
    if (pool.length) {
      pool.sort((a, b) => a.score - b.score);
      return leadLen + pool[0].pos;
    }

    // Hard fallback at 9 if word has no standard vowel pattern
    return leadLen + Math.min(9, Math.floor(core.length / 2));
  }

  /**
   * Splits a single token into 1 or 2 segments if its pure letter length > 13.
   */
  function splitLongTurkishWord(rawWord) {
    if (countPureLetters(rawWord) <= 13) {
      return [rawWord];
    }
    const splitAt = findTurkishSyllableSplitIndex(rawWord);
    if (splitAt <= 0 || splitAt >= rawWord.length - 2) {
      return [rawWord];
    }
    const firstPart = rawWord.slice(0, splitAt) + '-';
    const secondPart = rawWord.slice(splitAt);
    // Recursively split if second part is still huge (>16 letters)
    if (countPureLetters(secondPart) > 16) {
      return [firstPart, ...splitLongTurkishWord(secondPart)];
    }
    return [firstPart, secondPart];
  }

  /**
   * Detects punctuation & cognitive modifiers for a token.
   */
  function classifyToken(text, isParagraphEnd, isHeading, isSentenceStart) {
    const pureMatch = text.match(PURE_LETTERS_RE);
    const pureLength = pureMatch ? pureMatch.length : text.length;

    // Punctuation multiplier
    let puncMultiplier = 1.0;
    let endsSentence = false;

    const trimmed = text.replace(/["”’')\]}»]+$/, '');
    if (isParagraphEnd || isHeading) {
      puncMultiplier = 2.8;
      endsSentence = /[.!?…]$/.test(trimmed) || isParagraphEnd || isHeading;
    } else if (/(\.\.\.|[.?!…])$/.test(trimmed)) {
      puncMultiplier = 2.2;
      endsSentence = true;
    } else if (/[,;:]$/.test(trimmed)) {
      puncMultiplier = 1.5;
    }

    // Length multiplier
    let lenMultiplier = 1.0;
    if (pureLength <= 3) lenMultiplier = 0.9;
    else if (pureLength <= 7) lenMultiplier = 1.0;
    else if (pureLength <= 10) lenMultiplier = 1.2;
    else lenMultiplier = 1.35;

    // Cognitive multiplier (numbers/dates/percentages & mid-sentence proper nouns)
    let cogMultiplier = 1.0;
    const cleanCore = text.replace(LEADING_PUNCT_RE, '').replace(TRAILING_PUNCT_RE, '');
    if (/\d/.test(cleanCore)) {
      cogMultiplier = 1.4;
    } else if (!isSentenceStart && cleanCore.length > 1) {
      const firstChar = cleanCore[0];
      if (
        isTurkishLetter(firstChar) &&
        firstChar === firstChar.toLocaleUpperCase('tr-TR') &&
        firstChar !== firstChar.toLocaleLowerCase('tr-TR')
      ) {
        cogMultiplier = 1.15;
      }
    }

    return {
      pureLength,
      lenMultiplier,
      puncMultiplier,
      cogMultiplier,
      endsSentence
    };
  }

  /**
   * Builds full tokenized document model:
   * - tokens[] (with sentenceIndex, paragraphIndex, orpIndex, timing multipliers)
   * - paragraphs[] (each with startToken, endToken, text, isHeading)
   * - sentences[] (each with startToken, endToken)
   * - toc[] (headings with title & tokenIndex)
   */
  function buildDocumentTokens(parsedDoc, options = {}) {
    const enableSyllableSplit = options.syllableSplit !== false;
    const tokens = [];
    const paragraphs = [];
    const sentences = [];
    const toc = [];

    let sentenceStartToken = 0;
    let currentSentenceIdx = 0;
    let isNextSentenceStart = true;

    const rawParagraphs = parsedDoc.paragraphs || [];
    for (let pIdx = 0; pIdx < rawParagraphs.length; pIdx++) {
      const p = rawParagraphs[pIdx];
      const rawWords = (p.text || '').trim().split(/\s+/).filter(Boolean);
      if (!rawWords.length) continue;

      const paraStartToken = tokens.length;
      if (p.isHeading) {
        toc.push({
          title: p.text,
          level: p.level || 1,
          tokenIndex: paraStartToken,
          paragraphIndex: paragraphs.length
        });
      }

      for (let wIdx = 0; wIdx < rawWords.length; wIdx++) {
        const rawWord = rawWords[wIdx];
        const isLastWordInPara = wIdx === rawWords.length - 1;
        const segments = enableSyllableSplit ? splitLongTurkishWord(rawWord) : [rawWord];

        for (let sIdx = 0; sIdx < segments.length; sIdx++) {
          const seg = segments[sIdx];
          const isFinalSegOfWord = sIdx === segments.length - 1;
          const isParaEnd = isLastWordInPara && isFinalSegOfWord;

          const meta = classifyToken(
            seg,
            isParaEnd,
            Boolean(p.isHeading && isParaEnd),
            isNextSentenceStart && sIdx === 0
          );

          const token = {
            index: tokens.length,
            text: seg,
            rawWord,
            orpIndex: getTurkishORPIndex(seg),
            paragraphIndex: paragraphs.length,
            sentenceIndex: currentSentenceIdx,
            isHeading: Boolean(p.isHeading),
            isParagraphEnd: isParaEnd,
            pureLength: meta.pureLength,
            lenMultiplier: meta.lenMultiplier,
            puncMultiplier: meta.puncMultiplier,
            cogMultiplier: meta.cogMultiplier
          };
          tokens.push(token);

          if (meta.endsSentence) {
            sentences.push({
              index: currentSentenceIdx,
              startToken: sentenceStartToken,
              endToken: token.index
            });
            currentSentenceIdx++;
            sentenceStartToken = tokens.length;
            isNextSentenceStart = true;
          } else {
            isNextSentenceStart = false;
          }
        }
      }

      paragraphs.push({
        index: paragraphs.length,
        text: p.text,
        isHeading: Boolean(p.isHeading),
        level: p.level || 0,
        startToken: paraStartToken,
        endToken: tokens.length - 1
      });
    }

    // Close trailing open sentence
    if (sentenceStartToken < tokens.length) {
      sentences.push({
        index: currentSentenceIdx,
        startToken: sentenceStartToken,
        endToken: tokens.length - 1
      });
    }

    return {
      title: parsedDoc.title || 'Adsız Belge',
      format: parsedDoc.format || 'Metin',
      tokens,
      paragraphs,
      sentences,
      toc
    };
  }

  /**
   * Computes exact display duration in milliseconds for a token.
   */
  function calculateDisplayDurationMs(token, targetWPM, warmupStep, options = {}) {
    let effectiveWPM = targetWPM;
    if (options.warmup && warmupStep > 0 && warmupStep <= 10) {
      effectiveWPM = targetWPM * (0.5 + 0.5 * (warmupStep / 10));
    }
    const tBase = 60000 / Math.max(50, effectiveWPM);

    if (options.dynamicTiming === false) {
      return tBase;
    }

    return tBase * token.lenMultiplier * token.puncMultiplier * token.cogMultiplier;
  }

  /**
   * Drift-free Zero-ISI requestAnimationFrame RSVP Loop
   */
  class RSVPLoop {
    constructor({ onRenderToken, onFinish, onStateChange }) {
      this.onRenderToken = onRenderToken;
      this.onFinish = onFinish;
      this.onStateChange = onStateChange;

      this.isPlaying = false;
      this.rafId = null;
      this.lastFrameTime = 0;
      this.elapsedMs = 0;
      this.warmupCounter = 0;
      this.currentDurationMs = 150;

      this.tokens = [];
      this.sentences = [];
      this.currentIndex = 0;
      this.targetWPM = 350;
      this.options = {
        dynamicTiming: true,
        warmup: true
      };
    }

    setDocument(tokens, sentences, startIndex = 0) {
      this.stop(false);
      this.tokens = tokens || [];
      this.sentences = sentences || [];
      this.currentIndex = Math.max(0, Math.min(startIndex, Math.max(0, this.tokens.length - 1)));
      this.emitCurrent();
    }

    setSpeed(wpm) {
      this.targetWPM = Math.max(100, Math.min(1200, wpm));
      if (this.tokens[this.currentIndex]) {
        this.currentDurationMs = calculateDisplayDurationMs(
          this.tokens[this.currentIndex],
          this.targetWPM,
          this.warmupCounter,
          this.options
        );
      }
    }

    setOptions(opts) {
      this.options = { ...this.options, ...opts };
    }

    seek(index) {
      if (!this.tokens.length) return;
      this.currentIndex = Math.max(0, Math.min(index, this.tokens.length - 1));
      this.elapsedMs = 0;
      if (this.isPlaying) {
        this.warmupCounter = this.options.warmup ? 1 : 0;
      }
      this.emitCurrent();
    }

    start() {
      if (!this.tokens.length || this.isPlaying) return;
      if (this.currentIndex >= this.tokens.length - 1 && this.tokens.length > 1) {
        this.currentIndex = 0;
      }
      this.isPlaying = true;
      this.elapsedMs = 0;
      this.warmupCounter = this.options.warmup ? 1 : 0;
      this.lastFrameTime = performance.now();
      this.emitCurrent();
      if (this.onStateChange) this.onStateChange(true, this.getEffectiveWPM());
      this.rafId = requestAnimationFrame((ts) => this.tick(ts));
    }

    pause(smartRewind = true) {
      if (!this.isPlaying) return;
      this.isPlaying = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.warmupCounter = 0;

      // Smart Rewind: jump back to start of current sentence
      if (smartRewind && this.tokens[this.currentIndex]) {
        const sIdx = this.tokens[this.currentIndex].sentenceIndex;
        const sentence = this.sentences[sIdx];
        if (sentence) {
          this.currentIndex = sentence.startToken;
        }
      }

      this.emitCurrent();
      if (this.onStateChange) this.onStateChange(false, this.targetWPM);
    }

    stop(rewind = false) {
      if (this.isPlaying) {
        this.pause(rewind);
      } else {
        this.warmupCounter = 0;
      }
    }

    toggle() {
      if (this.isPlaying) this.pause(true);
      else this.start();
    }

    prevSentence() {
      if (!this.tokens.length) return;
      const curTok = this.tokens[this.currentIndex];
      const curSent = this.sentences[curTok.sentenceIndex];
      if (curSent && this.currentIndex > curSent.startToken + 1) {
        this.seek(curSent.startToken);
      } else if (curTok.sentenceIndex > 0) {
        this.seek(this.sentences[curTok.sentenceIndex - 1].startToken);
      } else {
        this.seek(0);
      }
    }

    nextSentence() {
      if (!this.tokens.length) return;
      const curTok = this.tokens[this.currentIndex];
      if (curTok.sentenceIndex + 1 < this.sentences.length) {
        this.seek(this.sentences[curTok.sentenceIndex + 1].startToken);
      } else {
        this.seek(this.tokens.length - 1);
      }
    }

    getEffectiveWPM() {
      if (this.isPlaying && this.options.warmup && this.warmupCounter > 0 && this.warmupCounter <= 10) {
        return Math.round(this.targetWPM * (0.5 + 0.5 * (this.warmupCounter / 10)));
      }
      return this.targetWPM;
    }

    emitCurrent() {
      const token = this.tokens[this.currentIndex] || null;
      if (token) {
        this.currentDurationMs = calculateDisplayDurationMs(
          token,
          this.targetWPM,
          this.warmupCounter,
          this.options
        );
      }
      if (this.onRenderToken) {
        this.onRenderToken(token, this.currentIndex, this.getEffectiveWPM(), this.warmupCounter > 0 && this.warmupCounter <= 10);
      }
    }

    tick(timestamp) {
      if (!this.isPlaying) return;

      const delta = timestamp - this.lastFrameTime;
      this.lastFrameTime = timestamp;
      // Guard against huge delta after tab backgrounding
      this.elapsedMs += Math.min(delta, 250);

      while (this.elapsedMs >= this.currentDurationMs) {
        this.elapsedMs -= this.currentDurationMs;
        this.currentIndex++;

        if (this.currentIndex >= this.tokens.length) {
          this.currentIndex = this.tokens.length - 1;
          this.isPlaying = false;
          this.warmupCounter = 0;
          this.emitCurrent();
          if (this.onStateChange) this.onStateChange(false, this.targetWPM);
          if (this.onFinish) this.onFinish();
          return;
        }

        if (this.warmupCounter > 0 && this.warmupCounter <= 10) {
          this.warmupCounter++;
          if (this.warmupCounter > 10) this.warmupCounter = 0;
        }

        const nextTok = this.tokens[this.currentIndex];
        this.currentDurationMs = calculateDisplayDurationMs(
          nextTok,
          this.targetWPM,
          this.warmupCounter,
          this.options
        );
        this.emitCurrent();
      }

      this.rafId = requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  global.HizliOkuEngine = {
    getTurkishORPIndex,
    splitLongTurkishWord,
    buildDocumentTokens,
    calculateDisplayDurationMs,
    RSVPLoop
  };
})(window);
