/**
 * Main Application Controller for HızlıOku
 */
(function (global) {
  'use strict';

  const CURATED_FONTS = [
    {
      id: 'atkinson',
      name: 'Atkinson Hyperlegible',
      tag: 'En Net Ayrım',
      family: "'Atkinson Hyperlegible', 'Segoe UI', sans-serif",
      sample: 'Türkçe hızlı okuma: şğüöçıİ — 0O 1lI'
    },
    {
      id: 'lexend',
      name: 'Lexend',
      tag: 'Akıcı Hız',
      family: "'Lexend', 'Segoe UI', sans-serif",
      sample: 'Göz yorgunluğunu azaltan akıcı harf aralığı'
    },
    {
      id: 'inter',
      name: 'Inter',
      tag: 'Modern Sans',
      family: "'Inter', 'Segoe UI', sans-serif",
      sample: 'Keskin, dengeli ve yüksek hızda okunaklı'
    },
    {
      id: 'literata',
      name: 'Literata',
      tag: 'Kitap Serif',
      family: "'Literata', Georgia, serif",
      sample: 'Uzun kitap okumaları için editoryal serif'
    },
    {
      id: 'merriweather',
      name: 'Merriweather',
      tag: 'Klasik Serif',
      family: "'Merriweather', Georgia, serif",
      sample: 'Yüksek kontrastlı, rahat gövde yapısı'
    },
    {
      id: 'jetbrains',
      name: 'JetBrains Mono',
      tag: 'Sabit Genişlik',
      family: "'JetBrains Mono', Consolas, monospace",
      sample: 'Eşit harf genişliği ile ritmik odak'
    },
    {
      id: 'opendyslexic',
      name: 'OpenDyslexic',
      tag: 'Disleksi Dostu',
      family: "'OpenDyslexic', 'Atkinson Hyperlegible', sans-serif",
      sample: 'Harf dönmesini önleyen ağırlıklı taban'
    },
    {
      id: 'system',
      name: 'Sistem Yazı Tipi (Segoe UI)',
      tag: 'Çevrimdışı',
      family: "'Segoe UI', Verdana, Tahoma, sans-serif",
      sample: 'İnternet olmadan her zaman hazır net görünüm'
    }
  ];

  const THEME_PRESETS = [
    {
      id: 'night-focus',
      name: 'Gece Odağı',
      stageBg: '#0b0f17',
      stageText: '#e2e8f0',
      orpColor: '#ef4444',
      guideColor: '#334155'
    },
    {
      id: 'oled-black',
      name: 'OLED Siyah',
      stageBg: '#000000',
      stageText: '#f8fafc',
      orpColor: '#f97316',
      guideColor: '#27272a'
    },
    {
      id: 'warm-sepia',
      name: 'Sepya Kâğıt',
      stageBg: '#f5ecd7',
      stageText: '#2c241b',
      orpColor: '#c2410c',
      guideColor: '#cbbba0'
    },
    {
      id: 'daylight',
      name: 'Gün Işığı',
      stageBg: '#ffffff',
      stageText: '#0f172a',
      orpColor: '#dc2626',
      guideColor: '#cbd5e1'
    },
    {
      id: 'forest-sage',
      name: 'Orman Göz Dostu',
      stageBg: '#101e19',
      stageText: '#d9ede4',
      orpColor: '#f59e0b',
      guideColor: '#28453b'
    },
    {
      id: 'high-contrast',
      name: 'Yüksek Kontrast',
      stageBg: '#0a0a0a',
      stageText: '#fde047',
      orpColor: '#38bdf8',
      guideColor: '#404040'
    }
  ];

  const DEFAULT_SETTINGS = {
    wpm: 350,
    dynamicTiming: true,
    warmup: true,
    syllableSplit: true,
    autoFollow: true,
    fontId: 'atkinson',
    fontSize: 56,
    showGuides: true,
    themeId: 'night-focus',
    stageBg: '#0b0f17',
    stageText: '#e2e8f0',
    orpColor: '#ef4444',
    guideColor: '#334155',
    syncContextTheme: true
  };

  const DEMO_PARAGRAPHS = [
    {
      text: 'Türkçe Hızlı Okuma ve ORP Bilimi',
      isHeading: true,
      level: 1
    },
    {
      text: 'Hızlı Seri Görsel Sunum (RSVP), gözlerin satır boyunca hareket etme zorunluluğunu ortadan kaldırarak kelimeleri tek bir odak noktasında art arda gösterir. Böylece klasik okuma süresinin büyük bölümünü tüketen göz sıçramaları (sakkad) en aza iner.',
      isHeading: false
    },
    {
      text: 'Optimal Tanıma Noktası (ORP) Nedir?',
      isHeading: true,
      level: 2
    },
    {
      text: 'İnsan gözü bir kelimeyi okurken tam ortasına değil, kelimenin hafifçe soluna odaklandığında kelimeyi en hızlı şekilde tanır. Türkçe sondan eklemeli bir dil olduğu için kökün sol tarafta yer alması ORP hizalamasını daha da önemli kılar; örneğin "bilgisayarlardan" veya "Türkiye\'nin" gibi kelimelerde odak harfi anlamlı köke kilitlenir.',
      isHeading: false
    },
    {
      text: 'Dosyalarınızı Nasıl Okuyabilirsiniz?',
      isHeading: true,
      level: 2
    },
    {
      text: 'Üstteki "Dosya Yükle" düğmesini kullanabilir ya da PDF, DOCX, EPUB, TXT veya Markdown dosyanızı doğrudan bu ekranın üzerine sürükleyip bırakabilirsiniz. Sağdaki konum panelinden metnin neresinde olduğunuzu canlı takip edebilir, istediğiniz kelimeye tıklayarak anında o noktaya atlayabilirsiniz.',
      isHeading: false
    },
    {
      text: 'Kişiselleştirilebilir Yazı Tipi ve Renkler',
      isHeading: true,
      level: 2
    },
    {
      text: 'En sağdaki stüdyo panelinden Atkinson Hyperlegible, Lexend, Literata veya JetBrains Mono gibi okunaklı yazı tiplerini seçebilir; yazı arka planını, metin rengini ve odak harfi rengini göz zevkinize göre özelleştirebilirsiniz. Hazırsanız Space tuşuna basın ve hızınızı artırın!',
      isHeading: false
    }
  ];

  // State
  let settings = global.HizliOkuStorage.loadSettings(DEFAULT_SETTINGS);
  let currentRawDoc = {
    id: 'demo-doc',
    title: 'Örnek Metin: Türkçe Hızlı Okuma Bilimi',
    format: 'Demo',
    paragraphs: DEMO_PARAGRAPHS,
    bookmarks: [],
    lastIndex: 0
  };
  let docModel = null;
  let renderedWindowRange = { startPara: -1, endPara: -1 };
  let lastHighlightedPara = -1;
  let lastHighlightedToken = -1;
  let saveProgressTimer = null;

  // DOM References
  const el = {
    app: document.getElementById('app'),
    dropOverlay: document.getElementById('dropOverlay'),
    fileInput: document.getElementById('fileInput'),
    btnPasteModal: document.getElementById('btnPasteModal'),
    btnLibrary: document.getElementById('btnLibrary'),
    libraryCount: document.getElementById('libraryCount'),
    btnToggleLocation: document.getElementById('btnToggleLocation'),
    btnToggleStudio: document.getElementById('btnToggleStudio'),
    btnFocusMode: document.getElementById('btnFocusMode'),
    btnShortcuts: document.getElementById('btnShortcuts'),

    docTitle: document.getElementById('docTitle'),
    docChapter: document.getElementById('docChapter'),
    statPosition: document.getElementById('statPosition'),
    statPercent: document.getElementById('statPercent'),
    statEta: document.getElementById('statEta'),

    rsvpStage: document.getElementById('rsvpStage'),
    orpCanvas: document.getElementById('orpCanvas'),
    activeWpmBadge: document.getElementById('activeWpmBadge'),
    warmupBadge: document.getElementById('warmupBadge'),
    focusExitHint: document.getElementById('focusExitHint'),
    stageEmptyHint: document.getElementById('stageEmptyHint'),

    progressScrubber: document.getElementById('progressScrubber'),
    scrubberSentence: document.getElementById('scrubberSentence'),
    scrubberPreview: document.getElementById('scrubberPreview'),
    bookmarkMarkers: document.getElementById('bookmarkMarkers'),

    btnPrevSentence: document.getElementById('btnPrevSentence'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnNextSentence: document.getElementById('btnNextSentence'),
    btnBookmark: document.getElementById('btnBookmark'),

    wpmSlider: document.getElementById('wpmSlider'),
    wpmValue: document.getElementById('wpmValue'),
    btnWpmDown: document.getElementById('btnWpmDown'),
    btnWpmUp: document.getElementById('btnWpmUp'),
    chkDynamicTiming: document.getElementById('chkDynamicTiming'),
    chkWarmup: document.getElementById('chkWarmup'),
    chkSyllableSplit: document.getElementById('chkSyllableSplit'),

    locationPanel: document.getElementById('locationPanel'),
    studioPanel: document.getElementById('studioPanel'),
    chkAutoFollow: document.getElementById('chkAutoFollow'),
    contextReader: document.getElementById('contextReader'),
    tocList: document.getElementById('tocList'),
    bookmarkList: document.getElementById('bookmarkList'),

    fontCardList: document.getElementById('fontCardList'),
    fontSizeSlider: document.getElementById('fontSizeSlider'),
    fontSizeValue: document.getElementById('fontSizeValue'),
    chkShowGuides: document.getElementById('chkShowGuides'),
    themePresetGrid: document.getElementById('themePresetGrid'),
    colorStageBg: document.getElementById('colorStageBg'),
    colorStageText: document.getElementById('colorStageText'),
    colorOrpAccent: document.getElementById('colorOrpAccent'),
    colorGuide: document.getElementById('colorGuide'),
    hexStageBg: document.getElementById('hexStageBg'),
    hexStageText: document.getElementById('hexStageText'),
    hexOrpAccent: document.getElementById('hexOrpAccent'),
    hexGuide: document.getElementById('hexGuide'),
    chkSyncContextTheme: document.getElementById('chkSyncContextTheme'),
    btnResetAppearance: document.getElementById('btnResetAppearance'),

    pasteModal: document.getElementById('pasteModal'),
    pasteTitleInput: document.getElementById('pasteTitleInput'),
    pasteTextarea: document.getElementById('pasteTextarea'),
    btnConfirmPaste: document.getElementById('btnConfirmPaste'),
    libraryModal: document.getElementById('libraryModal'),
    libraryList: document.getElementById('libraryList'),
    shortcutsModal: document.getElementById('shortcutsModal'),
    toast: document.getElementById('toast')
  };

  let renderer = null;
  let rsvpLoop = null;
  let toastTimeout = null;

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.toast.classList.add('hidden'), 3000);
  }

  function hashDocumentSignature(title, paragraphs) {
    const sample = title + '|' + (paragraphs[0] ? paragraphs[0].text.slice(0, 80) : '') + '|' + paragraphs.length;
    let h = 2166136261;
    for (let i = 0; i < sample.length; i++) {
      h ^= sample.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'doc_' + (h >>> 0).toString(16);
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return { r: 11, g: 15, b: 23 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function formatEta(remainingTokens, wpm) {
    if (!remainingTokens || remainingTokens <= 0) return '00:00';
    const totalSeconds = Math.ceil((remainingTokens / Math.max(50, wpm)) * 60);
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function getSelectedFontObj() {
    return CURATED_FONTS.find((f) => f.id === settings.fontId) || CURATED_FONTS[0];
  }

  function applyAppearanceToUI() {
    const fontObj = getSelectedFontObj();
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--stage-bg', settings.stageBg);
    rootStyle.setProperty('--stage-text', settings.stageText);
    rootStyle.setProperty('--orp-color', settings.orpColor);
    rootStyle.setProperty('--guide-color', settings.guideColor);
    rootStyle.setProperty('--stage-font', fontObj.family);

    if (settings.syncContextTheme) {
      const orpRgb = hexToRgb(settings.orpColor);
      rootStyle.setProperty('--ctx-bg', settings.stageBg);
      rootStyle.setProperty('--ctx-text', settings.stageText);
      rootStyle.setProperty('--ctx-word-bg', `rgba(${orpRgb.r}, ${orpRgb.g}, ${orpRgb.b}, 0.24)`);
      rootStyle.setProperty('--ctx-word-border', settings.orpColor);
    } else {
      rootStyle.setProperty('--ctx-bg', '#0b0f17');
      rootStyle.setProperty('--ctx-text', '#cbd5e1');
      rootStyle.setProperty('--ctx-word-bg', 'rgba(239, 68, 68, 0.25)');
      rootStyle.setProperty('--ctx-word-border', '#ef4444');
    }

    // Sync form controls
    el.fontSizeSlider.value = settings.fontSize;
    el.fontSizeValue.textContent = `${settings.fontSize} px`;
    el.chkShowGuides.checked = settings.showGuides;
    el.chkSyncContextTheme.checked = settings.syncContextTheme;

    el.colorStageBg.value = settings.stageBg;
    el.colorStageText.value = settings.stageText;
    el.colorOrpAccent.value = settings.orpColor;
    el.colorGuide.value = settings.guideColor;

    el.hexStageBg.textContent = settings.stageBg.toUpperCase();
    el.hexStageText.textContent = settings.stageText.toUpperCase();
    el.hexOrpAccent.textContent = settings.orpColor.toUpperCase();
    el.hexGuide.textContent = settings.guideColor.toUpperCase();

    // Active states on font cards & theme swatches
    el.fontCardList.querySelectorAll('.font-card').forEach((card) => {
      card.classList.toggle('active', card.dataset.fontId === settings.fontId);
    });
    el.themePresetGrid.querySelectorAll('.theme-swatch').forEach((sw) => {
      sw.classList.toggle('active', sw.dataset.themeId === settings.themeId);
    });

    if (renderer) {
      renderer.updateConfig({
        fontFamily: fontObj.family,
        fontSize: settings.fontSize,
        bgColor: settings.stageBg,
        textColor: settings.stageText,
        orpColor: settings.orpColor,
        guideColor: settings.guideColor,
        showGuides: settings.showGuides
      });
    }
  }

  function renderFontCards() {
    el.fontCardList.innerHTML = '';
    for (const font of CURATED_FONTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'font-card' + (font.id === settings.fontId ? ' active' : '');
      btn.dataset.fontId = font.id;
      btn.innerHTML = `
        <div class="font-card-top">
          <span class="font-card-name">${font.name}</span>
          <span class="font-card-tag">${font.tag}</span>
        </div>
        <div class="font-card-sample" style="font-family: ${font.family}">${font.sample}</div>
      `;
      btn.addEventListener('click', () => {
        settings.fontId = font.id;
        global.HizliOkuStorage.saveSettings(settings);
        applyAppearanceToUI();
      });
      el.fontCardList.appendChild(btn);
    }
  }

  function renderThemePresets() {
    el.themePresetGrid.innerHTML = '';
    for (const theme of THEME_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-swatch' + (theme.id === settings.themeId ? ' active' : '');
      btn.dataset.themeId = theme.id;
      btn.innerHTML = `
        <span class="swatch-dots" style="background:${theme.stageBg}; color:${theme.stageText};">
          A<span style="color:${theme.orpColor}">B</span>
        </span>
        <span>${theme.name}</span>
      `;
      btn.addEventListener('click', () => {
        settings.themeId = theme.id;
        settings.stageBg = theme.stageBg;
        settings.stageText = theme.stageText;
        settings.orpColor = theme.orpColor;
        settings.guideColor = theme.guideColor;
        global.HizliOkuStorage.saveSettings(settings);
        applyAppearanceToUI();
      });
      el.themePresetGrid.appendChild(btn);
    }
  }

  function getCurrentChapterTitle(tokenIndex) {
    if (!docModel || !docModel.toc.length) return docModel ? docModel.format : '';
    let active = docModel.toc[0];
    for (const item of docModel.toc) {
      if (item.tokenIndex <= tokenIndex) active = item;
      else break;
    }
    return active ? active.title : docModel.format;
  }

  /**
   * Renders a windowed slice of paragraphs around activeParaIndex
   * so massive 500-page PDFs/EPUBs stay instantaneous while showing exact live context.
   */
  function renderContextWindow(activeTokenIndex, forceRebuild = false) {
    if (!docModel || !docModel.tokens.length) {
      el.contextReader.innerHTML = '<p class="ctx-para">Henüz metin yüklenmedi.</p>';
      return;
    }

    const token = docModel.tokens[activeTokenIndex] || docModel.tokens[0];
    const activePara = token.paragraphIndex;
    const activeSentence = token.sentenceIndex;

    const WINDOW_RADIUS = 18;
    const totalParas = docModel.paragraphs.length;
    const needsRebuild =
      forceRebuild ||
      activePara < renderedWindowRange.startPara + 3 ||
      activePara > renderedWindowRange.endPara - 3;

    if (needsRebuild) {
      const startPara = Math.max(0, activePara - WINDOW_RADIUS);
      const endPara = Math.min(totalParas - 1, activePara + WINDOW_RADIUS);
      renderedWindowRange = { startPara, endPara };

      const frag = document.createDocumentFragment();

      if (startPara > 0) {
        const topHint = document.createElement('div');
        topHint.className = 'ctx-ellipsis';
        topHint.textContent = `▲ Önceki ${startPara} paragraf (başa dönmek için tıklayın)`;
        topHint.addEventListener('click', () => rsvpLoop.seek(0));
        frag.appendChild(topHint);
      }

      for (let pIdx = startPara; pIdx <= endPara; pIdx++) {
        const para = docModel.paragraphs[pIdx];
        const pEl = document.createElement('p');
        pEl.className = 'ctx-para' + (para.isHeading ? ' ctx-heading' : '');
        pEl.dataset.paraIndex = String(pIdx);

        for (let tIdx = para.startToken; tIdx <= para.endToken; tIdx++) {
          const tok = docModel.tokens[tIdx];
          const span = document.createElement('span');
          span.className = 'ctx-word';
          span.dataset.tokenIndex = String(tIdx);
          span.dataset.sentenceIndex = String(tok.sentenceIndex);
          span.textContent = tok.text;
          pEl.appendChild(span);
          if (tIdx < para.endToken) {
            pEl.appendChild(document.createTextNode(' '));
          }
        }
        frag.appendChild(pEl);
      }

      if (endPara < totalParas - 1) {
        const remaining = totalParas - 1 - endPara;
        const botHint = document.createElement('div');
        botHint.className = 'ctx-ellipsis';
        botHint.textContent = `▼ Devamında ${remaining} paragraf daha var`;
        frag.appendChild(botHint);
      }

      el.contextReader.innerHTML = '';
      el.contextReader.appendChild(frag);
      lastHighlightedToken = -1;
      lastHighlightedPara = -1;
    }

    // Update sentence & active word highlight efficiently
    const prevWords = el.contextReader.querySelectorAll('.ctx-word.in-sentence, .ctx-word.active-word');
    prevWords.forEach((node) => {
      node.classList.remove('in-sentence', 'active-word');
    });

    const sentenceNodes = el.contextReader.querySelectorAll(
      `.ctx-word[data-sentence-index="${activeSentence}"]`
    );
    sentenceNodes.forEach((node) => node.classList.add('in-sentence'));

    const activeWordNode = el.contextReader.querySelector(
      `.ctx-word[data-token-index="${activeTokenIndex}"]`
    );
    if (activeWordNode) {
      activeWordNode.classList.add('active-word');
      if (settings.autoFollow && (lastHighlightedToken !== activeTokenIndex || needsRebuild)) {
        const container = el.contextReader;
        const nodeTop = activeWordNode.offsetTop;
        const containerHeight = container.clientHeight;
        const scrollTop = container.scrollTop;
        // Keep active word comfortably inside middle band of context view
        if (nodeTop < scrollTop + 55 || nodeTop > scrollTop + containerHeight - 75) {
          container.scrollTo({
            top: Math.max(0, nodeTop - containerHeight * 0.38),
            behavior: rsvpLoop && rsvpLoop.isPlaying ? 'auto' : 'smooth'
          });
        }
      }
    }

    lastHighlightedToken = activeTokenIndex;
    lastHighlightedPara = activePara;
  }

  function renderToc(activeTokenIndex) {
    if (!docModel || !docModel.toc.length) {
      el.tocList.innerHTML =
        '<div class="list-item-sub" style="padding:12px;">Bu belgede başlık / bölüm işareti bulunamadı.</div>';
      return;
    }

    let currentIdx = 0;
    for (let i = 0; i < docModel.toc.length; i++) {
      if (docModel.toc[i].tokenIndex <= activeTokenIndex) currentIdx = i;
      else break;
    }

    el.tocList.innerHTML = '';
    docModel.toc.forEach((entry, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-item' + (idx === currentIdx ? ' current' : '');
      const indent = Math.max(0, (entry.level - 1) * 12);
      const pct = docModel.tokens.length
        ? ((entry.tokenIndex / docModel.tokens.length) * 100).toFixed(1)
        : '0.0';
      btn.style.paddingLeft = `${11 + indent}px`;
      btn.innerHTML = `
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${entry.title}</span>
        <span class="list-item-sub">%${pct}</span>
      `;
      btn.addEventListener('click', () => {
        rsvpLoop.seek(entry.tokenIndex);
        renderContextWindow(entry.tokenIndex, true);
      });
      el.tocList.appendChild(btn);
    });
  }

  function renderBookmarks() {
    const marks = currentRawDoc.bookmarks || [];
    el.bookmarkMarkers.innerHTML = '';
    el.bookmarkList.innerHTML = '';

    const total = docModel ? Math.max(1, docModel.tokens.length - 1) : 1;
    marks.forEach((bm) => {
      const pin = document.createElement('span');
      pin.className = 'bookmark-pin';
      pin.style.left = `${(bm.tokenIndex / total) * 100}%`;
      el.bookmarkMarkers.appendChild(pin);
    });

    if (!marks.length) {
      el.bookmarkList.innerHTML =
        '<div class="list-item-sub" style="padding:12px;">Henüz yer imi eklenmedi. Okurken <b>B</b> tuşuna veya 🔖 düğmesine basın.</div>';
      return;
    }

    marks
      .slice()
      .sort((a, b) => a.tokenIndex - b.tokenIndex)
      .forEach((bm) => {
        const row = document.createElement('div');
        row.className = 'list-item';
        row.innerHTML = `
          <div style="min-width:0; flex:1;">
            <div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">🔖 ${bm.snippet}</div>
            <div class="list-item-sub">Kelime ${bm.tokenIndex + 1} • %${bm.percent}</div>
          </div>
          <button class="btn-link" type="button" data-del-bm="${bm.tokenIndex}">Sil</button>
        `;
        row.addEventListener('click', (e) => {
          if (e.target.dataset.delBm !== undefined) {
            currentRawDoc.bookmarks = currentRawDoc.bookmarks.filter(
              (x) => x.tokenIndex !== Number(e.target.dataset.delBm)
            );
            renderBookmarks();
            persistCurrentDocProgress();
            return;
          }
          rsvpLoop.seek(bm.tokenIndex);
          renderContextWindow(bm.tokenIndex, true);
        });
        el.bookmarkList.appendChild(row);
      });
  }

  function updateStatusReadouts(token, index, effectiveWpm, isWarmingUp) {
    const total = docModel ? docModel.tokens.length : 0;
    const pct = total > 1 ? (index / (total - 1)) * 100 : total === 1 ? 100 : 0;

    el.statPosition.textContent = `${total ? index + 1 : 0} / ${total}`;
    el.statPercent.textContent = `%${pct.toFixed(1)}`;
    el.statEta.textContent = `⏱ ${formatEta(Math.max(0, total - index - 1), settings.wpm)}`;
    el.docChapter.textContent = getCurrentChapterTitle(index);

    el.activeWpmBadge.textContent = `${effectiveWpm} K/dk`;
    el.warmupBadge.classList.toggle('hidden', !isWarmingUp);

    el.progressScrubber.max = Math.max(0, total - 1);
    el.progressScrubber.value = index;

    if (token && docModel) {
      el.scrubberSentence.textContent = `Cümle ${token.sentenceIndex + 1} / ${docModel.sentences.length}`;
      const snippetEnd = Math.min(total, index + 6);
      const previewWords = docModel.tokens.slice(index, snippetEnd).map((t) => t.text).join(' ');
      el.scrubberPreview.textContent = previewWords;
    }
  }

  function schedulePersistProgress() {
    clearTimeout(saveProgressTimer);
    saveProgressTimer = setTimeout(persistCurrentDocProgress, 700);
  }

  async function persistCurrentDocProgress() {
    if (!currentRawDoc || currentRawDoc.id === 'demo-doc') return;
    currentRawDoc.lastIndex = rsvpLoop ? rsvpLoop.currentIndex : 0;
    currentRawDoc.updatedAt = Date.now();
    currentRawDoc.totalWords = docModel ? docModel.tokens.length : 0;
    await global.HizliOkuStorage.saveDocumentRecord(currentRawDoc);
    refreshLibraryBadge();
  }

  async function refreshLibraryBadge() {
    const list = await global.HizliOkuStorage.listDocumentRecords();
    el.libraryCount.textContent = String(list.length);
  }

  function loadDocumentModel(rawDoc, startIndex = 0, saveToLibrary = false) {
    currentRawDoc = rawDoc;
    docModel = global.HizliOkuEngine.buildDocumentTokens(rawDoc, {
      syllableSplit: settings.syllableSplit
    });

    if (!docModel.tokens.length) {
      showToast('Dosyadan okunabilir metin çıkarılamadı.');
      return;
    }

    el.docTitle.textContent = `${docModel.title} (${docModel.format})`;

    const clampedIndex = Math.max(0, Math.min(startIndex, docModel.tokens.length - 1));
    rsvpLoop.setDocument(docModel.tokens, docModel.sentences, clampedIndex);
    el.stageEmptyHint.classList.toggle('hidden', clampedIndex > 0);

    renderContextWindow(clampedIndex, true);
    renderToc(clampedIndex);
    renderBookmarks();

    if (saveToLibrary) {
      currentRawDoc.totalWords = docModel.tokens.length;
      currentRawDoc.lastIndex = clampedIndex;
      currentRawDoc.updatedAt = Date.now();
      global.HizliOkuStorage.saveDocumentRecord(currentRawDoc).then(refreshLibraryBadge);
    }
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;

    showToast(`"${file.name}" hazırlanıyor...`);
    try {
      const parsed = await global.HizliOkuParsers.parseFile(file, (msg) => {
        el.docChapter.textContent = msg;
      });

      const id = hashDocumentSignature(parsed.title, parsed.paragraphs);
      const existing = await global.HizliOkuStorage.getDocumentRecord(id);

      const rawDoc = {
        id,
        title: parsed.title,
        format: parsed.format,
        paragraphs: parsed.paragraphs,
        bookmarks: existing ? existing.bookmarks || [] : [],
        lastIndex: existing ? existing.lastIndex || 0 : 0,
        updatedAt: Date.now()
      };

      loadDocumentModel(rawDoc, rawDoc.lastIndex, true);
      if (rawDoc.lastIndex > 0) {
        showToast(`"${parsed.title}" yüklendi — kaldığınız ${rawDoc.lastIndex + 1}. kelimeden devam!`);
      } else {
        showToast(`"${parsed.title}" başarıyla yüklendi (${docModel.tokens.length} kelime).`);
      }
    } catch (err) {
      console.error(err);
      showToast(`Hata: ${err.message || 'Dosya okunamadı.'}`);
    } finally {
      el.fileInput.value = '';
    }
  }

  function updateSpeed(newWpm) {
    const clamped = Math.max(100, Math.min(1200, Math.round(newWpm / 5) * 5));
    settings.wpm = clamped;
    el.wpmSlider.value = clamped;
    el.wpmValue.textContent = String(clamped);
    document.querySelectorAll('.speed-presets .chip-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.wpm) === clamped);
    });
    if (rsvpLoop) {
      rsvpLoop.setSpeed(clamped);
      updateStatusReadouts(
        docModel ? docModel.tokens[rsvpLoop.currentIndex] : null,
        rsvpLoop.currentIndex,
        rsvpLoop.getEffectiveWPM(),
        false
      );
    }
    global.HizliOkuStorage.saveSettings(settings);
  }

  function addBookmarkAtCurrent() {
    if (!docModel || !docModel.tokens.length) return;
    const idx = rsvpLoop.currentIndex;
    const exists = (currentRawDoc.bookmarks || []).some((b) => b.tokenIndex === idx);
    if (exists) {
      showToast('Bu konumda zaten yer imi var.');
      return;
    }
    const snippet = docModel.tokens
      .slice(idx, Math.min(docModel.tokens.length, idx + 5))
      .map((t) => t.text)
      .join(' ');
    const pct = ((idx / Math.max(1, docModel.tokens.length - 1)) * 100).toFixed(1);
    currentRawDoc.bookmarks = currentRawDoc.bookmarks || [];
    currentRawDoc.bookmarks.push({ tokenIndex: idx, snippet, percent: pct });
    renderBookmarks();
    persistCurrentDocProgress();
    showToast(`Yer imi eklendi (Kelime ${idx + 1})`);
  }

  async function openLibraryModal() {
    const records = await global.HizliOkuStorage.listDocumentRecords();
    el.libraryList.innerHTML = '';

    if (!records.length) {
      el.libraryList.innerHTML =
        '<p class="section-desc">Henüz kaydedilmiş dosya yok. PDF, DOCX, EPUB, TXT veya MD yüklediğinizde otomatik olarak burada listelenir.</p>';
    } else {
      records.forEach((rec) => {
        const pct = rec.totalWords ? (((rec.lastIndex || 0) / Math.max(1, rec.totalWords - 1)) * 100).toFixed(1) : '0.0';
        const card = document.createElement('div');
        card.className = 'library-card';
        card.innerHTML = `
          <div class="library-card-info">
            <div class="library-card-title">${rec.title} (${rec.format})</div>
            <div class="library-card-meta">Konum: ${(rec.lastIndex || 0) + 1} / ${rec.totalWords || '?'} kelime (%${pct})</div>
          </div>
          <div class="library-card-actions">
            <button class="btn btn-primary" type="button" data-open-id="${rec.id}">Aç</button>
            <button class="btn btn-ghost" type="button" data-del-id="${rec.id}">Sil</button>
          </div>
        `;
        card.querySelector('[data-open-id]').addEventListener('click', () => {
          loadDocumentModel(rec, rec.lastIndex || 0, false);
          el.libraryModal.classList.add('hidden');
        });
        card.querySelector('[data-del-id]').addEventListener('click', async () => {
          await global.HizliOkuStorage.deleteDocumentRecord(rec.id);
          refreshLibraryBadge();
          openLibraryModal();
        });
        el.libraryList.appendChild(card);
      });
    }
    el.libraryModal.classList.remove('hidden');
  }

  function bindEvents() {
    // File upload & drag/drop
    el.fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    let dragCounter = 0;
    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragCounter++;
      el.dropOverlay.classList.remove('hidden');
    });
    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) el.dropOverlay.classList.add('hidden');
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragCounter = 0;
      el.dropOverlay.classList.add('hidden');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        handleFiles(e.dataTransfer.files);
      }
    });

    // Playback
    el.btnPlayPause.addEventListener('click', () => rsvpLoop.toggle());
    el.btnPrevSentence.addEventListener('click', () => rsvpLoop.prevSentence());
    el.btnNextSentence.addEventListener('click', () => rsvpLoop.nextSentence());
    el.btnBookmark.addEventListener('click', addBookmarkAtCurrent);

    // Scrubber
    el.progressScrubber.addEventListener('input', (e) => {
      const idx = Number(e.target.value);
      rsvpLoop.seek(idx);
      renderContextWindow(idx, false);
    });

    // Click any word in context panel to jump
    el.contextReader.addEventListener('click', (e) => {
      const wordEl = e.target.closest('.ctx-word');
      if (!wordEl) return;
      const idx = Number(wordEl.dataset.tokenIndex);
      if (!Number.isNaN(idx)) {
        rsvpLoop.seek(idx);
        renderContextWindow(idx, false);
      }
    });

    // Speed
    el.wpmSlider.addEventListener('input', (e) => updateSpeed(Number(e.target.value)));
    el.btnWpmDown.addEventListener('click', () => updateSpeed(settings.wpm - 25));
    el.btnWpmUp.addEventListener('click', () => updateSpeed(settings.wpm + 25));
    document.querySelectorAll('.speed-presets .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => updateSpeed(Number(btn.dataset.wpm)));
    });

    // Engine toggles
    el.chkDynamicTiming.addEventListener('change', (e) => {
      settings.dynamicTiming = e.target.checked;
      rsvpLoop.setOptions({ dynamicTiming: settings.dynamicTiming });
      global.HizliOkuStorage.saveSettings(settings);
    });
    el.chkWarmup.addEventListener('change', (e) => {
      settings.warmup = e.target.checked;
      rsvpLoop.setOptions({ warmup: settings.warmup });
      global.HizliOkuStorage.saveSettings(settings);
    });
    el.chkSyllableSplit.addEventListener('change', (e) => {
      settings.syllableSplit = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      const currentIdx = rsvpLoop ? rsvpLoop.currentIndex : 0;
      loadDocumentModel(currentRawDoc, currentIdx, false);
    });
    el.chkAutoFollow.addEventListener('change', (e) => {
      settings.autoFollow = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
    });

    // Panels & Tabs
    el.btnToggleLocation.addEventListener('click', () => {
      el.locationPanel.classList.toggle('hidden');
      el.btnToggleLocation.classList.toggle('active', !el.locationPanel.classList.contains('hidden'));
      renderer.resize();
      renderer.render(renderer.lastWord, renderer.lastOrpIndex);
    });
    el.btnToggleStudio.addEventListener('click', () => {
      el.studioPanel.classList.toggle('hidden');
      el.btnToggleStudio.classList.toggle('active', !el.studioPanel.classList.contains('hidden'));
      renderer.resize();
      renderer.render(renderer.lastWord, renderer.lastOrpIndex);
    });

    document.querySelectorAll('[data-loc-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.dataset.locTab;
        document.querySelectorAll('[data-loc-tab]').forEach((b) => b.classList.toggle('active', b === tabBtn));
        document.getElementById('locTabContext').classList.toggle('active', target === 'context');
        document.getElementById('locTabToc').classList.toggle('active', target === 'toc');
        document.getElementById('locTabBookmarks').classList.toggle('active', target === 'bookmarks');
        if (target === 'toc' && rsvpLoop) renderToc(rsvpLoop.currentIndex);
      });
    });

    // Studio controls
    el.fontSizeSlider.addEventListener('input', (e) => {
      settings.fontSize = Number(e.target.value);
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
    });
    el.chkShowGuides.addEventListener('change', (e) => {
      settings.showGuides = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
    });
    el.chkSyncContextTheme.addEventListener('change', (e) => {
      settings.syncContextTheme = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
    });

    const bindColorInput = (inputEl, key) => {
      inputEl.addEventListener('input', (e) => {
        settings.themeId = 'custom';
        settings[key] = e.target.value;
        global.HizliOkuStorage.saveSettings(settings);
        applyAppearanceToUI();
      });
    };
    bindColorInput(el.colorStageBg, 'stageBg');
    bindColorInput(el.colorStageText, 'stageText');
    bindColorInput(el.colorOrpAccent, 'orpColor');
    bindColorInput(el.colorGuide, 'guideColor');

    el.btnResetAppearance.addEventListener('click', () => {
      settings.fontId = DEFAULT_SETTINGS.fontId;
      settings.fontSize = DEFAULT_SETTINGS.fontSize;
      settings.showGuides = DEFAULT_SETTINGS.showGuides;
      settings.themeId = DEFAULT_SETTINGS.themeId;
      settings.stageBg = DEFAULT_SETTINGS.stageBg;
      settings.stageText = DEFAULT_SETTINGS.stageText;
      settings.orpColor = DEFAULT_SETTINGS.orpColor;
      settings.guideColor = DEFAULT_SETTINGS.guideColor;
      settings.syncContextTheme = DEFAULT_SETTINGS.syncContextTheme;
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
      showToast('Görünüm ayarları varsayılana döndürüldü.');
    });

    // Modals
    el.btnPasteModal.addEventListener('click', () => el.pasteModal.classList.remove('hidden'));
    el.btnLibrary.addEventListener('click', openLibraryModal);
    el.btnShortcuts.addEventListener('click', () => el.shortcutsModal.classList.remove('hidden'));
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.add('hidden');
      });
    });

    el.btnConfirmPaste.addEventListener('click', () => {
      const text = el.pasteTextarea.value.trim();
      if (!text) {
        showToast('Lütfen önce metin yapıştırın.');
        return;
      }
      const parsed = global.HizliOkuParsers.parsePastedText(el.pasteTitleInput.value, text);
      const id = hashDocumentSignature(parsed.title, parsed.paragraphs);
      loadDocumentModel(
        {
          id,
          title: parsed.title,
          format: parsed.format,
          paragraphs: parsed.paragraphs,
          bookmarks: [],
          lastIndex: 0
        },
        0,
        true
      );
      el.pasteModal.classList.add('hidden');
      el.pasteTextarea.value = '';
      el.pasteTitleInput.value = '';
    });

    // Focus mode
    const toggleFocusMode = (forceState) => {
      const active =
        typeof forceState === 'boolean'
          ? forceState
          : !el.app.classList.contains('focus-mode');
      el.app.classList.toggle('focus-mode', active);
      el.focusExitHint.classList.toggle('hidden', !active);
      setTimeout(() => {
        renderer.resize();
        renderer.render(renderer.lastWord, renderer.lastOrpIndex);
      }, 40);
    };
    el.btnFocusMode.addEventListener('click', () => toggleFocusMode());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isInput && e.target.type !== 'range' && e.target.type !== 'checkbox') {
        if (e.key === 'Escape') {
          document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        rsvpLoop.toggle();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        rsvpLoop.prevSentence();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        rsvpLoop.nextSentence();
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        updateSpeed(settings.wpm + 25);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        updateSpeed(settings.wpm - 25);
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        addBookmarkAtCurrent();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFocusMode();
      } else if (e.key === '?') {
        el.shortcutsModal.classList.toggle('hidden');
      } else if (e.key === 'Escape') {
        if (el.app.classList.contains('focus-mode')) {
          toggleFocusMode(false);
        }
        document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
      }
    });
  }

  function init() {
    renderer = new global.HizliOkuCanvas.ORPCanvasRenderer(el.orpCanvas);

    rsvpLoop = new global.HizliOkuEngine.RSVPLoop({
      onRenderToken(token, index, effectiveWpm, isWarmingUp) {
        if (token) {
          renderer.render(token.text, token.orpIndex);
        }
        if (el.stageEmptyHint) {
          el.stageEmptyHint.classList.toggle('hidden', this.isPlaying || index > 0);
        }
        updateStatusReadouts(token, index, effectiveWpm, isWarmingUp);
        renderContextWindow(index, false);
        schedulePersistProgress();
      },
      onStateChange(playing) {
        el.btnPlayPause.textContent = playing ? '⏸ Duraklat' : '▶ Başlat';
        el.btnPlayPause.classList.toggle('playing', playing);
        if (el.stageEmptyHint && playing) {
          el.stageEmptyHint.classList.add('hidden');
        }
        if (!playing) persistCurrentDocProgress();
      },
      onFinish() {
        showToast('Belgenin sonuna ulaştınız!');
        persistCurrentDocProgress();
      }
    });

    el.chkDynamicTiming.checked = settings.dynamicTiming;
    el.chkWarmup.checked = settings.warmup;
    el.chkSyllableSplit.checked = settings.syllableSplit;
    el.chkAutoFollow.checked = settings.autoFollow;
    rsvpLoop.setOptions({
      dynamicTiming: settings.dynamicTiming,
      warmup: settings.warmup
    });

    renderFontCards();
    renderThemePresets();
    applyAppearanceToUI();
    updateSpeed(settings.wpm);
    bindEvents();
    refreshLibraryBadge();

    loadDocumentModel(currentRawDoc, 0, false);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        renderer.render(renderer.lastWord, renderer.lastOrpIndex);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
