# HızlıOku — Türkçe RSVP + ORP Hızlı Okuma Uygulaması

Shared Gemini teknik şartnamesi temel alınarak geliştirilen, **PDF, DOCX, EPUB, TXT ve MD** dosyalarını ekran üzerinde Türkçe dil kurallarına uygun şekilde hızla okumanızı sağlayan masaüstü-hazır web uygulaması.

## Özellikler
- **Çoklu Format Desteği**: `.pdf`, `.docx`, `.epub`, `.txt`, `.md` dosyalarını sürükle-bırak ile anında yükleyin.
- **Türkçe Motoru**:
  - `Windows-1254` / `ISO-8859-9` / `UTF-8` karakter algılama ve `NFC` normalizasyonu
  - Satır sonu tire birleştirme (`bilgi-\nsayar` → `bilgisayar`, `İstanbul-\nAnkara` korunur)
  - Türkçe kök odaklı ORP (Optimal Tanıma Noktası) ve kesme işareti (`'`) koruması
  - 13 harften uzun kelimeler için Türkçe hece bölme
  - Akıllı duraklama (`noktalama`, `kelime uzunluğu`, `sayı/tarih`, `özel isim`) ve 10 kelimelik ısınma rampası
- **Canlı Konum Takibi (`📍 Dosyadaki Konumum`)**:
  - Okuduğunuz cümleyi ve aktif kelimeyi canlı vurgulayan metin penceresi (istediğiniz kelimeye tıklayıp atlayın)
  - EPUB / Markdown / DOCX / PDF **Bölümler (İçindekiler)** ağacı
  - **Yer İmleri** ve sürüklenebilir zaman çubuğu + kalan süre tahmini (`⏱`)
  - Tarayıcı içi yerel kütüphane (`IndexedDB`) ile kaldığınız kelimeyi otomatik hatırlar
- **Yazı Tipi & Renk Stüdyosu (`🎨 Yazı Tipi & Renk`)**:
  - Hızlı okuma ve göz konforu için seçilmiş yazı tipleri: *Atkinson Hyperlegible, Lexend, Inter, Literata, Merriweather, JetBrains Mono, OpenDyslexic, Sistem (Segoe UI)*
  - Yazı boyutu (`28px–96px`) ve ORP odak kılavuzu kontrolü
  - Hazır okuma temaları + **Yazı Arka Planı, Yazı Rengi, ORP Odak Harfi Rengi ve Kılavuz Rengi** için sınırsız renk seçici

## Başlatma
1. **Önerilen**: `baslat.bat` dosyasına çift tıklayın (Windows PowerShell ile yerel sunucuyu `http://localhost:8765` adresinde açar).
2. **Alternatif**: `index.html` dosyasını doğrudan tarayıcınızda açın.
