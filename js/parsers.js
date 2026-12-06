/**
 * Multi-format Bilingual Document Parser (PDF, DOCX, EPUB, PPTX, TXT, MD)
 * Implements Turkish/English language detection, encoding detection, NFC normalization,
 * de-hyphenation, PDF multi-column sorting + header/footer filtering,
 * DOCX/EPUB spine extraction, and PPTX presentation/notes/media extraction.
 */
(function (global) {
  'use strict';

  const PDFJS_CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

  const TR_CHARS_RE = /[çğıöşüÇĞİÖŞÜ]/g;
  const TR_STOPWORDS = new Set([
    've', 'bir', 'bu', 'için', 'ile', 'olan', 'olarak', 'da', 'de', 'gibi',
    'daha', 'çok', 'ama', 'ancak', 'veya', 'kadar', 'sonra', 'her', 'ne',
    'var', 'yok', 'üzere', 'ise', 'ki', 'ben', 'sen', 'biz', 'siz', 'onlar',
    'olan', 'olduğu', 'tarafından', 'arasında', 'üzerinde', 'böylece'
  ]);
  const EN_STOPWORDS = new Set([
    'the', 'and', 'of', 'to', 'in', 'is', 'are', 'for', 'with', 'that',
    'this', 'from', 'by', 'on', 'at', 'as', 'was', 'were', 'which', 'have',
    'has', 'had', 'but', 'not', 'can', 'will', 'an', 'be', 'or', 'it', 'its',
    'they', 'their', 'we', 'you', 'would', 'should', 'between', 'through'
  ]);

  /**
   * Detects whether a text sample is primarily Turkish ('tr') or English ('en').
   */
  function detectTextLanguage(text) {
    if (!text || typeof text !== 'string') return 'tr';
    const sample = text.slice(0, 6000);
    const trChars = (sample.match(TR_CHARS_RE) || []).length;

    const words = sample
      .toLocaleLowerCase('en-US')
      .split(/[\s.,;:!?()[\]{}"'“”‘’«»—–\-\/]+/)
      .filter(Boolean);

    let trStops = 0;
    let enStops = 0;
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (TR_STOPWORDS.has(w)) trStops++;
      if (EN_STOPWORDS.has(w)) enStops++;
    }

    const trScore = trChars * 3 + trStops * 2;
    const enScore = enStops * 2;

    if (enScore >= 4 && enScore > trScore * 1.25 && trChars <= 1) {
      return 'en';
    }
    if (enScore > trScore * 1.6 && enStops >= 5) {
      return 'en';
    }
    if (trScore === 0 && enStops >= 2) {
      return 'en';
    }
    return 'tr';
  }

  function detectParagraphsLanguage(paragraphs) {
    if (!paragraphs) return 'tr';
    if (typeof paragraphs === 'string') return detectTextLanguage(paragraphs);
    if (!Array.isArray(paragraphs) || !paragraphs.length) return 'tr';
    const sample = paragraphs
      .filter((p) => p && !p.isMarker)
      .slice(0, 30)
      .map((p) => p.text || '')
      .join(' ');
    return detectTextLanguage(sample || paragraphs.map((p) => (p && p.text) || '').join(' '));
  }

  /**
   * Public language hint detector for parsed document paragraphs ('tr' | 'en').
   */
  function detectLanguageHint(paragraphs) {
    return detectParagraphsLanguage(paragraphs);
  }

  /**
   * Rejoins hyphenated Turkish words split across line wraps while preserving
   * hyphenated proper nouns / compound constructs where the second part starts uppercase.
   */
  function dehyphenateTurkishText(text) {
    if (!text) return '';
    let normalized = text.replace(/\r\n?/g, '\n').normalize('NFC');
    // Rejoin lowercase continuation after hyphen+newline: "bilgi-\nsayar" -> "bilgisayar"
    normalized = normalized.replace(
      /([a-zçğıöşüA-ZÇĞIİÖŞÜ]+)-\s*\n\s*([a-zçğıöşü]+)/g,
      '$1$2'
    );
    return normalized;
  }

  /**
   * Decodes raw TXT/MD bytes with BOM and Turkish legacy encoding detection
   * (UTF-8, UTF-16LE/BE, Windows-1254 / CP1254, ISO-8859-9).
   */
  function decodeTurkishBytes(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      return new TextDecoder('utf-8').decode(bytes.subarray(3));
    }
    if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder('utf-16le').decode(bytes.subarray(2));
    }
    if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder('utf-16be').decode(bytes.subarray(2));
    }

    // Check first 4KB (or whole buffer if smaller) strictly as UTF-8
    try {
      const utf8Strict = new TextDecoder('utf-8', { fatal: true });
      return utf8Strict.decode(bytes);
    } catch (_) {
      // Fallback to Windows-1254 (Turkish ANSI)
      try {
        return new TextDecoder('windows-1254').decode(bytes);
      } catch (__) {
        return new TextDecoder('iso-8859-9').decode(bytes);
      }
    }
  }

  function stripMarkdownInline(line) {
    return line
      .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/(\*\*|__)(.*?)\1/g, '$2')
      .replace(/(\*|_)(.*?)\1/g, '$2')
      .replace(/^\s*>\s?/, '')
      .trim();
  }

  function buildParagraphsFromPlainText(rawText, isMarkdown) {
    const clean = dehyphenateTurkishText(rawText);
    const rawBlocks = clean.split(/\n{2,}/);
    const paragraphs = [];

    for (const block of rawBlocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (!lines.length) continue;

      if (isMarkdown) {
        for (const line of lines) {
          const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
          if (headingMatch) {
            paragraphs.push({
              text: stripMarkdownInline(headingMatch[2]),
              isHeading: true,
              level: headingMatch[1].length
            });
          } else {
            const cleanedLine = stripMarkdownInline(line.replace(/^[-*+]\s+/, '• '));
            if (cleanedLine) {
              const last = paragraphs[paragraphs.length - 1];
              if (last && !last.isHeading && !line.match(/^[-*+]\s+/) && !line.match(/^\d+\.\s+/)) {
                last.text += ' ' + cleanedLine;
              } else {
                paragraphs.push({ text: cleanedLine, isHeading: false });
              }
            }
          }
        }
      } else {
        const joined = lines.join(' ').replace(/\s+/g, ' ').trim();
        if (joined) {
          const looksLikeHeading =
            joined.length < 75 &&
            !/[.!?,;:]$/.test(joined) &&
            (joined === joined.toLocaleUpperCase('tr-TR') || /^(Bölüm|Kısım|Ünite|Chapter)\s+/i.test(joined));
          paragraphs.push({
            text: joined,
            isHeading: looksLikeHeading,
            level: looksLikeHeading ? 2 : 0
          });
        }
      }
    }

    return paragraphs;
  }

  async function parseTextOrMarkdown(file, isMarkdown) {
    const buffer = await file.arrayBuffer();
    const decoded = decodeTurkishBytes(buffer);
    const paragraphs = buildParagraphsFromPlainText(decoded, isMarkdown);
    const language = detectLanguageHint(paragraphs);
    return {
      title: file.name.replace(/\.(txt|md|markdown)$/i, ''),
      format: isMarkdown ? 'Markdown' : 'TXT',
      language,
      languageHint: language,
      paragraphs
    };
  }

  /**
   * PDF Parser using pdf.js with CMap Turkish support, X/Y multi-column sorting,
   * and top/bottom 7% repeating header/footer suppression.
   */
  async function parsePdf(file, onProgress) {
    if (!global.pdfjsLib) {
      throw new Error(
        'PDF okuyucu kütüphanesi (pdf.js) yüklenemedi. İnternet bağlantınızı kontrol edin veya TXT/DOCX/EPUB kullanın.'
      );
    }

    const pdfjsLib = global.pdfjsLib;
    if (window.location.protocol !== 'file:' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN_BASE}/pdf.worker.min.js`;
    }

    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({
      data: buffer,
      cMapUrl: `${PDFJS_CDN_BASE}/cmaps/`,
      cMapPacked: true,
      disableWorker: window.location.protocol === 'file:'
    });

    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    const pageRows = [];
    const headerFooterCounts = new Map();

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (onProgress) onProgress(`PDF işleniyor: Sayfa ${pageNum} / ${totalPages}`);
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });
      const content = await page.getTextContent();

      const items = content.items
        .filter((item) => item.str && item.str.trim().length > 0)
        .map((item) => {
          const x = item.transform[4];
          const y = item.transform[5];
          const h = Math.abs(item.transform[3]) || item.height || 12;
          return {
            str: item.str.normalize('NFC'),
            x,
            y,
            h,
            w: item.width || 0
          };
        });

      // Detect repeating header/footer candidates in top 7% and bottom 7%
      const topThreshold = viewport.height * 0.93;
      const bottomThreshold = viewport.height * 0.07;

      // Group items into lines by Y proximity
      const lines = groupPdfItemsIntoLines(items, viewport.width);
      for (const line of lines) {
        if (line.y >= topThreshold || line.y <= bottomThreshold) {
          const norm = line.text.replace(/\d+/g, '#').trim();
          if (norm.length > 0 && norm.length < 90) {
            headerFooterCounts.set(norm, (headerFooterCounts.get(norm) || 0) + 1);
          }
        }
      }

      pageRows.push({ pageNum, height: viewport.height, lines });
    }

    const minRepeat = Math.max(2, Math.floor(totalPages * 0.35));
    const paragraphs = [];

    for (const p of pageRows) {
      const topThreshold = p.height * 0.93;
      const bottomThreshold = p.height * 0.07;

      const filteredLines = p.lines.filter((line) => {
        if (totalPages >= 3 && (line.y >= topThreshold || line.y <= bottomThreshold)) {
          const norm = line.text.replace(/\d+/g, '#').trim();
          if ((headerFooterCounts.get(norm) || 0) >= minRepeat) return false;
          // Pure page numbers at top/bottom edge
          if (/^\d{1,4}$/.test(line.text.trim())) return false;
        }
        return true;
      });

      if (!filteredLines.length) continue;

      paragraphs.push({
        text: `Sayfa ${p.pageNum}`,
        isHeading: true,
        level: 2,
        isMarker: true
      });

      // Merge lines into paragraphs based on vertical spacing
      let currentBlockLines = [];
      let prevY = null;
      let prevH = 12;

      for (const line of filteredLines) {
        if (prevY !== null && Math.abs(prevY - line.y) > prevH * 1.65) {
          if (currentBlockLines.length) {
            const joined = dehyphenateTurkishText(currentBlockLines.join('\n'))
              .replace(/\n+/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
            if (joined) paragraphs.push({ text: joined, isHeading: false });
            currentBlockLines = [];
          }
        }
        currentBlockLines.push(line.text);
        prevY = line.y;
        prevH = line.avgH || 12;
      }

      if (currentBlockLines.length) {
        const joined = dehyphenateTurkishText(currentBlockLines.join('\n'))
          .replace(/\n+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (joined) paragraphs.push({ text: joined, isHeading: false });
      }
    }

    const language = detectLanguageHint(paragraphs);
    return {
      title: file.name.replace(/\.pdf$/i, ''),
      format: 'PDF',
      language,
      languageHint: language,
      paragraphs
    };
  }

  /**
   * Groups PDF text items into reading-order lines, handling two-column pages.
   */
  function groupPdfItemsIntoLines(items, pageWidth) {
    if (!items.length) return [];

    // Heuristic check for 2-column layout: significant items strictly on left & right halves
    const midX = pageWidth * 0.48;
    const leftItems = items.filter((it) => it.x + it.w * 0.5 < midX);
    const rightItems = items.filter((it) => it.x >= midX);
    const hasTwoColumns =
      leftItems.length > 15 &&
      rightItems.length > 15 &&
      !items.some((it) => it.x < pageWidth * 0.35 && it.x + it.w > pageWidth * 0.62);

    if (hasTwoColumns) {
      return [...buildLinesForColumn(leftItems), ...buildLinesForColumn(rightItems)];
    }
    return buildLinesForColumn(items);
  }

  function buildLinesForColumn(items) {
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const item of sorted) {
      const lastLine = lines[lines.length - 1];
      if (lastLine && Math.abs(lastLine.y - item.y) <= Math.max(4, item.h * 0.5)) {
        lastLine.items.push(item);
      } else {
        lines.push({ y: item.y, avgH: item.h, items: [item] });
      }
    }

    return lines.map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      let text = '';
      let prevEnd = null;
      for (const it of line.items) {
        if (prevEnd !== null && it.x - prevEnd > Math.max(2, it.h * 0.18) && !text.endsWith(' ')) {
          text += ' ';
        }
        text += it.str;
        prevEnd = it.x + it.w;
      }
      return {
        y: line.y,
        avgH: line.avgH,
        text: text.replace(/\s+/g, ' ').trim()
      };
    });
  }

  /**
   * DOCX Parser: reads word/document.xml & word/footnotes.xml
   */
  async function parseDocx(file) {
    const buffer = await file.arrayBuffer();
    const zip = await global.HizliOkuZip.openZipArchive(buffer);
    const docEntry = zip.getEntry('word/document.xml');
    if (!docEntry) {
      throw new Error('DOCX dosyasında word/document.xml bulunamadı.');
    }

    const xmlText = await docEntry.getText();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
    const paragraphs = [];

    const pNodes = xmlDoc.getElementsByTagNameNS('*', 'p');
    for (let i = 0; i < pNodes.length; i++) {
      const pNode = pNodes[i];
      const textParts = [];
      const tNodes = pNode.getElementsByTagNameNS('*', 't');
      for (let j = 0; j < tNodes.length; j++) {
        textParts.push(tNodes[j].textContent || '');
      }
      const combined = dehyphenateTurkishText(textParts.join('')).replace(/\s+/g, ' ').trim();
      if (!combined) continue;

      let isHeading = false;
      let level = 0;
      const pStyle = pNode.getElementsByTagNameNS('*', 'pStyle')[0];
      if (pStyle) {
        const val = pStyle.getAttribute('w:val') || pStyle.getAttribute('val') || '';
        const m = val.match(/(?:Heading|Balk|Başlık)\s*(\d)/i);
        if (m) {
          isHeading = true;
          level = parseInt(m[1], 10);
        }
      }

      paragraphs.push({ text: combined, isHeading, level });
    }

    // Optional footnotes appended at the end
    const footEntry = zip.getEntry('word/footnotes.xml');
    if (footEntry) {
      const footXml = parser.parseFromString(await footEntry.getText(), 'application/xml');
      const fNodes = footXml.getElementsByTagNameNS('*', 'footnote');
      const footnoteParagraphs = [];
      for (let i = 0; i < fNodes.length; i++) {
        const fType = fNodes[i].getAttribute('w:type') || fNodes[i].getAttribute('type') || '';
        if (fType === 'separator' || fType === 'continuationSeparator') continue;
        const tNodes = fNodes[i].getElementsByTagNameNS('*', 't');
        const txt = Array.from(tNodes)
          .map((n) => n.textContent || '')
          .join('')
          .replace(/\s+/g, ' ')
          .trim();
        if (txt) footnoteParagraphs.push({ text: txt, isHeading: false });
      }
      if (footnoteParagraphs.length) {
        paragraphs.push({ text: 'Dipnotlar', isHeading: true, level: 2 });
        paragraphs.push(...footnoteParagraphs);
      }
    }

    const language = detectLanguageHint(paragraphs);
    return {
      title: file.name.replace(/\.docx$/i, ''),
      format: 'DOCX',
      language,
      languageHint: language,
      paragraphs
    };
  }

  function resolveRelativePath(baseDir, relPath) {
    const cleanRel = decodeURIComponent(String(relPath || '').replace(/\\/g, '/').split('#')[0]);
    if (!baseDir) return cleanRel.replace(/^\/+/, '');
    const stack = baseDir.split('/').filter(Boolean);
    for (const part of cleanRel.split('/')) {
      if (part === '.' || part === '') continue;
      if (part === '..') stack.pop();
      else stack.push(part);
    }
    return stack.join('/');
  }

  /**
   * EPUB Parser: reads container.xml -> content.opf <spine> & TOC
   */
  async function parseEpub(file, onProgress) {
    const buffer = await file.arrayBuffer();
    const zip = await global.HizliOkuZip.openZipArchive(buffer);
    const parser = new DOMParser();

    const containerEntry = zip.getEntry('META-INF/container.xml');
    if (!containerEntry) {
      throw new Error('Geçersiz EPUB dosyası (container.xml bulunamadı).');
    }

    const containerDoc = parser.parseFromString(await containerEntry.getText(), 'application/xml');
    const rootfileEl = containerDoc.getElementsByTagName('rootfile')[0];
    const opfPath = rootfileEl ? rootfileEl.getAttribute('full-path') : null;
    if (!opfPath) throw new Error('EPUB rootfile yolu bulunamadı.');

    const opfEntry = zip.getEntry(opfPath);
    if (!opfEntry) throw new Error(`OPF dosyası bulunamadı: ${opfPath}`);

    const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
    const opfDoc = parser.parseFromString(await opfEntry.getText(), 'application/xml');

    const titleNode = opfDoc.getElementsByTagNameNS('*', 'title')[0];
    const bookTitle =
      (titleNode && titleNode.textContent && titleNode.textContent.trim()) ||
      file.name.replace(/\.epub$/i, '');

    // Build manifest map id -> href
    const manifest = new Map();
    const itemEls = opfDoc.getElementsByTagName('item');
    let ncxHref = null;
    for (let i = 0; i < itemEls.length; i++) {
      const id = itemEls[i].getAttribute('id');
      const href = itemEls[i].getAttribute('href');
      const mediaType = itemEls[i].getAttribute('media-type') || '';
      if (id && href) {
        manifest.set(id, resolveRelativePath(opfDir, href));
        if (mediaType.includes('ncx') || href.endsWith('.ncx')) {
          ncxHref = resolveRelativePath(opfDir, href);
        }
      }
    }

    // Parse TOC labels from toc.ncx if available
    const tocLabels = new Map();
    if (ncxHref) {
      const ncxEntry = zip.getEntry(ncxHref);
      if (ncxEntry) {
        const ncxDir = ncxHref.includes('/') ? ncxHref.slice(0, ncxHref.lastIndexOf('/')) : '';
        const ncxDoc = parser.parseFromString(await ncxEntry.getText(), 'application/xml');
        const navPoints = ncxDoc.getElementsByTagName('navPoint');
        for (let i = 0; i < navPoints.length; i++) {
          const labelNode = navPoints[i].getElementsByTagName('text')[0];
          const contentNode = navPoints[i].getElementsByTagName('content')[0];
          if (labelNode && contentNode) {
            const src = resolveRelativePath(ncxDir, contentNode.getAttribute('src') || '');
            if (src && !tocLabels.has(src)) {
              tocLabels.set(src, labelNode.textContent.trim());
            }
          }
        }
      }
    }

    const spineEls = opfDoc.getElementsByTagName('itemref');
    const spinePaths = [];
    for (let i = 0; i < spineEls.length; i++) {
      const idref = spineEls[i].getAttribute('idref');
      if (idref && manifest.has(idref)) {
        spinePaths.push(manifest.get(idref));
      }
    }

    const paragraphs = [];
    for (let idx = 0; idx < spinePaths.length; idx++) {
      const chapterPath = spinePaths[idx];
      if (onProgress) onProgress(`EPUB bölümü okunuyor: ${idx + 1} / ${spinePaths.length}`);
      const entry = zip.getEntry(chapterPath);
      if (!entry) continue;

      const xhtmlText = await entry.getText();
      const htmlDoc = parser.parseFromString(xhtmlText, 'text/html');
      const body = htmlDoc.body || htmlDoc.documentElement;
      if (!body) continue;

      if (tocLabels.has(chapterPath)) {
        paragraphs.push({
          text: tocLabels.get(chapterPath),
          isHeading: true,
          level: 1
        });
      }

      const blocks = body.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote');
      if (blocks.length > 0) {
        for (const el of blocks) {
          // Avoid duplicating nested p inside li/blockquote
          if (el.tagName.toLowerCase() === 'blockquote' && el.querySelector('p')) continue;
          const txt = dehyphenateTurkishText(el.textContent || '')
            .replace(/\s+/g, ' ')
            .trim();
          if (!txt) continue;
          const isH = /^H[1-6]$/.test(el.tagName);
          paragraphs.push({
            text: txt,
            isHeading: isH,
            level: isH ? parseInt(el.tagName[1], 10) : 0
          });
        }
      } else {
        const fallback = buildParagraphsFromPlainText(body.textContent || '', false);
        paragraphs.push(...fallback);
      }
    }

    const language = detectLanguageHint(paragraphs);
    return {
      title: bookTitle,
      format: 'EPUB',
      language,
      languageHint: language,
      paragraphs
    };
  }

  function uint8ArrayToBase64(bytes) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const sub = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, sub);
    }
    return btoa(binary);
  }

  function guessImageMimeType(path) {
    const ext = (path.split('.').pop() || '').toLocaleLowerCase('en-US');
    if (ext === 'png') return 'image/png';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'gif') return 'image/gif';
    if (ext === 'bmp') return 'image/bmp';
    return null;
  }

  function parseRelsMap(relsXmlText, baseDir) {
    const map = new Map();
    if (!relsXmlText) return map;
    const parser = new DOMParser();
    const doc = parser.parseFromString(relsXmlText, 'application/xml');
    const rels = doc.getElementsByTagNameNS('*', 'Relationship');
    const list = rels.length ? rels : doc.getElementsByTagName('Relationship');
    for (let i = 0; i < list.length; i++) {
      const el = list[i];
      const id = el.getAttribute('Id') || '';
      const type = el.getAttribute('Type') || '';
      const target = el.getAttribute('Target') || '';
      const targetMode = el.getAttribute('TargetMode') || '';
      if (!id || !target || targetMode === 'External') continue;
      const normalizedTarget = target.replace(/\\/g, '/');
      const resolved = normalizedTarget.startsWith('/')
        ? normalizedTarget.replace(/^\/+/, '')
        : resolveRelativePath(baseDir, normalizedTarget);
      map.set(id, { id, type, target: resolved });
    }
    return map;
  }

  function extractPptxSlideParagraphs(xmlDoc, detectTitlePlaceholder) {
    const paragraphs = [];
    let slideTitle = '';
    const pNodes = xmlDoc.getElementsByTagNameNS('*', 'p');

    for (let i = 0; i < pNodes.length; i++) {
      const pNode = pNodes[i];
      const runs = [];
      const childNodes = pNode.childNodes;
      for (let c = 0; c < childNodes.length; c++) {
        const child = childNodes[c];
        const local = child.localName || child.nodeName.split(':').pop();
        if (local === 'br' || local === 'tab') {
          runs.push(' ');
        } else if (local === 'r' || local === 'fld') {
          const tNodes = child.getElementsByTagNameNS('*', 't');
          for (let j = 0; j < tNodes.length; j++) {
            runs.push(tNodes[j].textContent || '');
          }
        }
      }

      // Fallback if text nodes sit directly under <a:p> or non-standard wrappers
      if (!runs.length) {
        const directT = pNode.getElementsByTagNameNS('*', 't');
        for (let j = 0; j < directT.length; j++) {
          runs.push(directT[j].textContent || '');
        }
      }

      const combined = dehyphenateTurkishText(runs.join('')).replace(/\s+/g, ' ').trim();
      if (!combined) continue;

      let isTitle = false;
      let isChromePlaceholder = false;
      let cur = pNode.parentNode;
      while (cur && cur.nodeType === 1) {
        const curLocal = cur.localName || cur.nodeName.split(':').pop();
        if (curLocal === 'sp') {
          const ph = cur.getElementsByTagNameNS('*', 'ph')[0];
          if (ph) {
            const phType = (ph.getAttribute('type') || '').toLocaleLowerCase('en-US');
            if (phType === 'sldnum' || phType === 'dt' || phType === 'ftr' || phType === 'hdr') {
              isChromePlaceholder = true;
            } else if (detectTitlePlaceholder && (phType === 'title' || phType === 'ctrtitle')) {
              isTitle = true;
            }
          }
          break;
        }
        cur = cur.parentNode;
      }

      if (isChromePlaceholder) continue;

      if (isTitle && !slideTitle) {
        slideTitle = combined;
      } else {
        paragraphs.push(combined);
      }
    }

    return { slideTitle, paragraphs };
  }

  /**
   * PPTX Parser: reads ppt/presentation.xml + .rels for true slide order,
   * extracts <a:p>/<a:t> slide text, speaker notes (notesSlide), and embedded raster images.
   */
  async function parsePptx(file, onProgress, options = {}) {
    const includeNotes = options.includePptxNotes !== false && options.includeNotes !== false;
    const extractImages = options.extractImages !== false;
    const buffer = await file.arrayBuffer();
    const zip = await global.HizliOkuZip.openZipArchive(buffer);
    const parser = new DOMParser();

    // Optional document title from docProps/core.xml
    let docTitle = file.name.replace(/\.pptx$/i, '');
    const coreEntry = zip.getEntry('docProps/core.xml');
    if (coreEntry) {
      try {
        const coreDoc = parser.parseFromString(await coreEntry.getText(), 'application/xml');
        const titleEl = coreDoc.getElementsByTagNameNS('*', 'title')[0];
        if (titleEl && titleEl.textContent && titleEl.textContent.trim()) {
          docTitle = titleEl.textContent.trim();
        }
      } catch (_) {
        // Fallback to filename
      }
    }

    // 1. Resolve true slide order from ppt/presentation.xml + ppt/_rels/presentation.xml.rels
    let slidePaths = [];
    const presEntry = zip.getEntry('ppt/presentation.xml');
    const presRelsEntry = zip.getEntry('ppt/_rels/presentation.xml.rels');

    if (presEntry && presRelsEntry) {
      const presDoc = parser.parseFromString(await presEntry.getText(), 'application/xml');
      const presRels = parseRelsMap(await presRelsEntry.getText(), 'ppt');
      const sldIdLst = presDoc.getElementsByTagNameNS('*', 'sldIdLst')[0];
      const sldIds = sldIdLst
        ? sldIdLst.getElementsByTagNameNS('*', 'sldId')
        : presDoc.getElementsByTagNameNS('*', 'sldId');

      for (let i = 0; i < sldIds.length; i++) {
        const el = sldIds[i];
        let rId = el.getAttribute('r:id') || '';
        if (!rId) {
          for (let a = 0; a < el.attributes.length; a++) {
            const attr = el.attributes[a];
            if (attr.localName === 'id' && attr.namespaceURI && attr.namespaceURI.includes('relationships')) {
              rId = attr.value;
              break;
            }
          }
        }
        if (rId && presRels.has(rId)) {
          const target = presRels.get(rId).target;
          if (target) slidePaths.push(target);
        }
      }
    }

    // Fallback: enumerate ppt/slides/slideN.xml sorted numerically
    if (!slidePaths.length) {
      slidePaths = zip
        .listNames()
        .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
        .sort((a, b) => {
          const na = parseInt((a.match(/slide(\d+)\.xml/i) || [])[1] || '0', 10);
          const nb = parseInt((b.match(/slide(\d+)\.xml/i) || [])[1] || '0', 10);
          return na - nb;
        });
    }

    if (!slidePaths.length) {
      throw new Error('PPTX dosyasında okunabilir slayt bulunamadı.');
    }

    const paragraphs = [];
    const slideImagesMap = new Map();
    const slideSummaries = [];

    for (let idx = 0; idx < slidePaths.length; idx++) {
      const slidePath = slidePaths[idx];
      const slideNum = idx + 1;
      if (onProgress) onProgress(`PPTX slayt okunuyor: ${slideNum} / ${slidePaths.length}`);

      const slideEntry = zip.getEntry(slidePath);
      if (!slideEntry) continue;

      const slideDoc = parser.parseFromString(await slideEntry.getText(), 'application/xml');
      const { slideTitle, paragraphs: bodyParas } = extractPptxSlideParagraphs(slideDoc, true);

      // Deduplicate identical consecutive lines inside a slide
      const uniqueBody = [];
      for (const pText of bodyParas) {
        if (pText !== slideTitle && uniqueBody[uniqueBody.length - 1] !== pText) {
          uniqueBody.push(pText);
        }
      }

      const headingText = slideTitle ? `Slayt ${slideNum}: ${slideTitle}` : `Slayt ${slideNum}`;
      paragraphs.push({
        text: headingText,
        isHeading: true,
        level: 1,
        slideNumber: slideNum,
        isMarker: !slideTitle
      });

      for (const pText of uniqueBody) {
        paragraphs.push({
          text: pText,
          isHeading: false,
          slideNumber: slideNum
        });
      }

      // Inspect slide relationships for speaker notes & embedded images
      const lastSlash = slidePath.lastIndexOf('/');
      const slideDir = lastSlash >= 0 ? slidePath.slice(0, lastSlash) : '';
      const slideFile = lastSlash >= 0 ? slidePath.slice(lastSlash + 1) : slidePath;
      const slideRelsPath = slideDir ? `${slideDir}/_rels/${slideFile}.rels` : `_rels/${slideFile}.rels`;
      const slideRelsEntry = zip.getEntry(slideRelsPath);

      let notesEntry = null;
      if (slideRelsEntry) {
        const slideRels = parseRelsMap(await slideRelsEntry.getText(), slideDir);
        for (const rel of slideRels.values()) {
          if (rel.type.endsWith('/notesSlide') && !notesEntry) {
            notesEntry = zip.getEntry(rel.target);
          } else if (extractImages && rel.type.endsWith('/image')) {
            const mimeType = guessImageMimeType(rel.target);
            if (!mimeType) continue;
            if (slideImagesMap.has(rel.target)) {
              const existing = slideImagesMap.get(rel.target);
              if (!existing.slideNumbers.includes(slideNum)) {
                existing.slideNumbers.push(slideNum);
              }
              continue;
            }
            const imgEntry = zip.getEntry(rel.target);
            if (imgEntry) {
              try {
                const bytes = await imgEntry.getBytes();
                // Skip tiny UI icons/bullets (< 2 KB)
                if (bytes && bytes.length >= 2048) {
                  const blob = new Blob([bytes], { type: mimeType });
                  const dataUrl = `data:${mimeType};base64,${uint8ArrayToBase64(bytes)}`;
                  const fileName = rel.target.split('/').pop() || `slide-${slideNum}-img`;
                  slideImagesMap.set(rel.target, {
                    name: fileName,
                    path: rel.target,
                    slideNumber: slideNum,
                    slideNumbers: [slideNum],
                    mimeType,
                    blob,
                    dataUrl
                  });
                }
              } catch (_) {
                // Ignore unreadable media item
              }
            }
          }
        }
      } else if (includeNotes) {
        const fallbackNotes = zip.getEntry(`ppt/notesSlides/notesSlide${slideNum}.xml`);
        if (fallbackNotes) notesEntry = fallbackNotes;
      }

      let slideNotesCount = 0;
      if (includeNotes && notesEntry) {
        try {
          const notesDoc = parser.parseFromString(await notesEntry.getText(), 'application/xml');
          const { paragraphs: noteParas } = extractPptxSlideParagraphs(notesDoc, false);
          const cleanNotes = noteParas.filter((n) => !/^\d{1,3}$/.test(n));
          slideNotesCount = cleanNotes.length;
          for (const noteText of cleanNotes) {
            paragraphs.push({
              text: noteText,
              isHeading: false,
              isNote: true,
              slideNumber: slideNum
            });
          }
        } catch (_) {
          // Ignore malformed notes XML
        }
      }

      slideSummaries.push({
        slideNumber: slideNum,
        title: slideTitle || `Slayt ${slideNum}`,
        headingText,
        bodyCount: uniqueBody.length,
        noteCount: slideNotesCount,
        hasNotes: slideNotesCount > 0
      });
    }

    const slideImages = Array.from(slideImagesMap.values());
    const language = detectLanguageHint(paragraphs);

    return {
      title: docTitle,
      format: 'PPTX',
      language,
      languageHint: language,
      slideCount: slidePaths.length,
      slides: slideSummaries,
      slideImages,
      paragraphs
    };
  }

  async function parseFile(file, onProgress, options = {}) {
    const ext = (file.name.split('.').pop() || '').toLocaleLowerCase('en-US');
    if (ext === 'pdf') return parsePdf(file, onProgress);
    if (ext === 'docx') return parseDocx(file);
    if (ext === 'epub') return parseEpub(file, onProgress);
    if (ext === 'pptx') return parsePptx(file, onProgress, options);
    if (ext === 'md' || ext === 'markdown') return parseTextOrMarkdown(file, true);
    if (ext === 'txt') return parseTextOrMarkdown(file, false);
    throw new Error(`Desteklenmeyen dosya formatı (.${ext}). PDF, DOCX, EPUB, PPTX, TXT veya MD yükleyin.`);
  }

  function parsePastedText(title, rawText) {
    const paragraphs = buildParagraphsFromPlainText(rawText, false);
    const language = detectLanguageHint(paragraphs);
    return {
      title: (title || '').trim() || 'Yapıştırılan Metin',
      format: 'Metin',
      language,
      languageHint: language,
      paragraphs
    };
  }

  global.HizliOkuParsers = {
    parseFile,
    parsePastedText,
    parsePptx,
    detectTextLanguage,
    detectLanguageHint,
    dehyphenateTurkishText
  };
})(window);
