/**
 * Local Storage & IndexedDB Persistence (v2)
 * Saves user preferences, AI Vision BYOK config, and uploaded documents with progress & bookmarks.
 */
(function (global) {
  'use strict';

  const SETTINGS_KEY = 'hizlioku_settings_v2';
  const LEGACY_SETTINGS_KEY = 'hizlioku_settings_v1';
  const AI_CONFIG_KEY = 'hizlioku_ai_config_v2';
  const DB_NAME = 'HizliOkuDB';
  const DB_VERSION = 1;
  const STORE_DOCS = 'documents';

  function loadSettings(defaults) {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) return { ...defaults, ...JSON.parse(raw) };
      const legacyRaw = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (legacyRaw) {
        const legacy = JSON.parse(legacyRaw);
        return { ...defaults, ...legacy };
      }
      return { ...defaults };
    } catch (_) {
      return { ...defaults };
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function loadAIConfig(defaults) {
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      if (!raw) return { ...defaults };
      return { ...defaults, ...JSON.parse(raw) };
    } catch (_) {
      return { ...defaults };
    }
  }

  function saveAIConfig(config) {
    try {
      localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(config));
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      if (!global.indexedDB) {
        reject(new Error('IndexedDB desteklenmiyor'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_DOCS)) {
          db.createObjectStore(STORE_DOCS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveDocumentRecord(record) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_DOCS, 'readwrite');
        tx.objectStore(STORE_DOCS).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      return false;
    }
  }

  async function listDocumentRecords() {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_DOCS, 'readonly');
        const req = tx.objectStore(STORE_DOCS).getAll();
        req.onsuccess = () => {
          const list = (req.result || []).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
          resolve(list);
        };
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  }

  async function getDocumentRecord(id) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_DOCS, 'readonly');
        const req = tx.objectStore(STORE_DOCS).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function deleteDocumentRecord(id) {
    try {
      const db = await openDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_DOCS, 'readwrite');
        tx.objectStore(STORE_DOCS).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      return false;
    }
  }

  global.HizliOkuStorage = {
    loadSettings,
    saveSettings,
    loadAIConfig,
    saveAIConfig,
    saveDocumentRecord,
    listDocumentRecords,
    getDocumentRecord,
    deleteDocumentRecord
  };
})(window);
