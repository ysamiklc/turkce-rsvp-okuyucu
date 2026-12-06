/**
 * HızlıOku v2 Bilingual RSVP, Chunking & Guided Pacer Engine
 * - Automatic or manual Turkish ('tr') / English ('en') linguistic rules
 * - Turkish syllable splitting (>13 letters) vs. English compound-only splitting
 * - Abbreviation guard (Dr., Mr., U.S., e.g., i.e., vb., vs.) & dash pause folding
 * - Normalized timing budget with capped multipliers & minimum readability floor
 * - Three synchronized reading modes: 'guided', 'chunk', 'rsvp'
 * - Continuous requestAnimationFrame loop with Soft Crossfade & Micro-Breath ISI
 * - Bounded Smart Rewind on pause (max 4 words inside current sentence)
 */
(function (global) {
  'use strict';

  const VOWELS = new Set([
    'a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü',
    'A', 'E', 'I', 'İ', 'O', 'Ö', 'U', 'Ü'
  ]);
  const LETTER_RE = /[a-zçğıöşüA-ZÇĞIİÖŞÜ]/;
  const PURE_LETTERS_RE = /[a-zçğıöşüA-ZÇĞIİÖŞÜ0-9]/g;
  const TURKISH_DIACRITICS_RE = /[çğıöşüÇĞİÖŞÜ]/g;
  const LEADING_PUNCT_RE = /^[\s"“‘'([{«—–-]+/;
  const TRAILING_PUNCT_RE = /[\s"”’')\]}».,;:!?…—–-]+$/;
  const STANDALONE_DASH_RE = /^[—–\-•·]+$/;

  const TR_STOPWORDS = new Set([
    've', 'bir', 'bu', 'için', 'ile', 'da', 'de', 'ki', 'ne', 'ama', 'çok',
    'daha', 'gibi', 'olarak', 'olan', 'her', 'en', 'var', 'yok', 'kadar',
    'sonra', 'önce', 'göre', 'ancak', 'veya', 'ise', 'hem', 'ya', 'şu', 'o'
  ]);

  const EN_STOPWORDS = new Set([
    'the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'is', 'are', 'was',
    'were', 'be', 'been', 'by', 'for', 'with', 'from', 'as', 'or', 'and',
    'that', 'this', 'it', 'its', 'but', 'if', 'not', 'can', 'will', 'has', 'have'
  ]);

  const EN_DETECT_WORDS = new Set([
    'the', 'a', 'an', 'of', 'to', 'in', 'on', 'at', 'is', 'are', 'was',
    'were', 'be', 'been', 'by', 'for', 'with', 'from', 'as', 'or', 'and',
    'that', 'this', 'it', 'its', 'but', 'if', 'not', 'can', 'will', 'has', 'have',
    'they', 'we', 'you', 'our', 'their', 'which', 'what', 'when', 'where', 'who'
  ]);

  // Case-insensitive non-sentence-ending abbreviations (plus case-sensitive Ms.)
  const ABBREVIATIONS_CI = new Set([
    'dr.', 'mr.', 'mrs.', 'prof.', 'sr.', 'jr.', 'st.', 'vs.', 'etc.',
    'e.g.', 'i.e.', 'u.s.', 'u.k.', 'fig.', 'no.', 'vol.', 'inc.', 'ltd.',
    'approx.', 'ca.', 'gen.', 'col.', 'gov.', 'rev.', 'hon.', 'pres.',
    'doç.', 'yrd.', 'av.', 'arb.', 'alb.', 'yb.', 'bnb.',
    'yzb.', 'vb.', 'bkz.', 'örn.', 'yy.', 'sf.', 's.', 'mad.', 'tel.',
    'ph.d.', 'm.sc.', 'a.ş.'
  ]);

  const EN_PREFIXES = ['counter', 'inter', 'super', 'trans', 'under', 'over', 'multi', 'hyper', 'micro', 'macro', 'sub', 'non', 'pre', 'anti', 'post'];
  const EN_SUFFIXES = ['ization', 'ational', 'fulness', 'lessness', 'ability', 'ibility', 'mental', 'graphy', 'ology', 'lessly', 'ness', 'tion', 'sion', 'ment'];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function isVowel(ch) {
    return VOWELS.has(ch);
  }

  function isLetter(ch) {
    return LETTER_RE.test(ch);
  }

  function countPureLetters(word) {
    const matches = word.match(/[a-zçğıöşüA-ZÇĞIİÖŞÜ]/g);
    return matches ? matches.length : 0;
  }

  function stripOuterPunct(text) {
    return text.replace(LEADING_PUNCT_RE, '').replace(TRAILING_PUNCT_RE, '');
  }

  function isAbbreviationToken(rawToken) {
    const cleaned = rawToken.replace(/^[\s"“‘'([{«]+/, '').replace(/["”’')\]}»,;:!?]+$/, '');
    if (!cleaned || !cleaned.endsWith('.')) return false;
    if (cleaned === 'Ms.') return true;
    const lower = cleaned.toLowerCase();
    if (ABBREVIATIONS_CI.has(lower)) return true;
    // Multi-period acronyms like U.S. or e.g. or single uppercase initial J.
    if (/^([a-zA-ZçğıöşüÇĞIİÖŞÜ]\.){2,}$/.test(cleaned)) return true;
    if (/^[A-ZÇĞIİÖŞÜ]\.$/.test(cleaned)) return true;
    return false;
  }

  /**
   * Detects whether a passage is predominantly Turkish ('tr') or English ('en').
   */
  function detectLanguage(text) {
    if (!text || !text.trim()) return 'tr';
    const sample = text.slice(0, 2400);
    const diacritics = (sample.match(TURKISH_DIACRITICS_RE) || []).length;
    const words = sample.toLowerCase().split(/\s+/).filter(Boolean);
    let trHits = 0;
    let enHits = 0;

    for (let i = 0; i < words.length; i++) {
      const clean = stripOuterPunct(words[i]);
      if (!clean) continue;
      if (TR_STOPWORDS.has(clean)) trHits++;
      if (EN_DETECT_WORDS.has(clean)) enHits++;
    }

    const enContractions = (sample.match(/\b[a-z]+'(?:s|t|re|ve|ll|d|m)\b/gi) || []).length;
    const trScore = diacritics * 3 + trHits * 2;
    const enScore = enHits * 2 + enContractions * 2;

    if (enScore > trScore && diacritics < 3) return 'en';
    if (enScore > trScore * 1.25) return 'en';
    return 'tr';
  }

  const detectTextLanguage = detectLanguage;

  /**
   * Computes ORP character index inside the display token.
   * Excludes apostrophes and outer punctuation from core character count L.
   */
  function getORPIndex(rawWord) {
    if (!rawWord) return 0;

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
    if (L <= 1) orpRank = 0;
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
   * Finds the best Turkish syllable split point for a long word (>13 letters).
   */
  function findTurkishSyllableSplitIndex(word) {
    const leadMatch = word.match(LEADING_PUNCT_RE);
    const leadLen = leadMatch ? leadMatch[0].length : 0;
    const trailMatch = word.match(TRAILING_PUNCT_RE);
    const trailLen = trailMatch ? trailMatch[0].length : 0;

    const coreEnd = word.length - trailLen;
    const core = word.slice(leadLen, coreEnd);
    if (core.length <= 13) return -1;

    const candidates = [];
    for (let i = 3; i < core.length - 3; i++) {
      const prev = core[i - 1];
      const curr = core[i];
      if (!isLetter(prev) || !isLetter(curr)) continue;

      if (
        i >= 2 &&
        i + 1 < core.length &&
        isVowel(core[i - 2]) &&
        !isVowel(prev) &&
        !isVowel(curr) &&
        isVowel(core[i + 1])
      ) {
        candidates.push({ pos: i, score: Math.abs(i - 8.5) });
      } else if (
        isVowel(prev) &&
        !isVowel(curr) &&
        i + 1 < core.length &&
        isVowel(core[i + 1])
      ) {
        candidates.push({ pos: i, score: Math.abs(i - 8.5) + 0.6 });
      }
    }

    const inTargetWindow = candidates.filter((c) => c.pos >= 6 && c.pos <= 11);
    const pool = inTargetWindow.length ? inTargetWindow : candidates;
    if (pool.length) {
      pool.sort((a, b) => a.score - b.score);
      return leadLen + pool[0].pos;
    }

    return leadLen + Math.min(9, Math.floor(core.length / 2));
  }

  function splitLongTurkishWord(rawWord) {
    if (countPureLetters(rawWord) <= 13) return [rawWord];
    const splitAt = findTurkishSyllableSplitIndex(rawWord);
    if (splitAt <= 0 || splitAt >= rawWord.length - 2) return [rawWord];
    const firstPart = rawWord.slice(0, splitAt) + '-';
    const secondPart = rawWord.slice(splitAt);
    if (countPureLetters(secondPart) > 16) {
      return [firstPart, ...splitLongTurkishWord(secondPart)];
    }
    return [firstPart, secondPart];
  }

  /**
   * English-safe compound & extreme-length (>18 char) morphological splitter.
   * Never uses Turkish V-C-V syllable heuristics on English words.
   */
  function splitEnglishWord(rawWord, allowLongMorphSplit = true) {
    // Split attached em/en-dash pairs like "word—another" cleanly
    if (/[A-Za-z][—–][A-Za-z]/.test(rawWord)) {
      const parts = rawWord.split(/(?<=[—–])(?=[A-Za-z"“‘'([])/);
      if (parts.length > 1) {
        return parts.flatMap((p) => splitEnglishWord(p, allowLongMorphSplit));
      }
    }

    // Split hyphenated letter compounds >= 10 chars (e.g., high-frequency, short-term, state-of-the-art)
    if (rawWord.includes('-') && rawWord.length >= 10 && /^[A-Za-z"“‘'([{\-]+-[A-Za-z"”’')\]}.,;:!?\-]+$/.test(rawWord)) {
      const rawParts = rawWord.split('-');
      if (rawParts.length >= 2 && rawParts.every((p) => p.length > 0)) {
        const grouped = [];
        for (let i = 0; i < rawParts.length; i++) {
          const piece = i < rawParts.length - 1 ? rawParts[i] + '-' : rawParts[i];
          if (grouped.length && grouped[grouped.length - 1].length <= 4 && grouped[grouped.length - 1].length + piece.length <= 13) {
            grouped[grouped.length - 1] += piece;
          } else {
            grouped.push(piece);
          }
        }
        if (grouped.length > 1) return grouped;
      }
    }

    // Only split single unhyphenated English words if extremely long (>18 letters)
    if (!allowLongMorphSplit || countPureLetters(rawWord) <= 18) return [rawWord];

    const leadMatch = rawWord.match(LEADING_PUNCT_RE);
    const leadLen = leadMatch ? leadMatch[0].length : 0;
    const trailMatch = rawWord.match(TRAILING_PUNCT_RE);
    const trailLen = trailMatch ? trailMatch[0].length : 0;
    const core = rawWord.slice(leadLen, rawWord.length - trailLen);
    const lower = core.toLowerCase();

    for (const pfx of EN_PREFIXES) {
      if (lower.startsWith(pfx) && core.length - pfx.length >= 5) {
        const at = leadLen + pfx.length;
        return [rawWord.slice(0, at) + '-', rawWord.slice(at)];
      }
    }
    for (const sfx of EN_SUFFIXES) {
      if (lower.endsWith(sfx) && core.length - sfx.length >= 5) {
        const at = leadLen + (core.length - sfx.length);
        return [rawWord.slice(0, at) + '-', rawWord.slice(at)];
      }
    }

    const mid = leadLen + Math.floor(core.length / 2);
    return [rawWord.slice(0, mid) + '-', rawWord.slice(mid)];
  }

  function splitWordForLanguage(rawWord, lang, syllableSplit) {
    if (lang === 'en') {
      return splitEnglishWord(rawWord, syllableSplit);
    }
    if (/[a-zçğıöşüA-ZÇĞIİÖŞÜ][—–][a-zçğıöşüA-ZÇĞIİÖŞÜ]/.test(rawWord)) {
      const parts = rawWord.split(/(?<=[—–])(?=\S)/);
      if (parts.length > 1) {
        return parts.flatMap((p) => splitWordForLanguage(p, lang, syllableSplit));
      }
    }
    if (!syllableSplit) return [rawWord];
    // Split long hyphenated Turkish compounds too
    const hyphenMatch = rawWord.match(/^([^0-9\s]+-)([^0-9\s]+)$/);
    if (hyphenMatch && rawWord.length >= 12) {
      return [...splitLongTurkishWord(hyphenMatch[1]), ...splitLongTurkishWord(hyphenMatch[2])];
    }
    return splitLongTurkishWord(rawWord);
  }

  /**
   * Detects punctuation, stopword, length & cognitive modifiers for a token.
   */
  function classifyToken(text, isParagraphEnd, isHeading, isSentenceStart, lang) {
    const pureMatch = text.match(PURE_LETTERS_RE);
    const pureLength = pureMatch ? pureMatch.length : text.length;
    const cleanCore = stripOuterPunct(text);
    const lowerCore = cleanCore.toLocaleLowerCase(lang === 'en' ? 'en-US' : 'tr-TR');
    const isAbbrev = isAbbreviationToken(text);

    // Punctuation multiplier (with abbreviation guard)
    let puncMultiplier = 1.0;
    let endsSentence = false;
    const trimmed = text.replace(/["”’')\]}»]+$/, '');

    if (isParagraphEnd || isHeading) {
      puncMultiplier = 2.35;
      endsSentence = true;
    } else if (isAbbrev) {
      puncMultiplier = 1.05;
      endsSentence = false;
    } else if (/(\.\.\.|[.?!…])$/.test(trimmed)) {
      puncMultiplier = 1.95;
      endsSentence = true;
    } else if (/[,;:—–]$/.test(trimmed)) {
      puncMultiplier = 1.4;
    }

    // Length & stopword multiplier
    let lenMultiplier = 1.0;
    const isStopword = lang === 'en' ? EN_STOPWORDS.has(lowerCore) : TR_STOPWORDS.has(lowerCore);
    if (lang === 'en' && isStopword && puncMultiplier === 1.0) {
      lenMultiplier = 0.78;
    } else if (pureLength <= 3) {
      lenMultiplier = 0.88;
    } else if (pureLength <= 7) {
      lenMultiplier = 1.0;
    } else if (pureLength <= 10) {
      lenMultiplier = 1.15;
    } else {
      lenMultiplier = 1.28;
    }

    // Cognitive multiplier (numbers/dates/percentages & mid-sentence proper nouns)
    let cogMultiplier = 1.0;
    const locale = lang === 'en' ? 'en-US' : 'tr-TR';
    if (/\d/.test(cleanCore)) {
      cogMultiplier = 1.32;
    } else if (!isSentenceStart && cleanCore.length > 1) {
      const firstChar = cleanCore[0];
      const isAllCaps = cleanCore === cleanCore.toLocaleUpperCase(locale) && cleanCore.length <= 5;
      if (
        !isAllCaps &&
        isLetter(firstChar) &&
        firstChar === firstChar.toLocaleUpperCase(locale) &&
        firstChar !== firstChar.toLocaleLowerCase(locale)
      ) {
        cogMultiplier = 1.12;
      }
    }

    const rawCombined = lenMultiplier * puncMultiplier * cogMultiplier;
    const maxCap = isParagraphEnd || isHeading ? 2.4 : 2.1;
    const combinedMultiplier = clamp(rawCombined, 0.75, maxCap);

    return {
      pureLength,
      lenMultiplier,
      puncMultiplier,
      cogMultiplier,
      combinedMultiplier,
      endsSentence,
      isStopword
    };
  }

  /**
   * Computes ORP index for a multi-word chunk by targeting its primary content word.
   */
  function computeChunkORP(chunkTokens, lang) {
    if (!chunkTokens.length) return 0;
    if (chunkTokens.length === 1) return chunkTokens[0].orpIndex;

    let bestTokenIdx = chunkTokens.length - 1;
    let bestScore = -1;
    for (let i = 0; i < chunkTokens.length; i++) {
      const tok = chunkTokens[i];
      const score = (tok.isStopword ? 0 : 10) + tok.pureLength;
      if (score >= bestScore) {
        bestScore = score;
        bestTokenIdx = i;
      }
    }

    let charOffset = 0;
    for (let i = 0; i < bestTokenIdx; i++) {
      charOffset += chunkTokens[i].text.length + 1;
    }
    return charOffset + getORPIndex(chunkTokens[bestTokenIdx].text, lang);
  }

  /**
   * Builds 2-3 word phrase chunks (max ~20 chars) respecting sentence/punctuation boundaries.
   */
  function buildPhraseChunks(tokens, lang, maxChunkWords = 2) {
    const chunks = [];
    const maxChars = 20;
    const wordCap = clamp(maxChunkWords || (lang === 'en' ? 3 : 2), 2, 3);
    let i = 0;

    while (i < tokens.length) {
      if (tokens[i].isPunctuationOnly) {
        i++;
        continue;
      }

      const group = [tokens[i]];
      let charLen = tokens[i].text.length;
      const firstEndsBoundary =
        tokens[i].isParagraphEnd ||
        tokens[i].isHeading ||
        tokens[i].puncMultiplier > 1.1;

      if (!firstEndsBoundary) {
        while (group.length < wordCap && i + group.length < tokens.length) {
          const next = tokens[i + group.length];
          if (next.isPunctuationOnly) break;
          if (next.sentenceIndex !== tokens[i].sentenceIndex) break;
          if (next.paragraphIndex !== tokens[i].paragraphIndex) break;

          const nextLen = charLen + 1 + next.text.length;
          if (nextLen > maxChars) break;

          // Keep Turkish chunks at 2 words unless a short stopword/modifier leads
          if (
            lang === 'tr' &&
            group.length >= 2 &&
            !group.some((t) => t.isStopword || t.pureLength <= 3)
          ) {
            break;
          }

          group.push(next);
          charLen = nextLen;

          if (next.puncMultiplier > 1.1 || next.isParagraphEnd) break;
        }
      }

      const text = group.map((t) => t.text).join(' ');
      const avgTokenMult =
        group.reduce((acc, t) => acc + t.combinedMultiplier, 0) / group.length;
      const countWeight = group.length === 1 ? 1.0 : group.length === 2 ? 1.84 : 2.65;
      const last = group[group.length - 1];

      chunks.push({
        index: chunks.length,
        text,
        tokenIndices: group.map((t) => t.index),
        startToken: group[0].index,
        endToken: last.index,
        orpIndex: computeChunkORP(group, lang),
        paragraphIndex: group[0].paragraphIndex,
        sentenceIndex: group[0].sentenceIndex,
        isHeading: group[0].isHeading,
        isParagraphEnd: last.isParagraphEnd,
        combinedMultiplier: clamp(avgTokenMult * countWeight, 0.85, 3.8)
      });

      i += group.length;
    }

    return chunks;
  }

  /**
   * Builds full tokenized document model with tokens, phrase chunks, paragraphs, sentences, and TOC.
   */
  function buildDocumentTokens(parsedDoc, options = {}) {
    const rawParagraphs = (parsedDoc && parsedDoc.paragraphs) || [];
    const sampleText = rawParagraphs.slice(0, 12).map((p) => p.text || '').join(' ').slice(0, 2400);
    const requestedLang = options.lang || options.language || 'auto';
    const lang =
      requestedLang === 'tr' || requestedLang === 'en'
        ? requestedLang
        : parsedDoc && (parsedDoc.language === 'tr' || parsedDoc.language === 'en')
          ? parsedDoc.language
          : detectLanguage(sampleText);

    const enableSyllableSplit = options.syllableSplit !== false;
    const chunkSize = options.chunkSize || (lang === 'en' ? 3 : 2);

    const tokens = [];
    const paragraphs = [];
    const sentences = [];
    const toc = [];

    let sentenceStartToken = 0;
    let currentSentenceIdx = 0;
    let isNextSentenceStart = true;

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

        // Fold standalone em-dash/en-dash onto preceding token's pause without emitting a flashable token
        if (STANDALONE_DASH_RE.test(rawWord)) {
          if (tokens.length > paraStartToken) {
            const prevTok = tokens[tokens.length - 1];
            prevTok.puncMultiplier = Math.max(prevTok.puncMultiplier, 1.35);
            prevTok.combinedMultiplier = clamp(
              prevTok.lenMultiplier * prevTok.puncMultiplier * prevTok.cogMultiplier,
              0.75,
              prevTok.isParagraphEnd ? 2.4 : 2.1
            );
          }
          tokens.push({
            index: tokens.length,
            text: rawWord,
            rawWord,
            orpIndex: 0,
            paragraphIndex: paragraphs.length,
            sentenceIndex: currentSentenceIdx,
            isHeading: Boolean(p.isHeading),
            isParagraphEnd: isLastWordInPara,
            isPunctuationOnly: true,
            pureLength: 0,
            lenMultiplier: 1.0,
            puncMultiplier: 1.0,
            cogMultiplier: 1.0,
            combinedMultiplier: 1.0,
            isStopword: false
          });
          continue;
        }

        const segments = splitWordForLanguage(rawWord, lang, enableSyllableSplit);

        for (let sIdx = 0; sIdx < segments.length; sIdx++) {
          const seg = segments[sIdx];
          const isFinalSegOfWord = sIdx === segments.length - 1;
          const isParaEnd = isLastWordInPara && isFinalSegOfWord;

          const meta = classifyToken(
            seg,
            isParaEnd,
            Boolean(p.isHeading && isParaEnd),
            isNextSentenceStart && sIdx === 0,
            lang
          );

          const token = {
            index: tokens.length,
            text: seg,
            rawWord,
            orpIndex: getORPIndex(seg, lang),
            paragraphIndex: paragraphs.length,
            sentenceIndex: currentSentenceIdx,
            isHeading: Boolean(p.isHeading),
            isParagraphEnd: isParaEnd,
            isPunctuationOnly: false,
            pureLength: meta.pureLength,
            lenMultiplier: meta.lenMultiplier,
            puncMultiplier: meta.puncMultiplier,
            cogMultiplier: meta.cogMultiplier,
            combinedMultiplier: meta.combinedMultiplier,
            isStopword: meta.isStopword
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

    if (sentenceStartToken < tokens.length) {
      sentences.push({
        index: currentSentenceIdx,
        startToken: sentenceStartToken,
        endToken: tokens.length - 1
      });
    }

    const playableTokens = tokens.filter((t) => !t.isPunctuationOnly);
    const avgMultiplier = playableTokens.length
      ? playableTokens.reduce((sum, t) => sum + t.combinedMultiplier, 0) / playableTokens.length
      : 1.0;

    const chunks = buildPhraseChunks(tokens, lang, chunkSize);

    return {
      title: (parsedDoc && parsedDoc.title) || 'Adsız Belge',
      format: (parsedDoc && parsedDoc.format) || 'Metin',
      language: lang,
      tokens,
      chunks,
      paragraphs,
      sentences,
      toc,
      avgMultiplier
    };
  }

  /**
   * Computes normalized display duration in milliseconds for a token or chunk.
   */
  function calculateDisplayDurationMs(item, targetWPM, warmupStep, options = {}, avgMultiplier = 1.0) {
    let effectiveWPM = targetWPM;
    if (options.warmup && warmupStep > 0 && warmupStep <= 10) {
      effectiveWPM = targetWPM * (0.55 + 0.45 * (warmupStep / 10));
    }
    const tBase = 60000 / Math.max(50, effectiveWPM);

    if (options.dynamicTiming === false) {
      const unitCount = item && item.tokenIndices ? item.tokenIndices.length : 1;
      return tBase * unitCount;
    }

    const normFactor = clamp(avgMultiplier || 1.0, 0.85, 1.35);
    const mult = item.combinedMultiplier || ((item.lenMultiplier || 1) * (item.puncMultiplier || 1) * (item.cogMultiplier || 1));
    const rawMs = (tBase / normFactor) * mult;
    const minFloor = Math.min(125, tBase * 0.82);
    return Math.max(minFloor, rawMs);
  }

  /**
   * Drift-free requestAnimationFrame Loop supporting 'guided', 'chunk', and 'rsvp'
   * with Soft Crossfade envelope, Micro-Breath ISI, and Bounded Smart Rewind.
   */
  class RSVPLoop {
    constructor(callbacks = {}) {
      const {
        onRenderFrame,
        onRenderItem,
        onRenderToken,
        onFinish,
        onStateChange,
        presentationMode,
        mode
      } = callbacks;
      this.onRenderFrame = onRenderFrame;
      this.onRenderItem = onRenderItem;
      this.onRenderToken = onRenderToken;
      this.onFinish = onFinish;
      this.onStateChange = onStateChange;

      this.isPlaying = false;
      this.rafId = null;
      this.lastFrameTime = 0;
      this.elapsedMs = 0;
      this.warmupCounter = 0;
      this.currentDurationMs = 170;

      this.docModel = null;
      this.tokens = [];
      this.chunks = [];
      this.sentences = [];
      this.avgMultiplier = 1.0;

      const initialMode = presentationMode || mode || 'rsvp';
      this.mode = ['guided', 'chunk', 'rsvp'].includes(initialMode) ? initialMode : 'rsvp';
      this.currentIndex = 0; // Active token index (always kept in sync)
      this.currentChunkIndex = 0;
      this.targetWPM = 350;
      this.options = {
        dynamicTiming: true,
        warmup: true,
        transitionMode: 'soft',
        microIsiMs: 10,
        smartRewindWords: 4
      };

      this._lastVisualStateKey = '';
    }

    setDocument(docOrTokens, startOrSentences = 0, legacyStart = 0) {
      this.stop(false);

      if (Array.isArray(docOrTokens)) {
        // Legacy call signature: setDocument(tokens, sentences, startIndex)
        this.tokens = docOrTokens || [];
        this.sentences = Array.isArray(startOrSentences) ? startOrSentences : [];
        this.chunks = buildPhraseChunks(this.tokens, 'tr', 2);
        this.avgMultiplier = 1.0;
        this.docModel = {
          tokens: this.tokens,
          chunks: this.chunks,
          sentences: this.sentences,
          avgMultiplier: 1.0
        };
        this.seek(legacyStart || 0);
      } else {
        this.docModel = docOrTokens || null;
        this.tokens = (docOrTokens && docOrTokens.tokens) || [];
        this.chunks =
          (docOrTokens && docOrTokens.chunks) ||
          buildPhraseChunks(this.tokens, (docOrTokens && docOrTokens.language) || 'tr', 2);
        this.sentences = (docOrTokens && docOrTokens.sentences) || [];
        this.avgMultiplier = (docOrTokens && docOrTokens.avgMultiplier) || 1.0;
        this.seek(typeof startOrSentences === 'number' ? startOrSentences : 0);
      }
    }

    setMode(mode) {
      if (!['guided', 'chunk', 'rsvp'].includes(mode)) return;
      if (this.mode === mode) return;
      this.mode = mode;
      this.currentChunkIndex = this._findChunkIndexForToken(this.currentIndex);
      this.elapsedMs = 0;
      this._lastVisualStateKey = '';
      this.emitCurrent(1.0, false);
    }

    setPresentationMode(mode) {
      this.setMode(mode);
    }

    setSpeed(wpm) {
      this.targetWPM = clamp(wpm, 100, 1200);
      this._recomputeDuration();
    }

    setOptions(opts = {}) {
      const { presentationMode, mode, ...rest } = opts;
      this.options = { ...this.options, ...rest };
      if (presentationMode || mode) {
        this.setMode(presentationMode || mode);
      }
      this._recomputeDuration();
    }

    _findChunkIndexForToken(tokenIndex) {
      if (!this.chunks.length) return 0;
      for (let i = 0; i < this.chunks.length; i++) {
        if (tokenIndex <= this.chunks[i].endToken) return i;
      }
      return this.chunks.length - 1;
    }

    _nextPlayableTokenIndex(fromIdx) {
      let idx = clamp(fromIdx, 0, Math.max(0, this.tokens.length - 1));
      while (idx < this.tokens.length - 1 && this.tokens[idx] && this.tokens[idx].isPunctuationOnly) {
        idx++;
      }
      return idx;
    }

    _prevPlayableTokenIndex(fromIdx) {
      let idx = clamp(fromIdx, 0, Math.max(0, this.tokens.length - 1));
      while (idx > 0 && this.tokens[idx] && this.tokens[idx].isPunctuationOnly) {
        idx--;
      }
      return idx;
    }

    _getActiveItem() {
      if (this.mode === 'chunk' && this.chunks.length) {
        return this.chunks[this.currentChunkIndex] || null;
      }
      return this.tokens[this.currentIndex] || null;
    }

    _getNeighborTexts() {
      if (this.mode === 'chunk' && this.chunks.length) {
        const prev = this.currentChunkIndex > 0 ? this.chunks[this.currentChunkIndex - 1].text : '';
        const next = this.currentChunkIndex + 1 < this.chunks.length ? this.chunks[this.currentChunkIndex + 1].text : '';
        return { prevText: prev, nextText: next };
      }
      let p = this.currentIndex - 1;
      while (p >= 0 && this.tokens[p] && this.tokens[p].isPunctuationOnly) p--;
      let n = this.currentIndex + 1;
      while (n < this.tokens.length && this.tokens[n] && this.tokens[n].isPunctuationOnly) n++;
      return {
        prevText: p >= 0 && this.tokens[p] ? this.tokens[p].text : '',
        nextText: n < this.tokens.length && this.tokens[n] ? this.tokens[n].text : ''
      };
    }

    _recomputeDuration() {
      const item = this._getActiveItem();
      if (!item) return;
      this.currentDurationMs = calculateDisplayDurationMs(
        item,
        this.targetWPM,
        this.warmupCounter,
        this.options,
        this.avgMultiplier
      );
    }

    seek(tokenIndex) {
      if (!this.tokens.length) return;
      this.currentIndex = this._nextPlayableTokenIndex(tokenIndex);
      this.currentChunkIndex = this._findChunkIndexForToken(this.currentIndex);
      this.elapsedMs = 0;
      this._lastVisualStateKey = '';
      if (this.isPlaying) {
        this.warmupCounter = this.options.warmup ? 1 : 0;
      }
      this.emitCurrent(1.0, false);
    }

    start() {
      if (!this.tokens.length || this.isPlaying) return;
      if (this.currentIndex >= this.tokens.length - 1 && this.tokens.length > 1) {
        this.currentIndex = this._nextPlayableTokenIndex(0);
        this.currentChunkIndex = 0;
      }
      this.isPlaying = true;
      this.elapsedMs = 0;
      this._lastVisualStateKey = '';
      this.warmupCounter = this.options.warmup ? 1 : 0;
      this.lastFrameTime = performance.now();
      const isHard = this.options.transitionMode === 'hard' || this.options.transitionMode === 'cut';
      this.emitCurrent(isHard ? 1.0 : 0.25, false);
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

      // Bounded Smart Rewind: min(4 tokens, dist to sentence start), or full sentence if <=8 tokens
      if (smartRewind && this.tokens[this.currentIndex]) {
        const curTok = this.tokens[this.currentIndex];
        const sentence = this.sentences[curTok.sentenceIndex];
        const rewindLimit = this.options.smartRewindWords != null ? this.options.smartRewindWords : 4;
        const sentStart = sentence ? sentence.startToken : 0;
        const sentEnd = sentence ? sentence.endToken : this.tokens.length - 1;
        const sentLen = sentEnd - sentStart + 1;
        const targetTok =
          sentence && sentLen <= 8
            ? sentStart
            : Math.max(sentStart, this.currentIndex - rewindLimit);
        this.currentIndex = this._nextPlayableTokenIndex(targetTok);
        this.currentChunkIndex = this._findChunkIndexForToken(this.currentIndex);
      }

      this._lastVisualStateKey = '';
      this.emitCurrent(1.0, false);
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
        this.seek(this._prevPlayableTokenIndex(this.tokens.length - 1));
      }
    }

    getEffectiveWPM() {
      if (this.isPlaying && this.options.warmup && this.warmupCounter > 0 && this.warmupCounter <= 10) {
        return Math.round(this.targetWPM * (0.55 + 0.45 * (this.warmupCounter / 10)));
      }
      return this.targetWPM;
    }

    _getNormalizedTransitionMode() {
      return this.options.transitionMode === 'hard' || this.options.transitionMode === 'cut'
        ? 'hard'
        : 'soft';
    }

    _getEffectiveMicroIsiMs() {
      return this.options.microIsiMs > 0 && this.getEffectiveWPM() <= 500
        ? this.options.microIsiMs
        : 0;
    }

    _computeEnvelope() {
      if (!this.isPlaying || this._getNormalizedTransitionMode() === 'hard') {
        return { alpha: 1.0, isIsiGap: false };
      }

      const dur = Math.max(40, this.currentDurationMs);
      const rawIsi = this._getEffectiveMicroIsiMs();
      const isiMs = rawIsi > 0 ? Math.min(rawIsi, dur * 0.12) : 0;
      const activeDur = Math.max(1, dur - isiMs);
      const fadeMs = Math.min(12, activeDur * 0.25);

      if (isiMs > 0 && this.elapsedMs >= activeDur) {
        return { alpha: 0.08, isIsiGap: true };
      }

      if (fadeMs > 1 && this.elapsedMs < fadeMs) {
        const t = clamp(this.elapsedMs / fadeMs, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        return { alpha: 0.25 + 0.75 * eased, isIsiGap: false };
      }

      if (fadeMs > 1 && this.elapsedMs > activeDur - fadeMs) {
        const t = clamp((activeDur - this.elapsedMs) / fadeMs, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        return { alpha: 0.25 + 0.75 * eased, isIsiGap: false };
      }

      return { alpha: 1.0, isIsiGap: false };
    }

    _buildFramePayload(env) {
      const item = this._getActiveItem();
      const token = this.tokens[this.currentIndex] || null;
      const { prevText, nextText } = this._getNeighborTexts();
      const itemIndex = this.mode === 'chunk' ? this.currentChunkIndex : this.currentIndex;
      const total = this.mode === 'chunk' ? this.chunks.length : this.tokens.length;
      const durationMs = Math.max(1, this.currentDurationMs);
      const progress01 = this.isPlaying ? clamp(this.elapsedMs / durationMs, 0, 1) : 0;

      return {
        item,
        index: itemIndex,
        total,
        tokenIndex: this.currentIndex,
        sentenceIndex: token ? token.sentenceIndex : 0,
        paragraphIndex: token ? token.paragraphIndex : 0,
        prevText,
        nextText,
        progress01,
        durationMs: this.currentDurationMs,
        elapsedMs: this.elapsedMs,
        transitionMode: this._getNormalizedTransitionMode(),
        presentationMode: this.mode,
        microIsiMs: this._getEffectiveMicroIsiMs(),
        alpha: env.alpha,
        isIsiGap: env.isIsiGap,
        isPlaying: this.isPlaying,
        effectiveWpm: this.getEffectiveWPM(),
        isWarmingUp: this.warmupCounter > 0 && this.warmupCounter <= 10
      };
    }

    emitCurrent(forceAlpha, forceIsiGap, emitLegacyToken = true) {
      this._recomputeDuration();
      const env =
        typeof forceAlpha === 'number'
          ? { alpha: forceAlpha, isIsiGap: Boolean(forceIsiGap) }
          : this._computeEnvelope();

      const payload = this._buildFramePayload(env);

      if (this.onRenderFrame) {
        this.onRenderFrame(payload);
      }

      if (this.onRenderItem) {
        this.onRenderItem({
          item: payload.item,
          index: payload.index,
          total: payload.total,
          tokenIndex: payload.tokenIndex,
          sentenceIndex: payload.sentenceIndex,
          paragraphIndex: payload.paragraphIndex,
          prevItem: payload.prevText,
          nextItem: payload.nextText,
          prevText: payload.prevText,
          nextText: payload.nextText,
          progress01: payload.progress01,
          durationMs: payload.durationMs,
          elapsedMs: payload.elapsedMs,
          transitionMode: payload.transitionMode,
          microIsiMs: payload.microIsiMs,
          alpha: payload.alpha,
          isIsiGap: payload.isIsiGap,
          mode: this.mode,
          presentationMode: this.mode,
          isPlaying: payload.isPlaying,
          effectiveWpm: payload.effectiveWpm,
          isWarmingUp: payload.isWarmingUp
        });
      }

      if (emitLegacyToken && this.onRenderToken && payload.item) {
        this.onRenderToken(
          payload.item,
          this.currentIndex,
          payload.effectiveWpm,
          payload.isWarmingUp
        );
      }
    }

    _advanceItem() {
      if (this.warmupCounter > 0 && this.warmupCounter <= 10) {
        this.warmupCounter++;
        if (this.warmupCounter > 10) this.warmupCounter = 0;
      }

      if (this.mode === 'chunk' && this.chunks.length) {
        this.currentChunkIndex++;
        if (this.currentChunkIndex >= this.chunks.length) {
          this.currentChunkIndex = this.chunks.length - 1;
          this.currentIndex = this.chunks[this.currentChunkIndex].endToken;
          return false;
        }
        this.currentIndex = this.chunks[this.currentChunkIndex].startToken;
        return true;
      }

      this.currentIndex++;
      while (
        this.currentIndex < this.tokens.length &&
        this.tokens[this.currentIndex] &&
        this.tokens[this.currentIndex].isPunctuationOnly
      ) {
        this.currentIndex++;
      }

      if (this.currentIndex >= this.tokens.length) {
        this.currentIndex = this._prevPlayableTokenIndex(this.tokens.length - 1);
        return false;
      }
      this.currentChunkIndex = this._findChunkIndexForToken(this.currentIndex);
      return true;
    }

    tick(timestamp) {
      if (!this.isPlaying) return;

      const delta = timestamp - this.lastFrameTime;
      this.lastFrameTime = timestamp;
      this.elapsedMs += Math.min(delta, 250);

      let itemChanged = false;
      while (this.elapsedMs >= this.currentDurationMs) {
        this.elapsedMs -= this.currentDurationMs;
        const ok = this._advanceItem();
        if (!ok) {
          this.isPlaying = false;
          this.warmupCounter = 0;
          this._lastVisualStateKey = '';
          this.emitCurrent(1.0, false);
          if (this.onStateChange) this.onStateChange(false, this.targetWPM);
          if (this.onFinish) this.onFinish();
          return;
        }
        this._recomputeDuration();
        itemChanged = true;
      }

      const env = this._computeEnvelope();
      const alphaKey = Math.round(env.alpha * 50);
      const stateKey = `${this.mode}:${this.currentIndex}:${this.currentChunkIndex}:${alphaKey}:${env.isIsiGap ? 1 : 0}`;

      if (itemChanged || (this.mode !== 'guided' && stateKey !== this._lastVisualStateKey)) {
        this._lastVisualStateKey = stateKey;
        this.emitCurrent(env.alpha, env.isIsiGap, itemChanged);
      } else if (this.onRenderFrame) {
        this.onRenderFrame(this._buildFramePayload(env));
      }

      this.rafId = requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  global.HizliOkuEngine = {
    detectLanguage,
    detectTextLanguage,
    getORPIndex,
    getTurkishORPIndex: getORPIndex,
    splitLongTurkishWord,
    splitEnglishWord,
    buildDocumentTokens,
    calculateDisplayDurationMs,
    RSVPLoop
  };
})(window);
