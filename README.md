<div align="center">

# uyum

**Bu ilan seni istiyor mu?**

İlanı şart şart okur, her şartı CV'nde kanıtıyla arar.<br>
Sonra sana tek bir şey söyler: **en hızlı neyi kapatırsan puanın en çok yükselir.**

[![ci](https://github.com/emrtunali/uyum/actions/workflows/ci.yml/badge.svg)](https://github.com/emrtunali/uyum/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-121212)
![Claude](https://img.shields.io/badge/Claude-API-2747f5)
![License](https://img.shields.io/badge/license-MIT-6b6b66)

<img src="docs/hero.png" alt="uyum ana ekranı: 'Bu ilan seni istiyor mu?' sorusu ve ilan kutusu" width="100%">

</div>

---

## Bir sayı yetmez

Piyasadaki CV puanlayıcıların çoğu tek bir sayı verir: **72/100.** Peki sonra? Hangi şart yüzünden 72? Neyi düzeltirsen 85 olur? Bir hafta mı sürer, bir yıl mı?

uyum bu sorularla başladı. Sana bir not vermiyor, **bir sonraki adımını** veriyor.

Agent4HR'de (4 pilot şirket, ~600 CV) gördüğüm şuydu: insanlar sonuca değil, gerekçeye güveniyor. uyum'daki her cümle CV'deki bir satıra, her puan herkesin kontrol edebileceği bir formüle dayanıyor.

## Rapor ne söylüyor?

<img src="docs/report.png" alt="Örnek rapor: 59 puan, 'FastAPI projeni Docker'la paketle' önerisi, puanı yükseltecek şartlar, kısa sürede kapanabilecek açıklar ve mülakat soruları" width="100%">

Rapor yukarıdan aşağı, en önemliden ayrıntıya doğru okunur:

| | |
|---|---|
| **Tek cümle** | Bir arkadaşının söyleyeceği gibi: en güçlü yanın ve seni geride bırakan şey. |
| **Yapacağın tek şey** | Bu ilan için en değerli hamle. Bir liste değil, tek bir şey. |
| **Puanını en çok yükseltecek şartlar** | "Docker'ı kapatırsan 59 → 77." Bu sayıları yapay zekâ tahmin etmiyor; formül her eksik şart için ayrıca hesaplıyor. |
| **Kısa sürede kapatabileceklerin** | Bir gün, bir hafta ya da bir ay. Yıllar alacak bir deneyim buraya hiç girmez. |
| **Mülakatta seni bekleyen sorular** | CV'ndeki boşluklardan doğacak sorular ve iyi bir cevabın neyi göstermesi gerektiği. Ezber cevap yok. |
| **Şart şart** | ● var, ◐ kısmen, ○ yok. Her satırın yanında CV'den kanıt ya da açıkça "CV'de geçmiyor". |
| **İlanın satır arası** | "Başlık junior ama 3 yıl istiyor", "Docker üç kez geçiyor, asıl ihtiyaç bu" gibi gözlemler. |

Logo ile puan aynı çizim: siyah daire ilan, mavi daire sen. Uyum arttıkça daireler iç içe geçiyor; analiz sürerken de birbirine doğru yaklaşıyor.

### Dürüstlük kuralları

- Öneriler yalnızca iki şey söyleyebilir: CV'nde zaten olanı daha görünür yaz ya da eksik beceriyi gerçekten öğren. Deneyim uydurmak, abartmak, gizli anahtar kelime eklemek asla önerilmez.
- Puanı model değil kod hesaplar. Zorunlu şart 2, tercih 1 ağırlığında; "var" tam, "kısmen" yarım puan alır. Zorunlu bir şart eksikse sonuç "güçlü" çıkamaz.
- uyum iş ya da dönüş garantisi vermez. Bir ön değerlendirmedir.

### İşe alan için

Sağ üstteki **İşe alım mı yapıyorsun?** bağlantısı aynı motoru tersine çevirir. En fazla 10 CV aynı ilana göre sıralanır. Her aday **adsız** görünür ("Backend geliştirici · junior · Python/FastAPI"), satır sonundaki noktalar şart şart durumunu gösterir. Tıklayınca görüşmede odaklanılacak konu, doğrulama soruları ve işe başladıktan sonra kapanabilecek açıklar açılır.

İsim, yaş, cinsiyet, fotoğraf ve uyruk değerlendirmeye katılmaz, hiçbir çıktıda yer almaz. "İşe al" ya da "alma" hükmü yoktur.

> **Önce bir örnek görmek istiyorum** bağlantısı (ya da `/?ornek`) hiçbir şey yüklemeden kurgusal bir raporu açar.

## Nasıl çalışıyor?

```
 tarayıcı ── PDF + ilan ──▶  /api/analyze  ──▶  Claude
                              │  doğrulama        │  PDF'i doğrudan okur; şartları, kanıtları
                              │  hız sınırı       │  ve içgörüleri Zod şemasına uygun JSON döner
                              ▼                   │
                         lib/score.ts  ◀──────────┘
                         puan, hüküm ve "şu şart kapanırsa" projeksiyonu
                         burada, deterministik olarak hesaplanır
```

| Parça | Ne yapıyor |
|---|---|
| `lib/prompt.ts` | Şart çıkarma, kanıt arama, içgörü, adalet ve dürüstlük kuralları |
| `lib/schema.ts` | Modelin döndürmek zorunda olduğu yapı (`requirements`, `top_move`, `quick_wins`, …) |
| `lib/score.ts` | Ağırlıklı puan, hüküm kuralı ve `whatIf`: her eksik şart kapanınca puan ne olur |
| `app/marks.tsx` | İki daire, durum noktaları ve aday şeridi (hepsi el yapımı SVG) |

Birkaç karar:

- **PDF ayrıştırıcı yok.** PDF Claude'a doğrudan `document` olarak gidiyor; iki sütunlu düzenler bozulmadan okunuyor.
- **Veritabanı yok.** CV yalnızca isteğin belleğinde yaşıyor.
- **Tek renk.** Mürekkep siyahı ve kobalt mavisi. Arayüzün geri kalanı boşluk.

## Çalıştır

```bash
npm install
cp .env.example .env.local     # ANTHROPIC_API_KEY değerini yaz
npm run dev                    # http://localhost:3000
```

```bash
npm test                       # puanlama, projeksiyon ve doğrulama testleri
```

**Vercel'e yüklemek** için repoyu bağlayıp `ANTHROPIC_API_KEY` ortam değişkenini eklemen yeterli. İsteğe bağlı: `ANTHROPIC_MODEL` (varsayılan `claude-opus-5-5`) ve `RATE_LIMIT_PER_HOUR` (varsayılan 20).

## Sınırlar

- Taranmış (fotoğraf) PDF'lerde kanıt bulmak zorlaşır.
- Şartların bölünüşü ilandan ilana değişebilir; aynı CV için birkaç puanlık fark görülebilir.
- Süre tahminleri ("1 hafta") kaba bir yön gösterir, söz değildir.
- Hız sınırı bellek içinde tutulur; sunucusuz ortamda kesin değil, caydırıcıdır.

## Lisans

MIT
