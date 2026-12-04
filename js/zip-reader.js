/**
 * Lightweight ZIP archive reader with JSZip primary support and
 * pure-browser DecompressionStream('deflate-raw') fallback for offline DOCX/EPUB parsing.
 */
(function (global) {
  'use strict';

  async function inflateRaw(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Tarayıcı DecompressionStream desteklemiyor ve JSZip yüklenemedi.');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const response = new Response(ds.readable);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  function findEndOfCentralDirectory(bytes) {
    // EOCD signature: 0x06054b50
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOffset; i--) {
      if (
        bytes[i] === 0x50 &&
        bytes[i + 1] === 0x4b &&
        bytes[i + 2] === 0x05 &&
        bytes[i + 3] === 0x06
      ) {
        return i;
      }
    }
    return -1;
  }

  async function readZipFallback(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const view = new DataView(arrayBuffer);
    const eocdOffset = findEndOfCentralDirectory(bytes);
    if (eocdOffset < 0) {
      throw new Error('Geçersiz ZIP/DOCX/EPUB arşivi.');
    }

    const totalEntries = view.getUint16(eocdOffset + 10, true);
    const centralDirOffset = view.getUint32(eocdOffset + 16, true);
    const decoder = new TextDecoder('utf-8');

    const entries = new Map();
    let ptr = centralDirOffset;

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const method = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);

      const fileName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      if (fileName.endsWith('/')) continue;

      entries.set(fileName, {
        name: fileName,
        method,
        compressedSize,
        localHeaderOffset,
        async getBytes() {
          const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
          const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
          const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
          const slice = bytes.subarray(dataStart, dataStart + compressedSize);
          if (method === 0) return slice;
          if (method === 8) return inflateRaw(slice);
          throw new Error(`Desteklenmeyen ZIP sıkıştırma yöntemi: ${method}`);
        },
        async getText() {
          const raw = await this.getBytes();
          return new TextDecoder('utf-8').decode(raw);
        }
      });
    }

    return {
      getEntry(path) {
        const clean = path.replace(/^\/+/, '');
        if (entries.has(clean)) return entries.get(clean);
        const lower = clean.toLocaleLowerCase('en-US');
        for (const [k, v] of entries.entries()) {
          if (k.toLocaleLowerCase('en-US') === lower) return v;
        }
        return null;
      },
      listNames() {
        return Array.from(entries.keys());
      }
    };
  }

  async function openZipArchive(arrayBuffer) {
    if (global.JSZip) {
      const zip = await global.JSZip.loadAsync(arrayBuffer);
      return {
        getEntry(path) {
          const clean = path.replace(/^\/+/, '');
          let file = zip.file(clean);
          if (!file) {
            const lower = clean.toLocaleLowerCase('en-US');
            const matchKey = Object.keys(zip.files).find(
              (k) => !zip.files[k].dir && k.toLocaleLowerCase('en-US') === lower
            );
            if (matchKey) file = zip.file(matchKey);
          }
          if (!file) return null;
          return {
            name: file.name,
            getBytes: () => file.async('uint8array'),
            getText: () => file.async('string')
          };
        },
        listNames() {
          return Object.keys(zip.files).filter((k) => !zip.files[k].dir);
        }
      };
    }
    return readZipFallback(arrayBuffer);
  }

  global.HizliOkuZip = { openZipArchive };
})(window);
