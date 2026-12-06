/**
 * HızlıOku v2 — In-App OCR & AI Vision Agent + Offline Recall Extractor
 * - Offline/Free OCR via Tesseract.js v5 (lazy-loaded CDN or preloaded <script>, tur+eng)
 * - Optional BYOK AI Vision (Gemini Vision REST & OpenAI-compatible: OpenAI/OpenRouter/Groq/Ollama)
 * - Offline deterministic recall hint extraction (keyTerms, numbers, summarySentences)
 */
(function (global) {
  'use strict';

  const TESSERACT_CDN_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const AI_SETTINGS_KEY = 'hizlioku_ai_config_v2';

  const TR_STOPWORDS = new Set([
    'acaba', 'ama', 'ancak', 'artık', 'aslında', 'az', 'bana', 'bazı', 'belki',
    'ben', 'beni', 'benim', 'beri', 'beş', 'bile', 'bir', 'biraz', 'birçok',
    'biri', 'birkaç', 'birşey', 'biz', 'bize', 'bizi', 'bizim', 'böyle', 'böylece',
    'bu', 'buna', 'bunda', 'bundan', 'bunlar', 'bunları', 'bunların', 'bunu', 'bunun',
    'burada', 'çok', 'çünkü', 'da', 'daha', 'dahi', 'de', 'defa', 'değil', 'diğer',
    'diye', 'dokuz', 'dolayı', 'dört', 'elbette', 'en', 'fakat', 'falan', 'felan',
    'gibi', 'göre', 'halen', 'hangi', 'hatta', 'hem', 'henüz', 'hep', 'hepsi',
    'her', 'herkes', 'hiç', 'hiçbir', 'için', 'içinde', 'iki', 'ile', 'ilgili',
    'ise', 'işte', 'kadar', 'karşın', 'kendi', 'kendine', 'kendini', 'ki', 'kim',
    'kime', 'kimi', 'kimse', 'mı', 'mi', 'mu', 'mü', 'nasıl', 'ne', 'neden',
    'nerede', 'nereden', 'nereye', 'niçin', 'niye', 'o', 'olan', 'olarak', 'oldu',
    'olduğu', 'olduğunu', 'olmak', 'olması', 'olmayan', 'olmaz', 'olsa', 'olsun',
    'olur', 'on', 'ona', 'onda', 'ondan', 'onlar', 'onlara', 'onları', 'onların',
    'onu', 'onun', 'oraya', 'oysa', 'pek', 'rağmen', 'sadece', 'sanki', 'sekiz',
    'sen', 'senden', 'seni', 'senin', 'siz', 'size', 'sizi', 'sizin', 'sonra',
    'şayet', 'şey', 'şeyden', 'şeyi', 'şeyler', 'şimdi', 'şöyle', 'şu', 'şuna',
    'şunda', 'şundan', 'şunlar', 'şunu', 'tarafından', 'tabii', 'tüm', 'üç',
    'üzere', 'var', 'vardı', 've', 'veya', 'ya', 'yani', 'yapılan', 'yapmak',
    'yedi', 'yerine', 'yine', 'yok', 'zaman', 'zaten', 'sayfa', 'slayt', 'bölüm'
  ]);

  const EN_STOPWORDS = new Set([
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
    'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
    'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
    'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
    'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
    'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more',
    'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once',
    'only', 'or', 'other', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same',
    'she', 'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs',
    'them', 'themselves', 'then', 'there', 'these', 'they', 'this', 'those', 'through',
    'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what',
    'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'would',
    'you', 'your', 'yours', 'yourself', 'yourselves', 'page', 'slide', 'chapter'
  ]);

  const PROVIDER_DEFAULTS = {
    gemini: {
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-2.5-flash'
    },
    openai: {
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini'
    },
    openrouter: {
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'google/gemini-2.0-flash-001'
    },
    groq: {
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'meta-llama/llama-4-scout-17b-16e-instruct'
    },
    ollama: {
      baseUrl: 'http://localhost:11434/v1',
      model: 'llama3.2-vision'
    },
    custom: {
      baseUrl: '',
      model: ''
    }
  };

  let tesseractLoadPromise = null;
  let activeWorkerPromise = null;
  let activeWorkerLangKey = null;
  let currentProgressHandler = null;

  function loadAISettings(defaults = {}) {
    const base = {
      provider: 'gemini',
      baseUrl: PROVIDER_DEFAULTS.gemini.baseUrl,
      model: PROVIDER_DEFAULTS.gemini.model,
      apiKey: '',
      ...defaults
    };
    try {
      if (global.HizliOkuStorage && typeof global.HizliOkuStorage.loadAIConfig === 'function') {
        return global.HizliOkuStorage.loadAIConfig(base);
      }
      const raw = global.localStorage ? global.localStorage.getItem(AI_SETTINGS_KEY) : null;
      return raw ? { ...base, ...JSON.parse(raw) } : base;
    } catch (_) {
      return base;
    }
  }

  function saveAISettings(config) {
    try {
      if (global.HizliOkuStorage && typeof global.HizliOkuStorage.saveAIConfig === 'function') {
        global.HizliOkuStorage.saveAIConfig(config);
      } else if (global.localStorage) {
        global.localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(config || {}));
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearAISettings() {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(AI_SETTINGS_KEY);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function resolveMergedConfig(config) {
    const stored = loadAISettings();
    if (!config || (typeof config === 'object' && !Object.keys(config).length)) {
      return stored;
    }
    const provider = String(config.provider || stored.provider || 'gemini').toLocaleLowerCase('en-US');
    if (stored.provider && stored.provider.toLocaleLowerCase('en-US') === provider) {
      return { ...stored, ...config, provider };
    }
    return { ...config, provider };
  }

  function hasConfiguredAI(aiSettings) {
    if (!aiSettings || aiSettings.useAI === false || aiSettings.enabled === false) return false;
    const provider = String(aiSettings.provider || '').toLocaleLowerCase('en-US');
    if (provider === 'ollama') {
      return Boolean((aiSettings.model || '').trim() || (aiSettings.baseUrl || '').trim());
    }
    return Boolean((aiSettings.apiKey || '').trim());
  }

  function loadTesseractScript() {
    if (global.Tesseract && typeof global.Tesseract.createWorker === 'function') {
      return Promise.resolve(global.Tesseract);
    }
    if (tesseractLoadPromise) return tesseractLoadPromise;

    tesseractLoadPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-hizlioku-tesseract="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve(global.Tesseract));
        existing.addEventListener('error', () => {
          tesseractLoadPromise = null;
          reject(new Error('Tesseract.js CDN yüklenemedi. İnternet bağlantısını kontrol edin veya AI Vision kullanın.'));
        });
        return;
      }

      const script = document.createElement('script');
      script.src = TESSERACT_CDN_URL;
      script.async = true;
      script.dataset.hizliokuTesseract = 'true';
      script.onload = () => {
        if (global.Tesseract && typeof global.Tesseract.createWorker === 'function') {
          resolve(global.Tesseract);
        } else {
          tesseractLoadPromise = null;
          reject(new Error('Tesseract.js yüklendi ancak createWorker bulunamadı.'));
        }
      };
      script.onerror = () => {
        tesseractLoadPromise = null;
        reject(new Error('Tesseract.js CDN yüklenemedi. Çevrimdışıysanız yerel Ollama Vision kullanabilirsiniz.'));
      };
      document.head.appendChild(script);
    });

    return tesseractLoadPromise;
  }

  function resolveTesseractLangs(langMode) {
    const mode = (langMode || 'tur+eng').toLocaleLowerCase('en-US');
    if (mode === 'tr' || mode === 'tur') return ['tur'];
    if (mode === 'en' || mode === 'eng') return ['eng'];
    return ['tur', 'eng'];
  }

  function translateTesseractStatus(status) {
    if (!status) return 'OCR hazırlanıyor...';
    const s = status.toLowerCase();
    if (s.includes('loading tesseract core')) return 'OCR çekirdeği yükleniyor...';
    if (s.includes('initializing tesseract')) return 'OCR motoru başlatılıyor...';
    if (s.includes('loading language')) return 'Türkçe & İngilizce dil verisi indiriliyor...';
    if (s.includes('initializing api')) return 'Dil modeli hazırlanıyor...';
    if (s.includes('recognizing text')) return 'Görseldeki metin okunuyor...';
    return status;
  }

  function cleanOcrText(rawText) {
    if (!rawText) return '';
    let text = rawText.replace(/\r\n?/g, '\n').normalize('NFC');
    if (global.HizliOkuParsers && typeof global.HizliOkuParsers.dehyphenateTurkishText === 'function') {
      text = global.HizliOkuParsers.dehyphenateTurkishText(text);
    } else {
      text = text.replace(/([a-zçğıöşüA-ZÇĞIİÖŞÜ]+)-\s*\n\s*([a-zçğıöşü]+)/g, '$1$2');
    }
    // Merge soft line breaks inside paragraphs while preserving blank-line paragraph breaks
    const blocks = text.split(/\n{2,}/);
    const cleanedBlocks = blocks
      .map((block) =>
        block
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter(Boolean);
    return cleanedBlocks.join('\n\n');
  }

  /**
   * Runs client-side Tesseract.js v5 OCR on an image File, Blob, Canvas, Image, or DataURL.
   * Returns { text, rawText, confidence, language }.
   */
  async function extractWithTesseract(imageSource, langMode = 'tur+eng', onProgress = null) {
    if (!imageSource) {
      throw new Error('OCR için görsel kaynağı bulunamadı.');
    }

    let resolvedLangMode = langMode;
    let resolvedProgress = onProgress;
    if (typeof langMode === 'function') {
      resolvedProgress = langMode;
      resolvedLangMode = 'tur+eng';
    } else if (langMode && typeof langMode === 'object') {
      resolvedLangMode = langMode.lang || langMode.langMode || 'tur+eng';
      if (typeof langMode.onProgress === 'function') {
        resolvedProgress = langMode.onProgress;
      }
    }

    currentProgressHandler = typeof resolvedProgress === 'function' ? resolvedProgress : null;
    if (currentProgressHandler) {
      currentProgressHandler({ status: 'loading', progress: 0.05, percent: 5, message: 'Tesseract.js hazırlanıyor...' });
    }

    const Tesseract = await loadTesseractScript();
    const langs = resolveTesseractLangs(resolvedLangMode);
    const langKey = langs.join('+');

    if (!activeWorkerPromise || activeWorkerLangKey !== langKey) {
      if (activeWorkerPromise) {
        try {
          const oldWorker = await activeWorkerPromise;
          await oldWorker.terminate();
        } catch (_) {
          // Ignore old worker cleanup errors
        }
      }

      activeWorkerLangKey = langKey;
      const workerOptions = {
        logger: (m) => {
          if (typeof currentProgressHandler === 'function' && m) {
            const p = typeof m.progress === 'number' ? Math.max(0, Math.min(1, m.progress)) : 0;
            currentProgressHandler({
              status: m.status || 'working',
              progress: p,
              percent: Math.round(p * 100),
              message: translateTesseractStatus(m.status)
            });
          }
        }
      };

      if (global.HIZLIOKU_TESSERACT_PATHS) {
        const paths = global.HIZLIOKU_TESSERACT_PATHS;
        if (paths.workerPath) workerOptions.workerPath = paths.workerPath;
        if (paths.corePath) workerOptions.corePath = paths.corePath;
        if (paths.langPath) workerOptions.langPath = paths.langPath;
      }

      activeWorkerPromise = Tesseract.createWorker(langs, 1, workerOptions).catch((err) => {
        activeWorkerPromise = null;
        activeWorkerLangKey = null;
        throw err;
      });
    }

    try {
      const worker = await activeWorkerPromise;
      const result = await worker.recognize(imageSource);
      const rawText = (result && result.data && result.data.text) || '';
      const confidence =
        result && result.data && typeof result.data.confidence === 'number'
          ? Math.round(result.data.confidence)
          : 0;
      const cleanedText = cleanOcrText(rawText);
      const language =
        global.HizliOkuParsers && typeof global.HizliOkuParsers.detectTextLanguage === 'function'
          ? global.HizliOkuParsers.detectTextLanguage(cleanedText)
          : 'tr';

      if (currentProgressHandler) {
        currentProgressHandler({ status: 'done', progress: 1, percent: 100, message: 'OCR tamamlandı.' });
      }

      return {
        text: cleanedText,
        rawText,
        confidence,
        language
      };
    } finally {
      currentProgressHandler = null;
    }
  }

  async function terminateOcrWorker() {
    if (!activeWorkerPromise) return;
    try {
      const worker = await activeWorkerPromise;
      await worker.terminate();
    } catch (_) {
      // Ignore cleanup errors
    } finally {
      activeWorkerPromise = null;
      activeWorkerLangKey = null;
    }
  }

  function fileOrBlobToDataUrl(source) {
    if (typeof source === 'string') return Promise.resolve(source);
    if (source && typeof source.toDataURL === 'function') {
      return Promise.resolve(source.toDataURL('image/png'));
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Görsel Data URL formatına çevrilemedi.'));
      reader.readAsDataURL(source);
    });
  }

  function splitDataUrl(dataUrl) {
    const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/s);
    if (!match) {
      throw new Error('Geçersiz görsel Data URL formatı.');
    }
    return { mimeType: match[1], base64: match[2] };
  }

  function safeParseStructuredAIResponse(rawText, fallbackLang) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) {
      return {
        cleanText: '',
        summaryBullets: [],
        recallQuestions: [],
        language: fallbackLang || 'tr'
      };
    }

    let jsonText = trimmed;
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      jsonText = fenceMatch[1].trim();
    } else {
      const firstBrace = trimmed.indexOf('{');
      const lastBrace = trimmed.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        jsonText = trimmed.slice(firstBrace, lastBrace + 1);
      }
    }

    try {
      const parsed = JSON.parse(jsonText);
      const cleanText = String(parsed.cleanText || parsed.text || '').trim();
      const summaryBullets = Array.isArray(parsed.summaryBullets)
        ? parsed.summaryBullets.map((b) => String(b).trim()).filter(Boolean)
        : [];
      const recallQuestions = Array.isArray(parsed.recallQuestions)
        ? parsed.recallQuestions
            .map((item) => {
              if (typeof item === 'string') return { q: item.trim(), a: '' };
              if (item && typeof item === 'object') {
                return { q: String(item.q || item.question || '').trim(), a: String(item.a || item.answer || '').trim() };
              }
              return null;
            })
            .filter((x) => x && x.q)
        : [];
      const detectedLang =
        parsed.language === 'en' || parsed.language === 'tr'
          ? parsed.language
          : (global.HizliOkuParsers && global.HizliOkuParsers.detectTextLanguage(cleanText)) || fallbackLang || 'tr';

      return {
        cleanText,
        summaryBullets,
        recallQuestions,
        language: detectedLang
      };
    } catch (_) {
      const detectedLang =
        (global.HizliOkuParsers && global.HizliOkuParsers.detectTextLanguage(trimmed)) || fallbackLang || 'tr';
      return {
        cleanText: trimmed,
        summaryBullets: [],
        recallQuestions: [],
        language: detectedLang
      };
    }
  }

  function normalizeAIConfig(config = {}) {
    const provider = (config.provider || 'gemini').toLocaleLowerCase('en-US');
    const defaults = PROVIDER_DEFAULTS[provider] || PROVIDER_DEFAULTS.custom;
    const baseUrl = (config.baseUrl || defaults.baseUrl || '').replace(/\/+$/, '');
    const model = (config.model || defaults.model || '').trim();
    const apiKey = (config.apiKey || '').trim();

    if (provider !== 'ollama' && !apiKey) {
      throw new Error('AI Vision / Özet için API anahtarı gerekli (yerel Ollama hariç).');
    }
    if (!model) {
      throw new Error('Lütfen geçerli bir AI model adı belirtin.');
    }
    if (provider !== 'gemini' && !baseUrl) {
      throw new Error('Özel sağlayıcı için Base URL gerekli.');
    }
    return { provider, baseUrl, model, apiKey };
  }

  async function callGeminiAPI({ baseUrl, model, apiKey, parts, expectJson }) {
    const endpoint = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        ...(expectJson ? { responseMimeType: 'application/json' } : {})
      }
    };

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API Hatası (${res.status}): ${errText.slice(0, 220)}`);
    }

    const data = await res.json();
    const text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
      data.candidates[0].content.parts && data.candidates[0].content.parts.map((p) => p.text || '').join('\n');
    if (!text) throw new Error('Gemini API boş yanıt döndürdü.');
    return text;
  }

  async function callOpenAICompatibleAPI({ baseUrl, model, apiKey, messages }) {
    const endpoint = `${baseUrl}/chat/completions`;
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 1800
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`AI API Hatası (${res.status}): ${errText.slice(0, 220)}`);
    }

    const data = await res.json();
    const rawContent =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;
    const text = Array.isArray(rawContent)
      ? rawContent.map((part) => (typeof part === 'string' ? part : (part && part.text) || '')).join('\n')
      : rawContent;
    if (!text) throw new Error('AI API boş yanıt döndürdü.');
    return text;
  }

  /**
   * Transcribes and summarizes an image using Gemini Vision or an OpenAI-compatible Vision API.
   * Returns { cleanText, text, summaryBullets, recallQuestions, language }.
   */
  async function extractWithAIVision(imageSource, config) {
    const mergedConfig = resolveMergedConfig(config);
    const dataUrl = await fileOrBlobToDataUrl(imageSource);
    const { mimeType, base64 } = splitDataUrl(dataUrl);
    const resolved = normalizeAIConfig(mergedConfig);
    const targetLang = mergedConfig.targetLanguage || 'auto';

    const langInstruction =
      targetLang === 'en'
        ? 'Output summaryBullets and recallQuestions in English.'
        : targetLang === 'tr'
          ? 'summaryBullets ve recallQuestions alanlarını Türkçe yaz.'
          : 'Write summaryBullets and recallQuestions in the same language as the transcribed text.';

    const prompt = [
      'You are an accurate OCR and speed-reading preparation assistant.',
      'Transcribe ALL readable body text from the image faithfully in natural reading order.',
      'Fix broken line wraps/hyphens, exclude phone status bars, browser chrome, page numbers, and watermarks.',
      'Separate paragraphs with blank lines (\\n\\n).',
      langInstruction,
      'Return ONLY valid JSON with exact keys:',
      '{',
      '  "language": "tr" or "en",',
      '  "cleanText": "transcribed clean reading text",',
      '  "summaryBullets": ["concise takeaway 1", "concise takeaway 2", "concise takeaway 3"],',
      '  "recallQuestions": [{"q": "short comprehension question", "a": "short answer"}]',
      '}'
    ].join('\n');

    let rawOutput = '';
    if (resolved.provider === 'gemini') {
      rawOutput = await callGeminiAPI({
        ...resolved,
        expectJson: true,
        parts: [
          { inline_data: { mime_type: mimeType, data: base64 } },
          { text: prompt }
        ]
      });
    } else {
      rawOutput = await callOpenAICompatibleAPI({
        ...resolved,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: dataUrl } }
            ]
          }
        ]
      });
    }

    const parsed = safeParseStructuredAIResponse(rawOutput, targetLang === 'en' ? 'en' : 'tr');
    return {
      ...parsed,
      text: parsed.cleanText
    };
  }

  /**
   * Generates a 3-bullet summary and 2 recall questions from text via BYOK AI.
   */
  async function summarizeTextWithAI(text, lang = 'tr', config) {
    const sample = String(text || '').trim().slice(0, 12000);
    if (!sample) {
      throw new Error('Özetlenecek metin boş.');
    }

    const mergedConfig = resolveMergedConfig(config);
    const resolved = normalizeAIConfig(mergedConfig);
    const outLang = lang === 'en' ? 'English' : 'Turkish';
    const prompt = [
      `Summarize the following ${outLang} text for speed-reading comprehension recall.`,
      `Write all outputs in ${outLang}.`,
      'Return ONLY valid JSON:',
      '{',
      `  "language": "${lang === 'en' ? 'en' : 'tr'}",`,
      '  "summaryBullets": ["bullet 1", "bullet 2", "bullet 3"],',
      '  "recallQuestions": [{"q": "question 1", "a": "answer 1"}, {"q": "question 2", "a": "answer 2"}]',
      '}',
      '',
      'TEXT:',
      sample
    ].join('\n');

    let rawOutput = '';
    if (resolved.provider === 'gemini') {
      rawOutput = await callGeminiAPI({
        ...resolved,
        expectJson: true,
        parts: [{ text: prompt }]
      });
    } else {
      rawOutput = await callOpenAICompatibleAPI({
        ...resolved,
        messages: [{ role: 'user', content: prompt }]
      });
    }

    const parsed = safeParseStructuredAIResponse(rawOutput, lang);
    return {
      summaryBullets: parsed.summaryBullets,
      recallQuestions: parsed.recallQuestions,
      language: parsed.language
    };
  }

  function normalizeInputToPlainText(tokensOrText) {
    const sentenceMap = new Map();
    let rawText = '';

    if (typeof tokensOrText === 'string') {
      rawText = tokensOrText;
    } else if (Array.isArray(tokensOrText) && tokensOrText.length) {
      const first = tokensOrText[0];
      if (typeof first === 'string') {
        rawText = tokensOrText.join(' ');
      } else if (first && typeof first.text === 'string' && typeof first.sentenceIndex === 'number') {
        for (let i = 0; i < tokensOrText.length; i++) {
          const tok = tokensOrText[i];
          if (!tok || tok.isHeading) continue;
          const word = tok.rawWord || tok.text;
          if (i > 0 && tok.rawWord && tokensOrText[i - 1].rawWord === tok.rawWord && tok.sentenceIndex === tokensOrText[i - 1].sentenceIndex) {
            continue;
          }
          if (!sentenceMap.has(tok.sentenceIndex)) {
            sentenceMap.set(tok.sentenceIndex, []);
          }
          sentenceMap.get(tok.sentenceIndex).push(word);
        }
        rawText = Array.from(sentenceMap.values())
          .map((words) => words.join(' '))
          .join(' ');
      } else if (first && typeof first.text === 'string') {
        rawText = tokensOrText
          .filter((p) => p && !p.isMarker && !p.isHeading)
          .map((p) => p.text)
          .join(' ');
      }
    }

    return { rawText: rawText.trim(), sentenceMap };
  }

  function detectRecallLanguage(rawText, langHint) {
    if (langHint === 'en' || langHint === 'tr') return langHint;
    if (global.HizliOkuParsers && typeof global.HizliOkuParsers.detectTextLanguage === 'function') {
      return global.HizliOkuParsers.detectTextLanguage(rawText);
    }
    const trChars = (rawText.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
    return trChars >= 2 ? 'tr' : 'en';
  }

  /**
   * Offline deterministic recall hints extractor (zero network, instant).
   * Accepts engine tokens[], paragraph objects[], or raw text string.
   * Returns { keyTerms, numbers, summarySentences, language }.
   */
  function extractLocalRecallHints(tokensOrText, lang = 'auto') {
    const { rawText, sentenceMap } = normalizeInputToPlainText(tokensOrText);

    if (!rawText) {
      return { keyTerms: [], numbers: [], summarySentences: [], language: lang === 'en' ? 'en' : 'tr' };
    }

    const activeLang = detectRecallLanguage(rawText, lang);
    const locale = activeLang === 'tr' ? 'tr-TR' : 'en-US';

    // 1. Extract salient numbers, percentages, years, and metrics
    const numMatches = rawText.match(/(?:%?\d+(?:[.,:/-]\d+)*(?:\s?(?:%|ms|s|dk|WPM|K\/dk|px|MB|GB|KB|TL|USD|\$|€))?)/gi) || [];
    const seenNums = new Set();
    const numbers = [];
    for (const m of numMatches) {
      const clean = m.trim();
      if (!clean || clean.length > 24) continue;
      if (!seenNums.has(clean)) {
        seenNums.add(clean);
        numbers.push(clean);
      }
      if (numbers.length >= 6) break;
    }

    // 2. Score key content terms
    const wordTokens = rawText.match(/[a-zçğıöşüA-ZÇĞIİÖŞÜ][a-zçğıöşüA-ZÇĞIİÖŞÜ'-]{2,}/g) || [];
    const termFreq = new Map();
    const displayForm = new Map();

    for (let i = 0; i < wordTokens.length; i++) {
      const raw = wordTokens[i].replace(/^['-]+|['-]+$/g, '');
      if (raw.length < 3) continue;
      const lower = raw.toLocaleLowerCase(locale);
      if (TR_STOPWORDS.has(lower) || EN_STOPWORDS.has(lower)) continue;

      const isCapitalized = raw[0] !== raw[0].toLocaleLowerCase(locale);
      const weight = (isCapitalized ? 1.5 : 1.0) + Math.min(0.6, raw.length / 20);
      termFreq.set(lower, (termFreq.get(lower) || 0) + weight);
      if (!displayForm.has(lower) || isCapitalized) {
        displayForm.set(lower, raw);
      }
    }

    const keyTerms = Array.from(termFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([lower]) => displayForm.get(lower));

    const topTermSet = new Set(keyTerms.map((t) => t.toLocaleLowerCase(locale)));

    // 3. Extractive summary sentences
    const candidateSentences = sentenceMap.size
      ? Array.from(sentenceMap.entries()).map(([idx, words]) => ({ idx, text: words.join(' ').trim() }))
      : rawText
          .split(/(?<=[.!?…])\s+/)
          .map((s, idx) => ({ idx, text: s.trim() }));

    const validSentences = candidateSentences.filter(
      (s) => s.text.length >= 35 && s.text.length <= 280 && !/^(Sayfa|Slayt|Page|Slide)\s+\d+$/i.test(s.text)
    );

    const scoredSentences = validSentences.map((s) => {
      const words = s.text.toLocaleLowerCase(locale).match(/[a-zçğıöşüa-z0-9'-]+/gi) || [];
      let score = 0;
      for (const w of words) {
        if (topTermSet.has(w)) score += 2;
      }
      if (/\d/.test(s.text)) score += 1.5;
      if (s.idx === 0) score += 1.2;
      score = score / Math.max(4, Math.sqrt(words.length));
      return { ...s, score };
    });

    const summarySentences = scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .sort((a, b) => a.idx - b.idx)
      .map((s) => s.text);

    const allSentences = validSentences.map((s) => s.text);

    return {
      keyTerms,
      numbers,
      summarySentences,
      allSentences,
      language: activeLang
    };
  }

  function buildLocalRecallQuestions(hints, lang) {
    const sentences = hints.allSentences && hints.allSentences.length ? hints.allSentences : hints.summarySentences;
    const questions = [];
    const findSentenceWith = (needle, avoidSentence) => {
      if (!needle) return null;
      const lowerNeedle = needle.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US');
      return (
        sentences.find((s) => s !== avoidSentence && s.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US').includes(lowerNeedle)) ||
        sentences.find((s) => s.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-US').includes(lowerNeedle)) ||
        null
      );
    };

    if (hints.numbers && hints.numbers.length) {
      const num = hints.numbers[0];
      const answer = findSentenceWith(num) || sentences[0] || '';
      if (answer) {
        questions.push({
          q:
            lang === 'en'
              ? `What does "${num}" refer to in the passage?`
              : `Metinde geçen "${num}" değeri veya ifadesi ne ile ilgilidir?`,
          a: answer
        });
      }
    }

    for (let i = 0; i < (hints.keyTerms || []).length && questions.length < 2; i++) {
      const term = hints.keyTerms[i];
      const prevAnswer = questions[0] ? questions[0].a : '';
      const answer = findSentenceWith(term, prevAnswer) || hints.summarySentences[questions.length] || sentences[0] || '';
      if (!answer) continue;
      questions.push({
        q:
          lang === 'en'
            ? `What key point does the passage make about "${term}"?`
            : `Metinde "${term}" kavramı hakkında hangi temel bilgi verilmektedir?`,
        a: answer
      });
    }

    if (questions.length < 2 && hints.summarySentences && hints.summarySentences.length) {
      const fallbackAnswer = hints.summarySentences[hints.summarySentences.length - 1];
      questions.push({
        q:
          lang === 'en'
            ? 'How would you summarize the core takeaway of this text in one sentence?'
            : 'Bu metnin ana fikrini tek cümlede nasıl özetlersiniz?',
        a: fallbackAnswer
      });
    }

    return questions.slice(0, 2);
  }

  /**
   * Generates a 3-bullet summary + 2 comprehension questions.
   * Uses configured BYOK AI settings when available, or falls back cleanly to deterministic
   * local extractive summarization (key sentences, numbers, key terms).
   */
  async function generateRecallSummary(textOrTokens, aiSettings) {
    const { rawText } = normalizeInputToPlainText(textOrTokens);
    const resolvedSettings = aiSettings === undefined ? loadAISettings() : (aiSettings || {});
    const requestedLang = resolvedSettings.language || resolvedSettings.lang || 'auto';
    const localHints = extractLocalRecallHints(textOrTokens, requestedLang);
    const lang = localHints.language || 'tr';

    const localResult = {
      source: 'local',
      language: lang,
      summaryBullets: localHints.summarySentences.slice(0, 3),
      recallQuestions: buildLocalRecallQuestions(localHints, lang),
      keyTerms: localHints.keyTerms,
      numbers: localHints.numbers,
      summarySentences: localHints.summarySentences
    };

    if (!rawText) {
      return localResult;
    }

    if (!hasConfiguredAI(resolvedSettings)) {
      return localResult;
    }

    try {
      const aiData = await summarizeTextWithAI(rawText, lang, resolvedSettings);
      const summaryBullets =
        aiData.summaryBullets && aiData.summaryBullets.length
          ? aiData.summaryBullets.slice(0, 3)
          : localResult.summaryBullets;
      const recallQuestions =
        aiData.recallQuestions && aiData.recallQuestions.length
          ? aiData.recallQuestions.slice(0, 2)
          : localResult.recallQuestions;

      return {
        source: 'ai',
        language: aiData.language || lang,
        summaryBullets,
        recallQuestions,
        keyTerms: localHints.keyTerms,
        numbers: localHints.numbers,
        summarySentences: summaryBullets
      };
    } catch (err) {
      return {
        ...localResult,
        source: 'local-fallback',
        error: err && err.message ? err.message : 'AI özetleme başarısız oldu, yerel özet kullanıldı.'
      };
    }
  }

  global.HizliOkuOCR = {
    PROVIDER_DEFAULTS,
    AI_SETTINGS_KEY,
    loadAISettings,
    saveAISettings,
    clearAISettings,
    hasConfiguredAI,
    extractWithTesseract,
    terminateOcrWorker,
    extractWithAIVision,
    summarizeTextWithAI,
    extractLocalRecallHints,
    generateRecallSummary
  };
})(window);
