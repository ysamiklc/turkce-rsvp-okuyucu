/**
 * Main Application Controller for HızlıOku v2
 * Hybrid Concept 1 (Clean Single-Row Topbar) + Concept 2 (62px Left Icon Rail + Smart Right Drawer)
 * Supports:
 * - TR / EN / Auto bilingual reading rules & UI indicators
 * - Parafoveal RSVP, Chunking (2-3), and Guided Pacer (with optional BeeLine gradient)
 * - Soft Crossfade (12ms) / Hard Cut + Micro-Breath ISI (10ms) + Calm Playback
 * - PPTX Slide Navigator + Speaker Notes toggle + Slide Media -> AI OCR
 * - In-App AI OCR Vision Agent (Tesseract tur+eng + Gemini/OpenAI/OpenRouter/Groq/Ollama)
 * - Post-Reading Recall Card + Font & Color Studio + IndexedDB Library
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
    language: 'auto',
    readingMode: 'rsvp',
    transitionMode: 'soft',
    microIsiMs: 10,
    showParafoveal: true,
    beelineGradient: true,
    calmPlayback: true,
    dynamicTiming: true,
    warmup: true,
    syllableSplit: true,
    autoFollow: true,
    includePptxNotes: true,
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
    { text: 'Türkçe Hızlı Okuma ve ORP Bilimi', isHeading: true, level: 1 },
    {
      text: 'Hızlı Seri Görsel Sunum (RSVP), gözlerin satır boyunca hareket etme zorunluluğunu ortadan kaldırarak kelimeleri tek bir odak noktasında art arda gösterir. Böylece klasik okuma süresinin büyük bölümünü tüketen göz sıçramaları (sakkad) en aza iner.',
      isHeading: false
    },
    { text: 'Optimal Tanıma Noktası (ORP) ve Parafoveal Önizleme', isHeading: true, level: 2 },
    {
      text: 'İnsan gözü bir kelimeyi okurken tam ortasına değil, hafifçe soluna odaklandığında kelimeyi en hızlı şekilde tanır. Çevresel (parafoveal) önizleme ve yumuşak 12 milisaniyelik geçişler ise 350 WPM üzerindeki hızlarda göz yorgunluğunu azaltıp anlamayı güçlendirir.',
      isHeading: false
    },
    { text: 'Çoklu Format, PPTX ve AI OCR Desteği', isHeading: true, level: 2 },
    {
      text: 'Üstteki "Dosya Yükle" düğmesini kullanabilir ya da PDF, DOCX, EPUB, PPTX, TXT, MD veya görsel dosyalarını sürükleyip bırakabilirsiniz. Soldaki dikey şeritten AI OCR Ajanı, PPTX Slaytları, Konum ve Yazı & Renk Stüdyosuna tek tıkla erişebilirsiniz.',
      isHeading: false
    }
  ];

  const ENGLISH_DEMO_PARAGRAPHS = [
    { text: 'The Science of Rapid Serial Visual Presentation', isHeading: true, level: 1 },
    {
      text: 'Traditional reading spends significant time on saccadic eye movements and regressions across lines. By centering each word on its Optimal Recognition Point (ORP) with soft 12ms transitions, readers maintain steady visual lock without strobe fatigue.',
      isHeading: false
    },
    { text: 'English Pacing, Chunking & Parafoveal Context', isHeading: true, level: 2 },
    {
      text: 'In English mode, high-frequency function words like "in the" or "of a" accelerate naturally or group into semantic chunks under 20 characters. Abbreviations such as Dr., Mr., and e.g. are protected from false sentence pauses so comprehension flows smoothly.',
      isHeading: false
    }
  ];

  const DRAWER_META = {
    location: { icon: '📍', titleTr: 'Konum & Metin', titleEn: 'Location & Text', panelId: 'drawerPanelLocation' },
    pptx: { icon: '📊', titleTr: 'PPTX Slaytlar', titleEn: 'PPTX Slides', panelId: 'drawerPanelPptx' },
    ocr: { icon: '🤖', titleTr: 'AI OCR Görsel Ajanı', titleEn: 'AI OCR Vision Agent', panelId: 'drawerPanelOcr' },
    library: { icon: '📚', titleTr: 'Kitaplık', titleEn: 'Library', panelId: 'drawerPanelLibrary' },
    settings: { icon: '🎨', titleTr: 'Ayarlar & Görünüm', titleEn: 'Settings & Studio', panelId: 'drawerPanelSettings' }
  };

  const I18N_MAP = {
    tr: {
      uploadBtn: 'Dosya Yükle',
      pasteBtn: 'Yapıştır',
      focusBtn: 'Odak (F)',
      railRead: 'Oku',
      railLocation: 'Konum',
      railPptx: 'Slaytlar',
      railOcr: 'AI OCR',
      railLibrary: 'Kitaplık',
      railSettings: 'Stüdyo',
      prevSentence: 'Önceki Cümle',
      nextSentence: 'Sonraki Cümle',
      bookmarkBtn: 'Yer İmi',
      recallBtn: 'Özet',
      speedLabel: 'Okuma Hızı:',
      optDynamic: 'Akıllı Duraklama',
      optWarmup: 'Isınma Rampası',
      optSyllable: 'Uzun Kelime Heceleme',
      optCalm: 'Sakin Oynatma'
    },
    en: {
      uploadBtn: 'Upload File',
      pasteBtn: 'Paste',
      focusBtn: 'Focus (F)',
      railRead: 'Read',
      railLocation: 'Context',
      railPptx: 'Slides',
      railOcr: 'AI OCR',
      railLibrary: 'Library',
      railSettings: 'Studio',
      prevSentence: 'Prev Sentence',
      nextSentence: 'Next Sentence',
      bookmarkBtn: 'Bookmark',
      recallBtn: 'Recall',
      speedLabel: 'Reading Speed:',
      optDynamic: 'Smart Pauses',
      optWarmup: 'Warmup Ramp',
      optSyllable: 'TR Syllable Split (Off in EN)',
      optCalm: 'Calm Playback'
    }
  };

  // State
  let settings = global.HizliOkuStorage.loadSettings(DEFAULT_SETTINGS);
  let currentRawDoc = {
    id: 'demo-doc',
    title: 'Örnek Metin: Türkçe Hızlı Okuma Bilimi',
    format: 'Demo',
    language: 'tr',
    paragraphs: DEMO_PARAGRAPHS,
    slides: [],
    slideImages: [],
    bookmarks: [],
    lastIndex: 0
  };
  let docModel = null;
  let lastUploadedFile = null;
  let activeDrawerTab = null;

  // Context & Guided Pacer render caches
  let renderedWindowRange = { startPara: -1, endPara: -1 };
  let lastHighlightedToken = -1;
  let guidedRenderedPara = -1;
  let guidedLastToken = -1;
  let saveProgressTimer = null;

  // OCR state
  let currentOcrEngine = 'tesseract';
  let currentOcrImage = null;
  let currentOcrImageName = '';
  let lastOcrSummaryBullets = [];

  // DOM References
  const el = {
    app: document.getElementById('app'),
    dropOverlay: document.getElementById('dropOverlay'),
    fileInput: document.getElementById('fileInput'),
    btnActiveDocBadge: document.getElementById('btnActiveDocBadge'),
    topDocName: document.getElementById('topDocName'),
    topDocFormatBadge: document.getElementById('topDocFormatBadge'),
    langToggleGroup: document.getElementById('langToggleGroup'),
    modeToggleGroup: document.getElementById('modeToggleGroup'),
    btnPasteModal: document.getElementById('btnPasteModal'),
    btnFocusMode: document.getElementById('btnFocusMode'),
    btnShortcuts: document.getElementById('btnShortcuts'),
    libraryCount: document.getElementById('libraryCount'),
    railPptxBadge: document.getElementById('railPptxBadge'),

    docTitle: document.getElementById('docTitle'),
    langRuleBadge: document.getElementById('langRuleBadge'),
    btnLoadSampleEn: document.getElementById('btnLoadSampleEn'),
    docChapter: document.getElementById('docChapter'),
    statPosition: document.getElementById('statPosition'),
    statPercent: document.getElementById('statPercent'),
    statEta: document.getElementById('statEta'),

    rsvpStage: document.getElementById('rsvpStage'),
    orpCanvas: document.getElementById('orpCanvas'),
    guidedStage: document.getElementById('guidedStage'),
    guidedParagraphContainer: document.getElementById('guidedParagraphContainer'),
    activeWpmBadge: document.getElementById('activeWpmBadge'),
    activeModeBadge: document.getElementById('activeModeBadge'),
    warmupBadge: document.getElementById('warmupBadge'),
    calmPlaybackBadge: document.getElementById('calmPlaybackBadge'),
    focusExitHint: document.getElementById('focusExitHint'),
    stageEmptyHint: document.getElementById('stageEmptyHint'),

    recallCard: document.getElementById('recallCard'),
    recallEyebrow: document.getElementById('recallEyebrow'),
    recallTitle: document.getElementById('recallTitle'),
    recallBody: document.getElementById('recallBody'),
    btnCloseRecall: document.getElementById('btnCloseRecall'),
    btnRecallRestart: document.getElementById('btnRecallRestart'),
    btnRecallAiEnhance: document.getElementById('btnRecallAiEnhance'),
    btnRecallContinue: document.getElementById('btnRecallContinue'),

    progressScrubber: document.getElementById('progressScrubber'),
    scrubberSentence: document.getElementById('scrubberSentence'),
    scrubberPreview: document.getElementById('scrubberPreview'),
    bookmarkMarkers: document.getElementById('bookmarkMarkers'),

    btnPrevSentence: document.getElementById('btnPrevSentence'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnNextSentence: document.getElementById('btnNextSentence'),
    btnBookmark: document.getElementById('btnBookmark'),
    btnShowRecall: document.getElementById('btnShowRecall'),

    wpmSlider: document.getElementById('wpmSlider'),
    wpmValue: document.getElementById('wpmValue'),
    wpmUnit: document.getElementById('wpmUnit'),
    btnWpmDown: document.getElementById('btnWpmDown'),
    btnWpmUp: document.getElementById('btnWpmUp'),
    chkDynamicTiming: document.getElementById('chkDynamicTiming'),
    chkWarmup: document.getElementById('chkWarmup'),
    chkSyllableSplit: document.getElementById('chkSyllableSplit'),
    lblSyllableSplit: document.getElementById('lblSyllableSplit'),
    chkCalmPlayback: document.getElementById('chkCalmPlayback'),

    // Right Drawer
    smartDrawer: document.getElementById('smartDrawer'),
    drawerIcon: document.getElementById('drawerIcon'),
    drawerTitle: document.getElementById('drawerTitle'),
    btnCloseDrawer: document.getElementById('btnCloseDrawer'),
    chkAutoFollow: document.getElementById('chkAutoFollow'),
    contextReader: document.getElementById('contextReader'),
    tocList: document.getElementById('tocList'),
    bookmarkList: document.getElementById('bookmarkList'),

    // PPTX Drawer
    chkIncludePptxNotes: document.getElementById('chkIncludePptxNotes'),
    pptxCountBadge: document.getElementById('pptxCountBadge'),
    pptxSlideList: document.getElementById('pptxSlideList'),
    pptxImagesSection: document.getElementById('pptxImagesSection'),
    pptxMediaList: document.getElementById('pptxMediaList'),

    // OCR Drawer
    ocrDropZone: document.getElementById('ocrDropZone'),
    ocrImageInput: document.getElementById('ocrImageInput'),
    ocrEmptyPrompt: document.getElementById('ocrEmptyPrompt'),
    ocrImagePreviewWrap: document.getElementById('ocrImagePreviewWrap'),
    ocrPreviewImg: document.getElementById('ocrPreviewImg'),
    ocrImageName: document.getElementById('ocrImageName'),
    btnSelectOcrImage: document.getElementById('btnSelectOcrImage'),
    btnClearOcrImage: document.getElementById('btnClearOcrImage'),
    aiVisionConfigBox: document.getElementById('aiVisionConfigBox'),
    aiProviderSelect: document.getElementById('aiProviderSelect'),
    aiBaseUrlRow: document.getElementById('aiBaseUrlRow'),
    aiBaseUrlInput: document.getElementById('aiBaseUrlInput'),
    aiModelInput: document.getElementById('aiModelInput'),
    aiApiKeyRow: document.getElementById('aiApiKeyRow'),
    aiApiKeyInput: document.getElementById('aiApiKeyInput'),
    btnRunOcr: document.getElementById('btnRunOcr'),
    ocrProgressWrap: document.getElementById('ocrProgressWrap'),
    ocrProgressFill: document.getElementById('ocrProgressFill'),
    ocrProgressLabel: document.getElementById('ocrProgressLabel'),
    ocrOutputCard: document.getElementById('ocrOutputCard'),
    ocrDetectedLangBadge: document.getElementById('ocrDetectedLangBadge'),
    ocrTextOutput: document.getElementById('ocrTextOutput'),
    ocrSummaryBullets: document.getElementById('ocrSummaryBullets'),
    btnLoadOcrToReader: document.getElementById('btnLoadOcrToReader'),

    // Library Drawer
    libraryList: document.getElementById('libraryList'),
    btnDrawerPaste: document.getElementById('btnDrawerPaste'),

    // Settings & Appearance Drawer
    transitionToggleGroup: document.getElementById('transitionToggleGroup'),
    chkMicroIsi: document.getElementById('chkMicroIsi'),
    chkParafoveal: document.getElementById('chkParafoveal'),
    chkBeeline: document.getElementById('chkBeeline'),
    chkCalmPlaybackDrawer: document.getElementById('chkCalmPlaybackDrawer'),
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

    // Modals & Toast
    pasteModal: document.getElementById('pasteModal'),
    pasteTitleInput: document.getElementById('pasteTitleInput'),
    pasteTextarea: document.getElementById('pasteTextarea'),
    btnConfirmPaste: document.getElementById('btnConfirmPaste'),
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
    toastTimeout = setTimeout(() => el.toast.classList.add('hidden'), 3200);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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
    const clean = (hex || '#0b0f17').replace('#', '');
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

  function getEffectiveLanguage() {
    if (settings.language === 'tr' || settings.language === 'en') {
      return settings.language;
    }
    if (docModel && docModel.language) return docModel.language;
    if (currentRawDoc && currentRawDoc.language) return currentRawDoc.language;
    return 'tr';
  }

  function isEnglishUIActive() {
    return settings.language === 'en' || (settings.language === 'auto' && getEffectiveLanguage() === 'en');
  }

  function applyLanguageUI() {
    const effLang = getEffectiveLanguage();
    const isEn = isEnglishUIActive();
    const dict = I18N_MAP[isEn ? 'en' : 'tr'];

    document.documentElement.lang = effLang;

    // Segmented language buttons
    el.langToggleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === settings.language);
    });

    // Dedicated language rule sub-indicator
    if (effLang === 'en') {
      el.langRuleBadge.textContent = 'EN · Stopword 0.78× · Abbrev Guard · No TR Split';
      el.langRuleBadge.classList.add('en-active');
    } else {
      el.langRuleBadge.textContent = 'TR · Ek-duyarlı + >13 Harf Heceleme';
      el.langRuleBadge.classList.remove('en-active');
    }

    // Show quick EN sample button if user chose EN while on Turkish demo
    const showEnSampleBtn = settings.language === 'en' && currentRawDoc.id === 'demo-doc';
    el.btnLoadSampleEn.classList.toggle('hidden', !showEnSampleBtn);

    // Disable TR syllable split checkbox visually in EN mode
    el.lblSyllableSplit.classList.toggle('disabled-opt', effLang === 'en');
    el.chkSyllableSplit.disabled = effLang === 'en';

    // Update i18n UI labels
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.dataset.i18n;
      if (dict[key]) node.textContent = dict[key];
    });

    el.wpmUnit.textContent = isEn ? 'words/min (WPM)' : 'kelime/dk (WPM)';
    updatePlayButtonState(rsvpLoop ? rsvpLoop.isPlaying : false);

    if (activeDrawerTab && DRAWER_META[activeDrawerTab]) {
      const meta = DRAWER_META[activeDrawerTab];
      el.drawerTitle.textContent = isEn ? meta.titleEn : meta.titleTr;
    }

    updateStageModeBadge();
  }

  function updateStageModeBadge() {
    const mode = settings.readingMode;
    const isEn = isEnglishUIActive();
    const transLabel = settings.transitionMode === 'soft' ? 'Soft Crossfade' : 'Hard Cut';

    if (mode === 'guided') {
      el.activeModeBadge.textContent = `Guided Pacer${settings.beelineGradient ? ' · BeeLine' : ''}`;
    } else if (mode === 'chunk') {
      el.activeModeBadge.textContent = `Chunking 2-3 · ${transLabel}`;
    } else {
      const base = settings.showParafoveal
        ? 'Parafoveal RSVP'
        : isEn
          ? 'Single Word ORP'
          : 'Tek Kelime ORP';
      el.activeModeBadge.textContent = `${base} · ${transLabel}`;
    }
  }

  function applyAppearanceToUI() {
    const fontObj = getSelectedFontObj();
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--stage-bg', settings.stageBg);
    rootStyle.setProperty('--stage-text', settings.stageText);
    rootStyle.setProperty('--orp-color', settings.orpColor);
    rootStyle.setProperty('--guide-color', settings.guideColor);
    rootStyle.setProperty('--stage-font', fontObj.family);

    const bgRgb = hexToRgb(settings.stageBg);
    const bgLuma = (0.299 * bgRgb.r + 0.587 * bgRgb.g + 0.114 * bgRgb.b) / 255;
    if (bgLuma > 0.55) {
      rootStyle.setProperty('--beeline-1', '#1d4ed8');
      rootStyle.setProperty('--beeline-2', '#b45309');
      rootStyle.setProperty('--beeline-3', '#047857');
    } else {
      rootStyle.setProperty('--beeline-1', '#60a5fa');
      rootStyle.setProperty('--beeline-2', '#f59e0b');
      rootStyle.setProperty('--beeline-3', '#34d399');
    }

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

    el.fontSizeSlider.value = settings.fontSize;
    el.fontSizeValue.textContent = `${settings.fontSize} px`;
    el.chkShowGuides.checked = settings.showGuides;
    el.chkSyncContextTheme.checked = settings.syncContextTheme;
    el.chkParafoveal.checked = settings.showParafoveal;
    el.chkMicroIsi.checked = settings.microIsiMs > 0;
    el.chkBeeline.checked = settings.beelineGradient;
    el.chkCalmPlayback.checked = settings.calmPlayback;
    el.chkCalmPlaybackDrawer.checked = settings.calmPlayback;

    el.transitionToggleGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.transition === settings.transitionMode);
    });

    el.colorStageBg.value = settings.stageBg;
    el.colorStageText.value = settings.stageText;
    el.colorOrpAccent.value = settings.orpColor;
    el.colorGuide.value = settings.guideColor;

    el.hexStageBg.textContent = settings.stageBg.toUpperCase();
    el.hexStageText.textContent = settings.stageText.toUpperCase();
    el.hexOrpAccent.textContent = settings.orpColor.toUpperCase();
    el.hexGuide.textContent = settings.guideColor.toUpperCase();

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
        showGuides: settings.showGuides,
        showParafoveal: settings.showParafoveal
      });
    }

    // Re-apply BeeLine class in Guided Pacer
    el.guidedParagraphContainer.classList.toggle('beeline-on', settings.beelineGradient);
    updateStageModeBadge();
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

  /* =========================================================
     RIGHT DRAWER & LEFT ICON RAIL MANAGEMENT
     ========================================================= */
  function openDrawer(tabId) {
    if (!tabId || tabId === 'read') {
      closeDrawer();
      return;
    }

    activeDrawerTab = tabId;
    const meta = DRAWER_META[tabId] || DRAWER_META.location;
    const isEn = isEnglishUIActive();

    el.smartDrawer.classList.remove('hidden');
    el.drawerIcon.textContent = meta.icon;
    el.drawerTitle.textContent = isEn ? meta.titleEn : meta.titleTr;

    document.querySelectorAll('.icon-rail .rail-btn[data-rail]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rail === tabId);
    });
    document.querySelectorAll('.dstrip-btn[data-drawer-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.drawerTab === tabId);
    });
    document.querySelectorAll('.drawer-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === meta.panelId);
    });

    if (tabId === 'library') {
      renderLibraryList();
    } else if (tabId === 'location' && rsvpLoop) {
      renderContextWindow(rsvpLoop.currentIndex, false);
      renderToc(rsvpLoop.currentIndex);
    } else if (tabId === 'pptx' && rsvpLoop) {
      renderPptxPanel(rsvpLoop.currentIndex);
    }

    setTimeout(() => {
      if (renderer && settings.readingMode !== 'guided') {
        renderer.resize();
        redrawCurrentCanvas();
      }
    }, 30);
  }

  function closeDrawer() {
    activeDrawerTab = null;
    el.smartDrawer.classList.add('hidden');
    document.querySelectorAll('.icon-rail .rail-btn[data-rail]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.rail === 'read');
    });
    setTimeout(() => {
      if (renderer && settings.readingMode !== 'guided') {
        renderer.resize();
        redrawCurrentCanvas();
      }
    }, 30);
  }

  function toggleDrawerTab(tabId) {
    if (tabId === 'read') {
      closeDrawer();
      return;
    }
    if (activeDrawerTab === tabId) {
      closeDrawer();
    } else {
      openDrawer(tabId);
    }
  }

  /* =========================================================
     GUIDED PACER STAGE (Centered Paragraph + BeeLine Gradient)
     ========================================================= */
  function assignBeelineClasses() {
    const spans = el.guidedParagraphContainer.querySelectorAll('.guided-word');
    if (!spans.length) return;
    let lineIdx = 0;
    let lastTop = spans[0].offsetTop;
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      if (Math.abs(span.offsetTop - lastTop) > 8) {
        lineIdx++;
        lastTop = span.offsetTop;
      }
      span.classList.remove('beeline-0', 'beeline-1', 'beeline-2', 'beeline-3');
      span.classList.add(`beeline-${lineIdx % 4}`);
    }
  }

  function renderGuidedStage(tokenIndex, forceRebuild = false) {
    if (!docModel || !docModel.tokens.length) return;
    const tok = docModel.tokens[tokenIndex] || docModel.tokens[0];
    const activeParaIdx = tok.paragraphIndex;
    const para = docModel.paragraphs[activeParaIdx];
    if (!para) return;

    if (forceRebuild || activeParaIdx !== guidedRenderedPara) {
      guidedRenderedPara = activeParaIdx;
      guidedLastToken = -1;

      const box = el.guidedParagraphContainer;
      box.innerHTML = '';
      box.classList.toggle('beeline-on', settings.beelineGradient);

      if (para.isHeading) {
        box.classList.add('guided-para-heading');
      } else {
        box.classList.remove('guided-para-heading');
      }

      const frag = document.createDocumentFragment();
      for (let tIdx = para.startToken; tIdx <= para.endToken; tIdx++) {
        const t = docModel.tokens[tIdx];
        const span = document.createElement('span');
        span.className = 'guided-word';
        span.dataset.tokenIndex = String(tIdx);
        span.textContent = t.text;
        frag.appendChild(span);
        if (tIdx < para.endToken) {
          frag.appendChild(document.createTextNode(' '));
        }
      }
      box.appendChild(frag);
      assignBeelineClasses();
    }

    if (guidedLastToken !== tokenIndex || forceRebuild) {
      guidedLastToken = tokenIndex;
      const spans = el.guidedParagraphContainer.querySelectorAll('.guided-word');
      let activeNode = null;
      spans.forEach((span) => {
        const idx = Number(span.dataset.tokenIndex);
        span.classList.toggle('guided-active', idx === tokenIndex);
        span.classList.toggle('guided-past', idx < tokenIndex);
        if (idx === tokenIndex) activeNode = span;
      });
      if (activeNode) {
        const stage = el.guidedStage;
        const top = activeNode.offsetTop;
        const h = stage.clientHeight;
        if (top < stage.scrollTop + 44 || top > stage.scrollTop + h - 64) {
          stage.scrollTo({ top: Math.max(0, top - h * 0.4), behavior: 'smooth' });
        }
      }
    }
  }

  function applyReadingModeVisibility() {
    const isGuided = settings.readingMode === 'guided';
    el.orpCanvas.classList.toggle('hidden', isGuided);
    el.guidedStage.classList.toggle('hidden', !isGuided);

    el.modeToggleGroup.querySelectorAll('.seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === settings.readingMode);
    });

    updateStageModeBadge();

    if (isGuided && rsvpLoop) {
      renderGuidedStage(rsvpLoop.currentIndex, true);
    } else if (!isGuided && renderer) {
      setTimeout(() => {
        renderer.resize();
        redrawCurrentCanvas();
      }, 10);
    }
  }

  function redrawCurrentCanvas() {
    if (!renderer || !rsvpLoop || !docModel || !docModel.tokens.length) return;
    if (settings.readingMode === 'guided') return;
    rsvpLoop.emitCurrent(1.0, false, false);
  }

  /* =========================================================
     CHAPTERS, CONTEXT READER, PPTX SLIDES & BOOKMARKS
     ========================================================= */
  function getCurrentChapterTitle(tokenIndex) {
    if (!docModel || !docModel.toc.length) return docModel ? docModel.format : '';
    let active = docModel.toc[0];
    for (const item of docModel.toc) {
      if (item.tokenIndex <= tokenIndex) active = item;
      else break;
    }
    return active ? active.title : docModel.format;
  }

  function getCurrentSlideSummary(tokenIndex) {
    if (!currentRawDoc || !currentRawDoc.slides || !currentRawDoc.slides.length || !docModel) return null;
    const tok = docModel.tokens[tokenIndex];
    if (!tok) return currentRawDoc.slides[0];
    const para = docModel.paragraphs[tok.paragraphIndex];
    const slideNum = para && para.slideNumber ? para.slideNumber : 1;
    return currentRawDoc.slides.find((s) => s.slideNumber === slideNum) || currentRawDoc.slides[0];
  }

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
    }

    const prevWords = el.contextReader.querySelectorAll('.ctx-word.in-sentence, .ctx-word.active-word');
    prevWords.forEach((node) => node.classList.remove('in-sentence', 'active-word'));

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
        if (nodeTop < scrollTop + 55 || nodeTop > scrollTop + containerHeight - 75) {
          container.scrollTo({
            top: Math.max(0, nodeTop - containerHeight * 0.38),
            behavior: rsvpLoop && rsvpLoop.isPlaying ? 'auto' : 'smooth'
          });
        }
      }
    }

    lastHighlightedToken = activeTokenIndex;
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
        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(entry.title)}</span>
        <span class="list-item-sub">%${pct}</span>
      `;
      btn.addEventListener('click', () => {
        rsvpLoop.seek(entry.tokenIndex);
        renderContextWindow(entry.tokenIndex, true);
      });
      el.tocList.appendChild(btn);
    });
  }

  function renderPptxPanel(activeTokenIndex) {
    const slides = currentRawDoc.slides || [];
    const slideImages = currentRawDoc.slideImages || [];
    el.pptxCountBadge.textContent = String(slides.length);
    el.railPptxBadge.classList.toggle('hidden', slides.length === 0);

    if (!slides.length) {
      el.pptxSlideList.innerHTML =
        '<div class="list-item-sub" style="padding:8px 2px;">Henüz bir .pptx sunumu yüklenmedi. Üstteki "Dosya Yükle" ile .pptx dosyası seçebilir veya sürükleyip bırakabilirsiniz.</div>';
      el.pptxImagesSection.classList.add('hidden');
      return;
    }

    const activeSlide = getCurrentSlideSummary(activeTokenIndex);
    const activeSlideNum = activeSlide ? activeSlide.slideNumber : 1;

    el.pptxSlideList.innerHTML = '';
    slides.forEach((slide) => {
      // Find first paragraph matching slideNumber
      const para = docModel
        ? docModel.paragraphs.find((p) => p.slideNumber === slide.slideNumber)
        : null;
      const targetToken = para ? para.startToken : 0;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-item' + (slide.slideNumber === activeSlideNum ? ' current' : '');
      btn.innerHTML = `
        <div style="min-width:0; flex:1;">
          <div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-weight:600;">
            Slayt ${slide.slideNumber}: ${escapeHtml(slide.title)}
          </div>
          <div class="list-item-sub">
            ${slide.bodyCount} blok${slide.hasNotes ? ` • ${slide.noteCount} konuşmacı notu` : ''}
          </div>
        </div>
        <span class="list-item-sub">${slide.slideNumber === activeSlideNum ? 'Aktif' : 'Git'}</span>
      `;
      btn.addEventListener('click', () => {
        rsvpLoop.seek(targetToken);
        renderContextWindow(targetToken, true);
        renderPptxPanel(targetToken);
      });
      el.pptxSlideList.appendChild(btn);
    });

    if (slideImages.length) {
      el.pptxImagesSection.classList.remove('hidden');
      el.pptxMediaList.innerHTML = '';
      slideImages.forEach((img) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'media-thumb-btn';
        btn.title = `Slayt ${img.slideNumber}: AI OCR Ajanına Gönder`;
        btn.innerHTML = `
          <img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" />
          <span>Slayt ${img.slideNumber}</span>
        `;
        btn.addEventListener('click', () => {
          setOcrImage(img.dataUrl, `slayt-${img.slideNumber}-${img.name}`);
          openDrawer('ocr');
          showToast(`Slayt ${img.slideNumber} görseli AI OCR Ajanına aktarıldı.`);
        });
        el.pptxMediaList.appendChild(btn);
      });
    } else {
      el.pptxImagesSection.classList.add('hidden');
    }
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
            <div style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">🔖 ${escapeHtml(bm.snippet)}</div>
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

  /* =========================================================
     STATUS READOUTS & CALM PLAYBACK
     ========================================================= */
  function updateTopFormatBadge(tokenIndex) {
    el.topDocName.textContent = currentRawDoc.title || 'Belge';
    if (currentRawDoc.format === 'PPTX' && currentRawDoc.slides && currentRawDoc.slides.length) {
      const slide = getCurrentSlideSummary(tokenIndex);
      const slideNum = slide ? slide.slideNumber : 1;
      el.topDocFormatBadge.textContent = `PPTX · ${slideNum}/${currentRawDoc.slides.length}`;
    } else {
      el.topDocFormatBadge.textContent = currentRawDoc.format || 'Metin';
    }
  }

  function updateStatusReadouts(tokenIndex, effectiveWpm, isWarmingUp) {
    const total = docModel ? docModel.tokens.length : 0;
    const clampedIdx = total ? Math.max(0, Math.min(tokenIndex, total - 1)) : 0;
    const token = docModel && docModel.tokens[clampedIdx] ? docModel.tokens[clampedIdx] : null;
    const pct = total > 1 ? (clampedIdx / (total - 1)) * 100 : total === 1 ? 100 : 0;
    const isEn = isEnglishUIActive();

    el.statPosition.textContent = `${total ? clampedIdx + 1 : 0} / ${total}`;
    el.statPercent.textContent = `%${pct.toFixed(1)}`;
    el.statEta.textContent = `⏱ ${formatEta(Math.max(0, total - clampedIdx - 1), settings.wpm)}`;
    el.docChapter.textContent = getCurrentChapterTitle(clampedIdx);
    updateTopFormatBadge(clampedIdx);

    el.activeWpmBadge.textContent = `${effectiveWpm} ${isEn ? 'WPM' : 'K/dk'}`;
    el.warmupBadge.classList.toggle('hidden', !isWarmingUp);

    el.progressScrubber.max = Math.max(0, total - 1);
    el.progressScrubber.value = clampedIdx;

    const isCalmActive = settings.calmPlayback && rsvpLoop && rsvpLoop.isPlaying;
    el.calmPlaybackBadge.classList.toggle('hidden', !isCalmActive);
    el.contextReader.classList.toggle('calm-muted', isCalmActive);
    el.scrubberPreview.classList.toggle('calm-paused', isCalmActive);

    if (token && docModel) {
      el.scrubberSentence.textContent = isEn
        ? `Sentence ${token.sentenceIndex + 1} / ${docModel.sentences.length}`
        : `Cümle ${token.sentenceIndex + 1} / ${docModel.sentences.length}`;

      if (isCalmActive) {
        el.scrubberPreview.textContent = isEn
          ? 'Calm Playback active — side preview paused'
          : 'Sakin oynatma aktif — yan önizleme duraklatıldı';
      } else {
        const snippetEnd = Math.min(total, clampedIdx + 6);
        const previewWords = docModel.tokens.slice(clampedIdx, snippetEnd).map((t) => t.text).join(' ');
        el.scrubberPreview.textContent = previewWords;
      }
    }
  }

  function updatePlayButtonState(playing) {
    const isEn = isEnglishUIActive();
    el.btnPlayPause.textContent = playing
      ? isEn
        ? '⏸ Pause'
        : '⏸ Duraklat'
      : isEn
        ? '▶ Start'
        : '▶ Başlat';
    el.btnPlayPause.classList.toggle('playing', playing);
  }

  /* =========================================================
     RECALL CARD (Offline Extract + Optional AI Enhancement)
     ========================================================= */
  async function showRecallCard(useAiIfConfigured = true) {
    if (!docModel || !docModel.tokens.length) return;
    const isEn = isEnglishUIActive();

    el.recallEyebrow.textContent = isEn
      ? 'PASSAGE COMPLETE · COMPREHENSION RECALL'
      : 'BÖLÜM / BELGE SONU · ANLAMA VE HATIRLAMA KARTI';
    el.recallTitle.textContent = currentRawDoc.title || (isEn ? 'Key Takeaways' : 'Anahtar Kavramlar');
    el.recallBody.innerHTML = `<p class="section-desc">${isEn ? 'Extracting recall summary...' : 'Hatırlama özeti hazırlanıyor...'}</p>`;
    el.recallCard.classList.remove('hidden');

    const aiCfg = global.HizliOkuOCR ? global.HizliOkuOCR.loadAISettings() : {};
    const hasAi = global.HizliOkuOCR && global.HizliOkuOCR.hasConfiguredAI(aiCfg);

    let summary;
    if (global.HizliOkuOCR && global.HizliOkuOCR.generateRecallSummary) {
      summary = await global.HizliOkuOCR.generateRecallSummary(
        docModel.tokens,
        useAiIfConfigured ? { ...aiCfg, language: getEffectiveLanguage() } : { language: getEffectiveLanguage() }
      );
    } else {
      summary = {
        source: 'local',
        language: getEffectiveLanguage(),
        summaryBullets: docModel.paragraphs.slice(0, 3).map((p) => p.text),
        recallQuestions: [],
        keyTerms: [],
        numbers: []
      };
    }

    el.btnRecallAiEnhance.classList.toggle('hidden', !hasAi || summary.source === 'ai');

    const parts = [];

    if (summary.summaryBullets && summary.summaryBullets.length) {
      const bulletsHtml = summary.summaryBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('');
      parts.push(`
        <div>
          <div class="recall-section-title">${
            summary.source === 'ai'
              ? isEn
                ? '✨ AI 3-Bullet Summary'
                : '✨ AI 3 Maddelik Özet'
              : isEn
                ? '📝 Key Summary Points'
                : '📝 Öne Çıkan Cümleler'
          }</div>
          <ul class="recall-bullets">${bulletsHtml}</ul>
        </div>
      `);
    }

    if ((summary.keyTerms && summary.keyTerms.length) || (summary.numbers && summary.numbers.length)) {
      const termChips = (summary.keyTerms || [])
        .slice(0, 8)
        .map((t) => `<span class="recall-chip">${escapeHtml(t)}</span>`)
        .join('');
      const numChips = (summary.numbers || [])
        .slice(0, 6)
        .map((n) => `<span class="recall-chip">${escapeHtml(n)}</span>`)
        .join('');
      parts.push(`
        <div>
          <div class="recall-section-title">${isEn ? '🔑 Key Terms & Numbers' : '🔑 Anahtar Kavramlar & Sayılar'}</div>
          <div class="recall-chip-row">${termChips}${numChips}</div>
        </div>
      `);
    }

    if (summary.recallQuestions && summary.recallQuestions.length) {
      const qHtml = summary.recallQuestions
        .map(
          (item, i) => `
          <div style="margin-bottom:6px;">
            <strong>${i + 1}. ${escapeHtml(item.q)}</strong>
            ${
              item.a
                ? `<details style="margin-top:3px; color:#94a3b8; font-size:12px;">
                    <summary style="cursor:pointer; color:#93c5fd;">${isEn ? 'Show answer' : 'Cevabı Göster'}</summary>
                    <div style="margin-top:4px;">${escapeHtml(item.a)}</div>
                  </details>`
                : ''
            }
          </div>
        `
        )
        .join('');
      parts.push(`
        <div>
          <div class="recall-section-title">${isEn ? '🧠 Self-Recall Check' : '🧠 Kendini Test Et'}</div>
          ${qHtml}
        </div>
      `);
    }

    if (summary.error) {
      parts.push(`<div class="section-desc" style="color:#fbbf24;">⚠ ${escapeHtml(summary.error)}</div>`);
    }

    el.recallBody.innerHTML = parts.join('') || `<p class="section-desc">${isEn ? 'Summary unavailable.' : 'Özet çıkarılamadı.'}</p>`;
  }

  /* =========================================================
     DOCUMENT LOADING & PERSISTENCE
     ========================================================= */
  function schedulePersistProgress() {
    clearTimeout(saveProgressTimer);
    saveProgressTimer = setTimeout(persistCurrentDocProgress, 700);
  }

  async function persistCurrentDocProgress() {
    if (!currentRawDoc || currentRawDoc.id === 'demo-doc' || currentRawDoc.id === 'demo-doc-en') return;
    currentRawDoc.lastIndex = rsvpLoop ? rsvpLoop.currentIndex : 0;
    currentRawDoc.updatedAt = Date.now();
    currentRawDoc.totalWords = docModel ? docModel.tokens.length : 0;
    // Strip heavy base64 slideImages before saving to IndexedDB to keep storage light
    const recordToSave = { ...currentRawDoc };
    if (recordToSave.slideImages && recordToSave.slideImages.length) {
      recordToSave.slideImages = [];
    }
    await global.HizliOkuStorage.saveDocumentRecord(recordToSave);
    refreshLibraryBadge();
  }

  async function refreshLibraryBadge() {
    const list = await global.HizliOkuStorage.listDocumentRecords();
    el.libraryCount.textContent = String(list.length);
  }

  function loadDocumentModel(rawDoc, startIndex = 0, saveToLibrary = false) {
    currentRawDoc = rawDoc;
    el.recallCard.classList.add('hidden');
    guidedRenderedPara = -1;
    renderedWindowRange = { startPara: -1, endPara: -1 };

    docModel = global.HizliOkuEngine.buildDocumentTokens(rawDoc, {
      lang: settings.language,
      syllableSplit: settings.syllableSplit
    });

    if (!docModel.tokens.length) {
      showToast('Dosyadan okunabilir metin çıkarılamadı.');
      return;
    }

    el.docTitle.textContent = `${docModel.title} (${docModel.format})`;

    const clampedIndex = Math.max(0, Math.min(startIndex, docModel.tokens.length - 1));
    rsvpLoop.setDocument(docModel, clampedIndex);
    el.stageEmptyHint.classList.toggle('hidden', clampedIndex > 0);

    applyLanguageUI();
    applyReadingModeVisibility();
    renderContextWindow(clampedIndex, true);
    renderToc(clampedIndex);
    renderBookmarks();
    renderPptxPanel(clampedIndex);

    if (saveToLibrary) {
      currentRawDoc.totalWords = docModel.tokens.length;
      currentRawDoc.lastIndex = clampedIndex;
      currentRawDoc.updatedAt = Date.now();
      persistCurrentDocProgress();
    }
  }

  function isImageFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith('image/')) return true;
    return /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name || '');
  }

  async function handleFiles(fileList) {
    const file = fileList && fileList[0];
    if (!file) return;

    // Route image files straight into AI OCR Vision Agent
    if (isImageFile(file)) {
      const reader = new FileReader();
      reader.onload = () => {
        setOcrImage(reader.result, file.name);
        openDrawer('ocr');
        showToast(`"${file.name}" AI OCR Ajanına yüklendi. "Görseli Metne Dönüştür" düğmesine basın.`);
      };
      reader.readAsDataURL(file);
      el.fileInput.value = '';
      return;
    }

    showToast(`"${file.name}" hazırlanıyor...`);
    lastUploadedFile = file;
    try {
      const parsed = await global.HizliOkuParsers.parseFile(
        file,
        (msg) => {
          el.docChapter.textContent = msg;
        },
        { includePptxNotes: settings.includePptxNotes }
      );

      const id = hashDocumentSignature(parsed.title, parsed.paragraphs);
      const existing = await global.HizliOkuStorage.getDocumentRecord(id);

      const rawDoc = {
        id,
        title: parsed.title,
        format: parsed.format,
        language: parsed.language || parsed.languageHint || 'tr',
        paragraphs: parsed.paragraphs,
        slides: parsed.slides || [],
        slideImages: parsed.slideImages || [],
        bookmarks: existing ? existing.bookmarks || [] : [],
        lastIndex: existing ? existing.lastIndex || 0 : 0,
        updatedAt: Date.now()
      };

      loadDocumentModel(rawDoc, rawDoc.lastIndex, true);

      if (parsed.format === 'PPTX' && parsed.slides && parsed.slides.length) {
        openDrawer('pptx');
      }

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

  async function renderLibraryList() {
    const records = await global.HizliOkuStorage.listDocumentRecords();
    el.libraryList.innerHTML = '';
    el.libraryCount.textContent = String(records.length);

    if (!records.length) {
      el.libraryList.innerHTML =
        '<p class="section-desc">Henüz kaydedilmiş belge yok. PDF, DOCX, EPUB, PPTX, TXT veya MD yüklediğinizde otomatik olarak burada listelenir.</p>';
      return;
    }

    records.forEach((rec) => {
      const pct = rec.totalWords
        ? (((rec.lastIndex || 0) / Math.max(1, rec.totalWords - 1)) * 100).toFixed(1)
        : '0.0';
      const card = document.createElement('div');
      card.className = 'library-card';
      card.innerHTML = `
        <div class="library-card-info">
          <div class="library-card-title">${escapeHtml(rec.title)} (${escapeHtml(rec.format)})</div>
          <div class="library-card-meta">Konum: ${(rec.lastIndex || 0) + 1} / ${rec.totalWords || '?'} kelime (%${pct})</div>
        </div>
        <div class="library-card-actions">
          <button class="btn btn-primary" type="button" data-open-id="${rec.id}" style="padding:5px 10px;">Aç</button>
          <button class="btn btn-ghost" type="button" data-del-id="${rec.id}" style="padding:5px 9px;">Sil</button>
        </div>
      `;
      card.querySelector('[data-open-id]').addEventListener('click', () => {
        loadDocumentModel(rec, rec.lastIndex || 0, false);
        showToast(`"${rec.title}" açıldı.`);
      });
      card.querySelector('[data-del-id]').addEventListener('click', async () => {
        await global.HizliOkuStorage.deleteDocumentRecord(rec.id);
        refreshLibraryBadge();
        renderLibraryList();
      });
      el.libraryList.appendChild(card);
    });
  }

  /* =========================================================
     AI OCR VISION AGENT LOGIC
     ========================================================= */
  function setOcrImage(dataUrl, name = 'gorsel.png') {
    currentOcrImage = dataUrl;
    currentOcrImageName = name;
    el.ocrPreviewImg.src = dataUrl;
    el.ocrImageName.textContent = name;
    el.ocrEmptyPrompt.classList.add('hidden');
    el.ocrImagePreviewWrap.classList.remove('hidden');
    el.ocrOutputCard.classList.add('hidden');
  }

  function clearOcrImage() {
    currentOcrImage = null;
    currentOcrImageName = '';
    el.ocrPreviewImg.src = '';
    el.ocrEmptyPrompt.classList.remove('hidden');
    el.ocrImagePreviewWrap.classList.add('hidden');
  }

  function syncAIConfigToUI() {
    if (!global.HizliOkuOCR) return;
    const cfg = global.HizliOkuOCR.loadAISettings();
    el.aiProviderSelect.value = cfg.provider || 'gemini';
    el.aiBaseUrlInput.value = cfg.baseUrl || '';
    el.aiModelInput.value = cfg.model || '';
    el.aiApiKeyInput.value = cfg.apiKey || '';

    const isGemini = cfg.provider === 'gemini';
    const isOllama = cfg.provider === 'ollama';
    el.aiBaseUrlRow.classList.toggle('hidden', isGemini);
    el.aiApiKeyRow.classList.toggle('hidden', isOllama);
  }

  function persistAIConfigFromUI() {
    if (!global.HizliOkuOCR) return null;
    return global.HizliOkuOCR.saveAISettings({
      provider: el.aiProviderSelect.value,
      baseUrl: el.aiBaseUrlInput.value.trim(),
      model: el.aiModelInput.value.trim(),
      apiKey: el.aiApiKeyInput.value.trim()
    });
  }

  async function runOcrExtraction() {
    if (!currentOcrImage) {
      showToast('Lütfen önce bir görsel seçin, sürükleyin veya Ctrl+V ile yapıştırın.');
      return;
    }
    if (!global.HizliOkuOCR) {
      showToast('OCR modülü yüklenemedi.');
      return;
    }

    el.btnRunOcr.disabled = true;
    el.ocrProgressWrap.classList.remove('hidden');
    el.ocrProgressFill.style.width = '10%';
    el.ocrProgressLabel.textContent =
      currentOcrEngine === 'tesseract'
        ? 'Tesseract.js (tur+eng) hazırlanıyor...'
        : 'AI Vision analiz ediyor...';

    try {
      let cleanText = '';
      let detectedLang = 'tr';
      let summaryBullets = [];

      if (currentOcrEngine === 'tesseract') {
        const res = await global.HizliOkuOCR.extractWithTesseract(
          currentOcrImage,
          'tur+eng',
          (prog) => {
            const pct = Math.max(5, Math.min(100, prog.percent || Math.round((prog.progress || 0) * 100)));
            el.ocrProgressFill.style.width = `${pct}%`;
            el.ocrProgressLabel.textContent = prog.message || `${prog.status || 'Taranıyor'} (${pct}%)`;
          }
        );
        cleanText = (res.text || '').trim();
        detectedLang = res.language || 'tr';
        const hints = global.HizliOkuOCR.extractLocalRecallHints(cleanText, detectedLang);
        summaryBullets = (hints.summarySentences || []).slice(0, 3);
      } else {
        const aiCfg = persistAIConfigFromUI();
        el.ocrProgressFill.style.width = '45%';
        const res = await global.HizliOkuOCR.extractWithAIVision(currentOcrImage, aiCfg);
        el.ocrProgressFill.style.width = '100%';
        cleanText = (res.cleanText || res.text || '').trim();
        detectedLang = res.language || 'tr';
        summaryBullets = (res.summaryBullets || []).slice(0, 3);
      }

      if (!cleanText) {
        showToast('Görselden metin çıkarılamadı.');
        return;
      }

      lastOcrSummaryBullets = summaryBullets;
      el.ocrTextOutput.value = cleanText;
      el.ocrDetectedLangBadge.textContent = detectedLang.toUpperCase();

      if (summaryBullets.length) {
        el.ocrSummaryBullets.innerHTML = summaryBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('');
      } else {
        el.ocrSummaryBullets.innerHTML = '<li>Özet için yeterli cümle bulunamadı; metni doğrudan okuyucuya yükleyebilirsiniz.</li>';
      }

      el.ocrOutputCard.classList.remove('hidden');
      showToast('Görsel metne dönüştürüldü!');
    } catch (err) {
      console.error(err);
      showToast(`OCR Hatası: ${err.message || 'İşlem başarısız.'}`);
    } finally {
      el.btnRunOcr.disabled = false;
      setTimeout(() => el.ocrProgressWrap.classList.add('hidden'), 600);
    }
  }

  /* =========================================================
     SPEED & BOOKMARK HELPERS
     ========================================================= */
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
      updateStatusReadouts(rsvpLoop.currentIndex, rsvpLoop.getEffectiveWPM(), false);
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

  /* =========================================================
     EVENT BINDINGS
     ========================================================= */
  function bindEvents() {
    // File upload & global drag/drop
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

    // Global Ctrl+V image paste -> AI OCR Agent
    window.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            const reader = new FileReader();
            reader.onload = () => {
              setOcrImage(reader.result, `pano-${Date.now()}.png`);
              openDrawer('ocr');
              showToast('Panodaki görsel AI OCR Ajanına yapıştırıldı!');
            };
            reader.readAsDataURL(blob);
            e.preventDefault();
            return;
          }
        }
      }
    });

    // Left Icon Rail & Drawer Controls
    document.querySelectorAll('.icon-rail .rail-btn[data-rail]').forEach((btn) => {
      btn.addEventListener('click', () => toggleDrawerTab(btn.dataset.rail));
    });
    document.querySelectorAll('.dstrip-btn[data-drawer-tab]').forEach((btn) => {
      btn.addEventListener('click', () => openDrawer(btn.dataset.drawerTab));
    });
    el.btnCloseDrawer.addEventListener('click', closeDrawer);
    el.btnActiveDocBadge.addEventListener('click', () => {
      if (currentRawDoc.format === 'PPTX' && currentRawDoc.slides && currentRawDoc.slides.length) {
        toggleDrawerTab('pptx');
      } else {
        toggleDrawerTab('location');
      }
    });

    // Topbar Language Toggle (TR / EN / Auto)
    el.langToggleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const newLang = btn.dataset.lang;
        if (settings.language === newLang) return;
        settings.language = newLang;
        global.HizliOkuStorage.saveSettings(settings);
        const curIdx = rsvpLoop ? rsvpLoop.currentIndex : 0;
        loadDocumentModel(currentRawDoc, curIdx, false);
      });
    });

    el.btnLoadSampleEn.addEventListener('click', () => {
      loadDocumentModel(
        {
          id: 'demo-doc-en',
          title: 'The Science of Rapid Reading (EN Sample)',
          format: 'Demo',
          language: 'en',
          paragraphs: ENGLISH_DEMO_PARAGRAPHS,
          slides: [],
          slideImages: [],
          bookmarks: [],
          lastIndex: 0
        },
        0,
        false
      );
      showToast('English reading sample loaded!');
    });

    // Topbar Reading Mode Toggle (Parafoveal RSVP | Chunking 2-3 | Guided Pacer)
    el.modeToggleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode;
        settings.readingMode = mode;
        global.HizliOkuStorage.saveSettings(settings);
        if (rsvpLoop) rsvpLoop.setMode(mode);
        applyReadingModeVisibility();
        if (rsvpLoop) {
          rsvpLoop.emitCurrent(1.0, false, false);
        }
      });
    });

    // Playback & Transport
    el.btnPlayPause.addEventListener('click', () => rsvpLoop.toggle());
    el.btnPrevSentence.addEventListener('click', () => rsvpLoop.prevSentence());
    el.btnNextSentence.addEventListener('click', () => rsvpLoop.nextSentence());
    el.btnBookmark.addEventListener('click', addBookmarkAtCurrent);
    el.btnShowRecall.addEventListener('click', () => showRecallCard(true));

    // Recall Card Actions
    el.btnCloseRecall.addEventListener('click', () => el.recallCard.classList.add('hidden'));
    el.btnRecallContinue.addEventListener('click', () => el.recallCard.classList.add('hidden'));
    el.btnRecallRestart.addEventListener('click', () => {
      el.recallCard.classList.add('hidden');
      rsvpLoop.seek(0);
    });
    el.btnRecallAiEnhance.addEventListener('click', () => showRecallCard(true));

    // Scrubber
    el.progressScrubber.addEventListener('input', (e) => {
      const idx = Number(e.target.value);
      rsvpLoop.seek(idx);
      renderContextWindow(idx, false);
    });

    // Click word in Context Panel or Guided Stage to jump
    el.contextReader.addEventListener('click', (e) => {
      const wordEl = e.target.closest('.ctx-word');
      if (!wordEl) return;
      const idx = Number(wordEl.dataset.tokenIndex);
      if (!Number.isNaN(idx)) {
        rsvpLoop.seek(idx);
        renderContextWindow(idx, false);
      }
    });

    el.guidedParagraphContainer.addEventListener('click', (e) => {
      const wordEl = e.target.closest('.guided-word');
      if (!wordEl) return;
      const idx = Number(wordEl.dataset.tokenIndex);
      if (!Number.isNaN(idx)) {
        rsvpLoop.seek(idx);
      }
    });

    // Speed Controls
    el.wpmSlider.addEventListener('input', (e) => updateSpeed(Number(e.target.value)));
    el.btnWpmDown.addEventListener('click', () => updateSpeed(settings.wpm - 25));
    el.btnWpmUp.addEventListener('click', () => updateSpeed(settings.wpm + 25));
    document.querySelectorAll('.speed-presets .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => updateSpeed(Number(btn.dataset.wpm)));
    });

    // Engine Options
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

    const syncCalmPlayback = (checked) => {
      settings.calmPlayback = checked;
      el.chkCalmPlayback.checked = checked;
      el.chkCalmPlaybackDrawer.checked = checked;
      global.HizliOkuStorage.saveSettings(settings);
      if (rsvpLoop) {
        updateStatusReadouts(rsvpLoop.currentIndex, rsvpLoop.getEffectiveWPM(), false);
        if (!checked || !rsvpLoop.isPlaying) {
          renderContextWindow(rsvpLoop.currentIndex, false);
        }
      }
    };
    el.chkCalmPlayback.addEventListener('change', (e) => syncCalmPlayback(e.target.checked));
    el.chkCalmPlaybackDrawer.addEventListener('change', (e) => syncCalmPlayback(e.target.checked));

    el.chkAutoFollow.addEventListener('change', (e) => {
      settings.autoFollow = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
    });

    // Location sub-tabs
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

    // PPTX Speaker Notes toggle
    el.chkIncludePptxNotes.addEventListener('change', async (e) => {
      settings.includePptxNotes = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      if (currentRawDoc.format === 'PPTX' && lastUploadedFile) {
        const curIdx = rsvpLoop ? rsvpLoop.currentIndex : 0;
        const pct = docModel && docModel.tokens.length ? curIdx / docModel.tokens.length : 0;
        const parsed = await global.HizliOkuParsers.parsePptx(lastUploadedFile, null, {
          includePptxNotes: settings.includePptxNotes
        });
        currentRawDoc.paragraphs = parsed.paragraphs;
        currentRawDoc.slides = parsed.slides || [];
        loadDocumentModel(currentRawDoc, Math.round(pct * 100), false);
        showToast(
          settings.includePptxNotes
            ? 'Konuşmacı notları okuma akışına dahil edildi.'
            : 'Konuşmacı notları gizlendi.'
        );
      }
    });

    // OCR Drawer Events
    el.btnSelectOcrImage.addEventListener('click', () => el.ocrImageInput.click());
    el.ocrImageInput.addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) handleFiles([f]);
      el.ocrImageInput.value = '';
    });
    el.btnClearOcrImage.addEventListener('click', clearOcrImage);

    el.ocrDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.ocrDropZone.classList.add('drag-over');
    });
    el.ocrDropZone.addEventListener('dragleave', () => el.ocrDropZone.classList.remove('drag-over'));
    el.ocrDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.ocrDropZone.classList.remove('drag-over');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        handleFiles(e.dataTransfer.files);
      }
    });

    document.querySelectorAll('[data-ocr-engine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentOcrEngine = btn.dataset.ocrEngine;
        document.querySelectorAll('[data-ocr-engine]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        el.aiVisionConfigBox.classList.toggle('hidden', currentOcrEngine !== 'ai');
      });
    });

    el.aiProviderSelect.addEventListener('change', () => {
      const prov = el.aiProviderSelect.value;
      const defaults =
        (global.HizliOkuOCR && global.HizliOkuOCR.PROVIDER_DEFAULTS[prov]) || {};
      el.aiBaseUrlInput.value = defaults.baseUrl || '';
      el.aiModelInput.value = defaults.model || '';
      el.aiBaseUrlRow.classList.toggle('hidden', prov === 'gemini');
      el.aiApiKeyRow.classList.toggle('hidden', prov === 'ollama');
      persistAIConfigFromUI();
    });

    [el.aiBaseUrlInput, el.aiModelInput, el.aiApiKeyInput].forEach((inp) => {
      inp.addEventListener('change', persistAIConfigFromUI);
    });

    el.btnRunOcr.addEventListener('click', runOcrExtraction);

    el.btnLoadOcrToReader.addEventListener('click', () => {
      const text = el.ocrTextOutput.value.trim();
      if (!text) {
        showToast('Yüklenecek metin bulunamadı.');
        return;
      }
      const title = currentOcrImageName
        ? `OCR: ${currentOcrImageName.replace(/\.[^.]+$/, '')}`
        : 'OCR Görsel Metni';
      const parsed = global.HizliOkuParsers.parsePastedText(title, text);
      const id = hashDocumentSignature(parsed.title, parsed.paragraphs);
      loadDocumentModel(
        {
          id,
          title: parsed.title,
          format: 'OCR',
          language: parsed.language || parsed.languageHint || 'tr',
          paragraphs: parsed.paragraphs,
          slides: [],
          slideImages: [],
          ocrSummaryBullets: lastOcrSummaryBullets,
          bookmarks: [],
          lastIndex: 0
        },
        0,
        true
      );
      showToast('OCR metni okuyucuya yüklendi!');
    });

    // Settings & Appearance Studio Events
    el.transitionToggleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.transitionMode = btn.dataset.transition;
        global.HizliOkuStorage.saveSettings(settings);
        rsvpLoop.setOptions({ transitionMode: settings.transitionMode });
        applyAppearanceToUI();
      });
    });

    el.chkMicroIsi.addEventListener('change', (e) => {
      settings.microIsiMs = e.target.checked ? 10 : 0;
      global.HizliOkuStorage.saveSettings(settings);
      rsvpLoop.setOptions({ microIsiMs: settings.microIsiMs });
    });

    el.chkParafoveal.addEventListener('change', (e) => {
      settings.showParafoveal = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
    });

    el.chkBeeline.addEventListener('change', (e) => {
      settings.beelineGradient = e.target.checked;
      global.HizliOkuStorage.saveSettings(settings);
      applyAppearanceToUI();
      if (settings.readingMode === 'guided' && rsvpLoop) {
        renderGuidedStage(rsvpLoop.currentIndex, true);
      }
    });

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
      settings.transitionMode = DEFAULT_SETTINGS.transitionMode;
      settings.microIsiMs = DEFAULT_SETTINGS.microIsiMs;
      settings.showParafoveal = DEFAULT_SETTINGS.showParafoveal;
      settings.beelineGradient = DEFAULT_SETTINGS.beelineGradient;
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
      rsvpLoop.setOptions({
        transitionMode: settings.transitionMode,
        microIsiMs: settings.microIsiMs
      });
      applyAppearanceToUI();
      showToast('Görünüm ayarları varsayılana döndürüldü.');
    });

    // Modals
    el.btnPasteModal.addEventListener('click', () => el.pasteModal.classList.remove('hidden'));
    el.btnDrawerPaste.addEventListener('click', () => el.pasteModal.classList.remove('hidden'));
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
          language: parsed.language || parsed.languageHint || 'tr',
          paragraphs: parsed.paragraphs,
          slides: [],
          slideImages: [],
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

    // Focus Mode
    const toggleFocusMode = (forceState) => {
      const active =
        typeof forceState === 'boolean'
          ? forceState
          : !el.app.classList.contains('focus-mode');
      el.app.classList.toggle('focus-mode', active);
      el.focusExitHint.classList.toggle('hidden', !active);
      setTimeout(() => {
        if (renderer && settings.readingMode !== 'guided') {
          renderer.resize();
          redrawCurrentCanvas();
        }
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
        if (!el.recallCard.classList.contains('hidden')) {
          el.recallCard.classList.add('hidden');
          return;
        }
        if (el.app.classList.contains('focus-mode')) {
          toggleFocusMode(false);
        }
        document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
      }
    });
  }

  /* =========================================================
     INIT
     ========================================================= */
  function init() {
    renderer = new global.HizliOkuCanvas.ORPCanvasRenderer(el.orpCanvas);

    let lastStatusTokenIndex = -1;

    rsvpLoop = new global.HizliOkuEngine.RSVPLoop({
      presentationMode: settings.readingMode,
      onRenderFrame(frame) {
        if (!frame) return;

        if (frame.presentationMode === 'guided') {
          renderGuidedStage(frame.tokenIndex, false);
        } else if (frame.item) {
          renderer.renderFrame({
            text: frame.item.text,
            orpIndex: frame.item.orpIndex,
            prevText: frame.prevText,
            nextText: frame.nextText,
            progress01: frame.progress01,
            durationMs: frame.durationMs,
            transitionMode: frame.transitionMode,
            microIsiMs: frame.microIsiMs,
            showParafoveal: settings.showParafoveal,
            alpha: frame.alpha,
            isIsiGap: frame.isIsiGap,
            isPlaying: frame.isPlaying
          });
        }

        if (el.stageEmptyHint) {
          el.stageEmptyHint.classList.toggle('hidden', frame.isPlaying || frame.tokenIndex > 0);
        }

        // Only update DOM readouts when token advances (avoids 60Hz DOM churn during Soft Crossfade)
        if (frame.tokenIndex !== lastStatusTokenIndex || !frame.isPlaying) {
          lastStatusTokenIndex = frame.tokenIndex;
          updateStatusReadouts(frame.tokenIndex, frame.effectiveWpm, frame.isWarmingUp);

          // Calm Playback: skip per-word DOM churn in side drawer while actively playing
          if (!settings.calmPlayback || !frame.isPlaying) {
            if (activeDrawerTab === 'location') {
              renderContextWindow(frame.tokenIndex, false);
            }
          }
          schedulePersistProgress();
        }
      },
      onStateChange(playing) {
        updatePlayButtonState(playing);
        if (el.stageEmptyHint && playing) {
          el.stageEmptyHint.classList.add('hidden');
        }
        updateStatusReadouts(rsvpLoop.currentIndex, rsvpLoop.getEffectiveWPM(), false);
        if (!playing) {
          renderContextWindow(rsvpLoop.currentIndex, false);
          if (activeDrawerTab === 'pptx') {
            renderPptxPanel(rsvpLoop.currentIndex);
          }
          persistCurrentDocProgress();
        }
      },
      onFinish() {
        showToast(isEnglishUIActive() ? 'Reached end of document!' : 'Belgenin sonuna ulaştınız!');
        persistCurrentDocProgress();
        showRecallCard(true);
      }
    });

    el.chkDynamicTiming.checked = settings.dynamicTiming;
    el.chkWarmup.checked = settings.warmup;
    el.chkSyllableSplit.checked = settings.syllableSplit;
    el.chkAutoFollow.checked = settings.autoFollow;
    el.chkIncludePptxNotes.checked = settings.includePptxNotes;

    rsvpLoop.setOptions({
      dynamicTiming: settings.dynamicTiming,
      warmup: settings.warmup,
      transitionMode: settings.transitionMode,
      microIsiMs: settings.microIsiMs,
      presentationMode: settings.readingMode
    });

    renderFontCards();
    renderThemePresets();
    syncAIConfigToUI();
    applyAppearanceToUI();
    updateSpeed(settings.wpm);
    bindEvents();
    refreshLibraryBadge();

    loadDocumentModel(currentRawDoc, 0, false);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        redrawCurrentCanvas();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
