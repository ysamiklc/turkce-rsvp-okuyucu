# HızlıOku — Türkçe RSVP + ORP Hızlı Okuma Uygulaması

**PDF, DOCX, EPUB, PPTX, TXT, MD ve görselleri** ekran üzerinde Türkçe ve İngilizce dil kurallarına uygun şekilde hızla okumanızı sağlayan masaüstü-hazır web uygulaması.

## Özellikler

### Hibrit Arayüz ve Odak Modu
- **Tek Satır Üst Bar**: Aktif belge/slayt konum rozeti (`PPTX · Slayt X/Y`), `TR / EN / Auto` dil seçici, okuma modu anahtarı (`Parafoveal RSVP | Chunking 2-3 | Guided Pacer`), Dosya Yükle, Yapıştır ve Odak Modu (`F`) tek satırda yer alır.
- **62 px Sol Dikey İkon Rayı & Açılır Akıllı Çekmece**: `📖 Oku` (çekmeceyi kapatıp sahneye odaklanır), `📍 Konum`, `📊 Slaytlar`, `🤖 AI OCR`, `📚 Kitaplık`, `🎨 Stüdyo` ve `⌨ ?` (Kısayollar) panellerine tek tıkla erişim.
- **Odak Modu (`F`)**: Üst bar ve yan panelleri gizleyerek yalnızca okuma sahnesini ekranda bırakır (`F` veya `Esc` ile çıkılır).

### Çoklu Format Desteği
- **PDF (`.pdf`)**: `pdf.js` tabanlı çok sütunlu X/Y okuma sırası, sayfa üst/alt `%7` tekrarlayan başlık/dipnot temizliği ve sayfa işaretleri.
- **DOCX (`.docx`)**: `word/document.xml` paragraf/başlık ayrıştırma ve `word/footnotes.xml` dipnot desteği.
- **EPUB (`.epub`)**: `container.xml` → `content.opf` spine sırası ve `toc.ncx` bölüm başlıkları.
- **PPTX (`.pptx`)**: `ppt/presentation.xml` üzerinden gerçek slayt sırası, **`Konuşmacı notlarını dahil et`** aç/kapa anahtarı, slayt gezgini ve slayt içi gömülü görsellerin tek tıkla AI OCR'a aktarılması.
- **TXT & Markdown (`.txt`, `.md`, `.markdown`)**: `UTF-8` / `UTF-16` / `Windows-1254` / `ISO-8859-9` karakter algılama, `NFC` normalizasyonu ve satır sonu tire birleştirme (`bilgi-\nsayar` → `bilgisayar`, `İstanbul-\nAnkara` korunur).
- **Görseller (`.png`, `.jpg`, `.jpeg`, `.webp`)**: Sürükle-bırak, dosya seçici veya `Ctrl+V` ile doğrudan panodan AI OCR Görsel-Metin Ajanına aktarım.
- **Metin Yapıştır (`📋 Yapıştır`)**: Herhangi bir metni başlık vererek anında okuma sahnesine yükleme.

