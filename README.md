# uyum

**CV ile iş ilanı arasındaki uyumu ölçen küçük bir web uygulaması.** İki tarafa da hizmet eder:

| | İş arayan | İşveren |
|---|---|---|
| Girdi | 1 CV (PDF ya da metin) + ilan | İlan + en fazla 10 CV (PDF) |
| Çıktı | Uyum puanı, eşleşen ve eksik beceriler, CV'yi güçlendirmek için **dürüst** öneriler | Adsız, gerekçeli aday sıralaması ve mülakatta sorulacak sorular |

Agent4HR'de (4 pilot şirket, ~600 CV) öğrendiklerimin sade, sıfırdan yazılmış bir sürümü.

## İlkeler

- **CV saklanmaz.** Dosya yalnızca isteğin belleğinde yaşar; veritabanı yok, kayıt yok.
- **Adil değerlendirme.** Model ad, yaş, cinsiyet, fotoğraf, uyruk gibi bilgileri yok sayar ve çıktıya yazmaz; işveren listesinde adaylar adsız etiketle görünür.
- **Karar insanda.** İşveren modunda "işe al / alma" hükmü yok; sadece gerekçe ve doğrulama soruları.
- **Uydurma yok.** Aday önerileri yalnızca CV'deki bilgiyi daha iyi ifade etmeyi ya da eksik beceriyi öğrenmeyi önerir; deneyim uydurmayı veya gizli anahtar kelimeyi asla önermez.

## Nasıl çalışır

```
tarayıcı ──(PDF + ilan, multipart)──▶ /api/analyze ──▶ Claude (PDF'i doğrudan okur)
                                         │                    │
                                   doğrulama, hız sınırı     yapılandırılmış JSON (Zod şeması)
                                         ◀────────────────────┘
```

- **Next.js (App Router)** — arayüz ve API tek projede, Vercel'e doğrudan yüklenir.
- **Claude API** — PDF, `document` bloğu olarak gönderilir; ayrı bir PDF ayrıştırıcıya gerek yok. Yanıt `output_config.format` ile Zod şemasına (`lib/schema.ts`) bağlıdır, yani her zaman aynı alanlar gelir.
- **İşveren modu** her CV için ayrı istek atar; böylece her istek sunucusuz fonksiyonun süre sınırının çok altında kalır.
- **Hız sınırı** IP başına saatlik (varsayılan 20). Bellek içi olduğu için sunucusuz ortamda "en iyi çaba"dır; kesin sınır için Upstash Redis gibi paylaşılan bir depo gerekir.

## Çalıştırma

```bash
npm install
cp .env.example .env.local   # ANTHROPIC_API_KEY değerini girin
npm run dev                  # http://localhost:3000
npm test                     # doğrulama ve hız sınırı testleri
```

### Vercel'e yükleme

1. Repoyu Vercel'e bağlayın (Framework: Next.js, ayar gerekmez).
2. Project Settings → Environment Variables: `ANTHROPIC_API_KEY` (zorunlu), isteğe bağlı `ANTHROPIC_MODEL`, `RATE_LIMIT_PER_HOUR`.
3. Not: Vercel'in ücretsiz Hobby planı ticari olmayan kullanım içindir; ücret almaya başlarsanız Pro plana geçin.

## Maliyet

Her analiz tek bir API çağrısıdır (CV + ilan girdisi, kısa JSON çıktısı). Varsayılan model `claude-opus-5-5`; `ANTHROPIC_MODEL` ile değiştirilebilir. Güncel fiyatlar: [Claude fiyatlandırması](https://www.anthropic.com/pricing).

## Sınırlar

- Taranmış (görüntü) PDF'lerde sonuç daha zayıf olabilir.
- Puan bir ön değerlendirmedir; aynı CV için küçük farklar görülebilir.
- Yapay zekâ hata yapabilir; sonuçlar karar yerine geçmez.

## Lisans

MIT
