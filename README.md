<div align="center">

# uyum

**İlanın istediği ile CV'nin anlattığı nerede buluşuyor?**

İş ilanını tek tek şartlarına ayırır, her şartı CV'de kanıtıyla arar ve puanı bu tablodan hesaplar.<br>
Hem iş arayan hem işe alan için. CV'ler hiçbir yere kaydedilmez.

[![ci](https://github.com/emrtunali/uyum/actions/workflows/ci.yml/badge.svg)](https://github.com/emrtunali/uyum/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-1c1b19)
![Claude](https://img.shields.io/badge/Claude-API-c8452c)
![License](https://img.shields.io/badge/license-MIT-2f6b4f)

<img src="docs/hero.png" alt="uyum ana ekranı: solda ilan, sağda CV için iki kâğıt" width="100%">

</div>

---

## Neden?

Bir ilana yüzlerce başvuru gelir. İşe alımcı her CV'ye birkaç saniye bakar; aday ise neden elendiğini hiç öğrenmez. Piyasadaki "CV puanlayıcılar" genelde tek bir sayı verir: **72/100.** Ama hangi şart yüzünden 72? Hangi satır eksik? Sayı nereden geldi?

uyum bu sorulara cevap vermek için yazıldı. Bir yapay zekâdan puan istemek yerine ona daha dürüst bir iş veriyor: **ilanı şart şart oku, her şartın CV'deki kanıtını göster.** Puanı da modele bırakmıyor; tablodan, herkesin kontrol edebileceği açık bir formülle hesaplıyor.

Daha önce kurduğum Agent4HR'de (4 pilot şirket, ~600 CV) gördüğüm en büyük eksik buydu: insanlar sonuca değil, **gerekçeye** güveniyor.

## Ne gösteriyor?

<img src="docs/report.png" alt="Uyum raporu: Venn şemasında 59 puan, altında şart şart kanıt tablosu" width="100%">

- **İki kâğıdın kesişimi.** Logo da puan da aynı şey: ilan ve CV ne kadar örtüşüyorsa daireler o kadar iç içe geçiyor.
- **Şart defteri.** Her satır bir şart: ● var, ◐ kısmen, ○ yok. Yanında CV'den kısa bir alıntı ya da açıkça "CV'de geçmiyor".
- **Açık formül.** Zorunlu şart 2, tercih 1 ağırlığında; "var" tam, "kısmen" yarım puan alır. Zorunlu bir şart eksikse sonuç asla "güçlü" çıkmaz.
- **Dürüst öneri.** Aday tarafında öneriler yalnızca CV'de zaten olanı daha görünür yazmayı ya da eksik beceriyi öğrenmeyi söyler. Deneyim uydurmak, gizli anahtar kelime eklemek gibi kısa yollar asla önerilmez.

### İşe alan için

En fazla 10 CV'yi aynı ilana göre sıralar. Her aday aynı şart listesiyle ölçülür ve listede **adsız** görünür ("Backend geliştirici · junior · Python/FastAPI"). Satırın sonundaki küçük kareler o adayın şart şart durumunu gösterir; tıklayınca gerekçe ve mülakatta sorulacak sorular açılır.

İsim, yaş, cinsiyet, fotoğraf, uyruk gibi bilgiler değerlendirmeye katılmaz ve hiçbir çıktıda yer almaz. "İşe al" ya da "alma" hükmü yoktur; karar insana aittir.

> Ana sayfadaki **örnek raporu gör** bağlantısı (ya da `/?ornek`) hiçbir şey yüklemeden kurgusal bir raporu açar.

## Nasıl çalışıyor?

```
 tarayıcı ── PDF + ilan ──▶  /api/analyze  ──▶  Claude
                              │  doğrulama        │  PDF'i doğrudan okur,
                              │  hız sınırı       │  şart tablosunu Zod şemasına uygun JSON olarak döner
                              ▼                   │
                         lib/score.ts  ◀──────────┘
                         puan ve hüküm burada, deterministik olarak hesaplanır
```

| Parça | Ne yapıyor |
|---|---|
| `lib/prompt.ts` | Şart çıkarma, kanıt arama, adalet ve dürüstlük kuralları |
| `lib/schema.ts` | Modelin döndürmek zorunda olduğu yapı (`requirements[]`, `evidence`, …) |
| `lib/score.ts` | Ağırlıklı puan ve "zorunlu eksikse güçlü olamaz" kuralı |
| `app/marks.tsx` | Venn işareti, durum simgeleri ve aday şeridi (hepsi el yapımı SVG) |

Birkaç tasarım kararı:

- **PDF ayrıştırıcı yok.** PDF, Claude'a doğrudan `document` olarak gidiyor; tablo, iki sütunlu düzen gibi CV'lerde sık görülen yapılar bozulmadan okunuyor.
- **Veritabanı yok.** Dosya yalnızca isteğin belleğinde yaşıyor.
- **İşveren modunda her CV ayrı istek.** Böylece her çağrı sunucusuz fonksiyonun süre sınırının çok altında kalıyor ve bir CV'deki hata diğerlerini etkilemiyor.

## Çalıştırın

```bash
npm install
cp .env.example .env.local     # ANTHROPIC_API_KEY değerini yazın
npm run dev                    # http://localhost:3000
```

```bash
npm test                       # puanlama ve doğrulama testleri
```

**Vercel'e yüklemek** için repoyu bağlamanız ve `ANTHROPIC_API_KEY` ortam değişkenini eklemeniz yeterli. İsteğe bağlı: `ANTHROPIC_MODEL` (varsayılan `claude-opus-5-5`) ve `RATE_LIMIT_PER_HOUR` (varsayılan 20). Vercel'in ücretsiz Hobby planı ticari olmayan kullanım içindir.

## Sınırlar

- Taranmış (fotoğraf) PDF'lerde kanıt bulmak zorlaşır.
- Şartların nasıl bölündüğü ilandan ilana değişebilir; aynı CV için birkaç puanlık fark görülebilir.
- Hız sınırı bellek içinde tutulur; sunucusuz ortamda kesin değil, caydırıcıdır.
- Yapay zekâ hata yapabilir. uyum bir ön değerlendirmedir, karar aracı değildir.

## Lisans

MIT