### 3 Okuma Modu & Akıcı Geçişler
- **Parafoveal RSVP**: Kelimeleri ORP (Optimal Tanıma Noktası) odağına hizalarken sol ve sağ yanında önceki/sonraki kelimeyi silik parafoveal önizleme olarak gösterir.
- **Chunking (2–3 Kelime)**: Anlam ve noktalama sınırlarını koruyarak 2–3 kelimelik (en fazla ~20 karakter) öbekler halinde sunar; ORP odağı içerik kelimesine yerleşir.
- **Guided Pacer (BeeLine Gradyanlı)**: Paragrafı ortalanmış sahnede gösterip aktif kelimeyi akıcı biçimde vurgular; isteğe bağlı **BeeLine satır renk geçişi** açık ve koyu temalarda satır takibini kolaylaştırır.
- **Geçiş ve Görsel Konfor**: **Soft Crossfade (12 ms)** yumuşak opaklık eğrisi veya **Hard Cut (0 ms)** ani geçiş, **Micro-Breath ISI (10 ms)** kelime sınırı boşluğu (500 WPM'e kadar etkin) ve **Sakin Oynatma** (oynatma sırasında yan panel DOM güncellemelerini susturur).
- **Akıllı Geri Sarma & Gerçek WPM Kalibrasyonu**:
  - `100–1200 WPM` hız aralığı (`250 / 350 / 500 / 650 / 800` hazır adımlar ve `±25 WPM` kontrolü)
  - Ortalama çarpan (`avgMultiplier`) ile normalize edilmiş gerçek WPM kalibrasyonu, **Akıllı Duraklama** (noktalama, kelime uzunluğu, sayı/tarih, özel isim) ve ilk 10 kelimelik **Isınma Rampası**
  - Duraklatmada cümle içinde en fazla **−4 kelime akıllı geri sarma** (`≤8` kelimelik kısa cümlelerde cümle başına döner)

### Çift Dil Desteği (`TR / EN / Auto`)
- **Otomatik veya Manuel Dil Seçimi**: `Auto` modu belge dilini otomatik algılar; istenirse `TR` (`tr-TR`) veya `EN` (`en-US`) seçilebilir ve yerleşik İngilizce örnek makale (`Load EN Sample`) yüklenebilir.
- **Türkçe Motoru**: Kök odaklı ORP, kesme işareti (`'`) koruması ve 13 harften uzun kelimeler için Türkçe heceleme ayrımı (açılıp kapatılabilir).
- **İngilizce Kuralları**: Sık kullanılan İngilizce stopword'lerde `0.78×` hızlandırma, kısaltma koruması (`Dr., Mr., Mrs., Ms., Prof., U.S., U.K., e.g., i.e., vs., etc.` vb. noktalarda hatalı cümle sonu duraklamasını engeller), tireli bileşik kelime / uzun ek-kök (`>18` harf) bölme ve Türkçe heceleme ayrımının İngilizce kelimelere uygulanmaması.

### Dahili AI OCR Görsel-Metin Ajanı & Hatırlatma Özeti
- **Çevrimdışı OCR**: `Tesseract.js v5` (`tur+eng`) ile tarayıcı içinde ücretsiz görselden metin çıkarma, satır sonu tire ve paragraf temizliği.
- **İsteğe Bağlı AI Vision (BYOK)**: Kendi anahtarınızla **Google Gemini Vision**, **OpenAI Vision**, **OpenRouter Vision**, **Groq Vision**, yerel **Ollama (`http://localhost:11434/v1`)** veya özel OpenAI-uyumlu uç nokta üzerinden temiz metin + 3 maddelik hızlı özet ve kavrama soruları (ayarlar yalnızca tarayıcı `localStorage` içinde saklanır).
- **Okuma Sonrası Hatırlatma Özeti Kartı (`🧠 Özet`)**: Okuma sonunda otomatik açılan (veya `Özet` düğmesiyle açılabilen) kart; çevrimdışı olarak anahtar terimleri, sayıları/ölçümleri, 3 maddelik çıkarımsal özeti ve 2 kavrama sorusunu üretir; AI yapılandırılmışsa tek tıkla AI özetiyle zenginleştirilebilir.

### Canlı Konum Takibi & Yazı Tipi & Renk Stüdyosu
- **Canlı Konum (`📍 Konum`)**:
  - Aktif cümleyi ve kelimeyi vurgulayan **Metin** penceresi (istediğiniz kelimeye tıklayıp atlayın, `Okurken takip et` seçeneğiyle senkronize kalın)
  - EPUB / Markdown / DOCX / PDF / PPTX **Bölümler (İçindekiler)** ağacı
  - **Yer İmleri** ve sürüklenebilir zaman çubuğu + kalan süre tahmini (`⏱`)
  - Tarayıcı içi yerel kütüphane (`IndexedDB`) ile belgeleri ve kaldığınız kelimeyi otomatik hatırlar
- **Yazı Tipi & Renk Stüdyosu (`🎨 Stüdyo`)**:
  - **8 Yazı Tipi**: *Atkinson Hyperlegible, Lexend, Inter, Literata, Merriweather, JetBrains Mono, OpenDyslexic, Sistem Yazı Tipi (Segoe UI)*
  - Yazı boyutu (`28px–96px`) ve ORP dikey odak kılavuz çizgisi kontrolü
  - **6 Hazır Okuma Teması**: *Gece Odağı, OLED Siyah, Sepya Kâğıt, Gün Işığı, Orman Göz Dostu, Yüksek Kontrast*
  - **4 Özel Renk Seçici**: *Yazı Arka Planı, Yazı Rengi, ORP Odak Harfi Rengi ve Kılavuz Çizgisi Rengi* (`Metin konum paneline de aynı renkleri uygula` desteği ile)

## Başlatma
1. **Önerilen**: `baslat.bat` dosyasına çift tıklayın (Windows PowerShell ile yerel sunucuyu `http://localhost:8765` adresinde açar).
2. **Alternatif**: `index.html` dosyasını doğrudan tarayıcınızda açın.

## Klavye Kısayolları
| Kısayol | İşlev |
| --- | --- |
| `Space` | Başlat / Duraklat (akıllı −4 kelime geri sarma) |
| `←` / `→` | Önceki / Sonraki cümleye geç |
| `↑` / `↓` | Okuma hızını ±25 WPM değiştir |
| `B` | Geçerli konuma yer imi ekle |
| `F` | Tam ekran / Odak modunu aç veya kapat |
| `Ctrl` + `V` | Pano görselini doğrudan AI OCR Ajanına yapıştır |
| `?` | Klavye Kısayolları penceresini aç / kapat |
| `Esc` | Odak modundan, hatırlama kartından veya açık pencereden çık |

## Sürüm Geçmişi
- **v1.1**: Hibrit arayüz (tek satır üst bar, 62 px sol dikey ikon rayı, açılır akıllı çekmece, Odak modu); 3 okuma modu (Parafoveal RSVP, Chunking 2–3, BeeLine gradyanlı Guided Pacer); Soft Crossfade (12 ms), Micro-Breath ISI (10 ms), Sakin Oynatma, −4 kelime akıllı geri sarma ve gerçek WPM kalibrasyonu; `TR / EN / Auto` çift dil motoru (stopword hızlandırma, kısaltma koruması); PPTX sunum gezgini (slayt sırası, konuşmacı notları, slayt görselleri); dahili AI OCR Görsel-Metin Ajanı (Tesseract.js `tur+eng` + Gemini/OpenAI/OpenRouter/Groq/Ollama Vision) ve okuma sonrası Hatırlatma Özeti kartı.
- **v1.0**: İlk sürüm — PDF, DOCX, EPUB, TXT ve MD desteği; Türkçe ORP, hece bölme ve akıllı duraklama motoru; canlı konum takibi, yer imleri ve `IndexedDB` kitaplık; 8 yazı tipi ve özelleştirilebilir tema stüdyosu.
