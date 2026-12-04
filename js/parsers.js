/**
 * Multi-format Turkish Document Parser (PDF, DOCX, EPUB, TXT, MD)
 * Implements Turkish encoding detection, NFC normalization, de-hyphenation,
 * PDF multi-column sorting + header/footer filtering, DOCX & EPUB spine extraction.
 */
(function (global) {
  'use strict';

  const PDFJS_CDN_BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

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
    return {
      title: file.name.replace(/\.(txt|md|markdown)$/i, ''),
      format: isMarkdown ? 'Markdown' : 'TXT',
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

    return {
      title: file.name.replace(/\.pdf$/i, ''),
      format: 'PDF',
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

    return {
      title: file.name.replace(/\.docx$/i, ''),
      format: 'DOCX',
      paragraphs
    };
  }

  function resolveRelativePath(baseDir, relPath) {
    const cleanRel = decodeURIComponent(relPath.split('#')[0]);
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

    return {
      title: bookTitle,
      format: 'EPUB',
      paragraphs
    };
  }

  async function parseFile(file, onProgress) {
    const ext = (file.name.split('.').pop() || '').toLocaleLowerCase('en-US');
    if (ext === 'pdf') return parsePdf(file, onProgress);
    if (ext === 'docx') return parseDocx(file);
    if (ext === 'epub') return parseEpub(file, onProgress);
    if (ext === 'md' || ext === 'markdown') return parseTextOrMarkdown(file, true);
    if (ext === 'txt') return parseTextOrMarkdown(file, false);
    throw new Error(`Desteklenmeyen dosya formatı (.${ext}). PDF, DOCX, EPUB, TXT veya MD yükleyin.`);
  }

  function parsePastedText(title, rawText) {
    const paragraphs = buildParagraphsFromPlainText(rawText, false);
    return {
      title: (title || '').trim() || 'Yapıştırılan Metin',
      format: 'Metin',
      paragraphs
    };
  }

  global.HizliOkuParsers = {
    parseFile,
    parsePastedText,
    dehyphenateTurkishText
  };
})(window);
