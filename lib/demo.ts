import type { Analysis } from "./schema";
import { toResult } from "./score";
import { marketFor, type AnalysisRecord } from "./market.ts";

/** A fixed, fictional example so visitors can see a report without uploading anything. */
const demo: Analysis = {
  profile_label: "Backend geliştirici · junior · Python/FastAPI",
  role_family: "Backend",
  level: "junior",
  headline: "Python ve API tarafın bu ilan için fazlasıyla yeterli; seni geride bırakan tek şey Docker.",
  requirements: [
    { requirement: "Python ile backend geliştirme", skill: "Python", importance: "zorunlu", status: "var", evidence: "FastAPI ile canlıda çalışan iki servis" },
    { requirement: "REST API tasarımı", skill: "REST API", importance: "zorunlu", status: "var", evidence: "mobil uygulama için REST ve WebSocket uçları" },
    { requirement: "PostgreSQL", skill: "PostgreSQL", importance: "zorunlu", status: "kısmen", evidence: "Oracle ile çalışmış; PostgreSQL adı geçmiyor" },
    { requirement: "Docker", skill: "Docker", importance: "zorunlu", status: "yok", evidence: "CV'de geçmiyor" },
    { requirement: "Birim ve entegrasyon testi", skill: "Test yazma", importance: "tercih", status: "var", evidence: "~30 test senaryosu, 15 hata raporu (3'ü kritik)" },
    { requirement: "İngilizce teknik dokümantasyon", skill: "İngilizce", importance: "tercih", status: "kısmen", evidence: "proje dokümanları İngilizce; seviye yazmıyor" },
    { requirement: "Bulut deneyimi (AWS/GCP)", skill: "Bulut", importance: "tercih", status: "yok", evidence: "CV'de geçmiyor" },
  ],
  top_move: {
    title: "FastAPI projeni Docker'la paketle",
    why: "İlandaki tek eksik zorunlu şart bu; bir hafta sonunda 'yok' satırı 'var'a döner ve puanın 59'dan 77'ye çıkar.",
  },
  quick_wins: [
    { skill: "Docker", effort: "1 hafta", how: "Mevcut FastAPI servisine Dockerfile ve docker-compose ekle, README'ye tek komutluk kurulum yaz." },
    { skill: "PostgreSQL", effort: "1 hafta", how: "Aynı projede veritabanını PostgreSQL'e taşı; Oracle deneyimin bu geçişi kolaylaştırır." },
    { skill: "İngilizce seviyesi", effort: "1 gün", how: "CV'ye seviyeni açıkça yaz; varsa bir sınav sonucunu ekle." },
  ],
  likely_questions: [
    { question: "Bir servisi canlıya nasıl çıkarıyorsun?", why: "Docker satırı boş; dağıtım sürecini merak edecekler.", hint: "Adım adım anlat; elle yaptığın kısımları saklamadan, neyi otomatikleştirmek istediğini söyle." },
    { question: "Oracle ile PostgreSQL arasında ne fark gördün?", why: "PostgreSQL yerine Oracle deneyimin var.", hint: "İlişkisel modelin ortak olduğunu, farkların nerede çıktığını (tipler, sorgu planı) bildiğini göster." },
    { question: "Bulduğun 3 kritik hatadan birini anlatır mısın?", why: "Test deneyimin güçlü yanın; derinliğini görmek isteyecekler.", hint: "Hatayı nasıl yakaladığını, etkisini ve tekrar olmaması için ne yapıldığını anlat." },
  ],
  posting_signals: [
    "Docker hem şartlarda hem sorumluluklarda geçiyor; ekip konteyner ağırlıklı çalışıyor.",
    "Başlık junior ama bulut deneyimi istiyor; bu bir eleme sebebi değil, büyüme alanı olarak okunmalı.",
  ],
};

export const DEMO_JOB = `Junior Backend Developer

Aranan nitelikler
• Python ile backend geliştirme deneyimi
• REST API tasarımı
• PostgreSQL
• Docker

Tercih sebepleri
• Birim ve entegrasyon testi yazma deneyimi
• İngilizce teknik dokümantasyon okuyabilme
• AWS veya GCP deneyimi`;

/** Fictional peers for the example report, so the comparison section has something to show. */
function demoPeers(): AnalysisRecord[] {
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const has = (p: number): "var" | "kısmen" | "yok" => (rnd() < p ? "var" : rnd() < 0.3 ? "kısmen" : "yok");
  return Array.from({ length: 64 }, () => {
    const reqs = [
      { skill: "Python", importance: "zorunlu" as const, status: has(0.85) },
      { skill: "REST API", importance: "zorunlu" as const, status: has(0.8) },
      { skill: "Docker", importance: "zorunlu" as const, status: has(0.72) },
      { skill: "PostgreSQL", importance: "zorunlu" as const, status: has(0.55) },
      { skill: "Test yazma", importance: "tercih" as const, status: has(0.25) },
      { skill: "İngilizce", importance: "tercih" as const, status: has(0.6) },
      { skill: "Bulut", importance: "tercih" as const, status: has(0.2) },
    ].filter(() => rnd() < 0.9);
    const score = Math.round(30 + rnd() * 45 + rnd() * 20);
    return { role_family: "Backend" as const, level: "junior" as const, score, reqs };
  });
}

const base = toResult(demo);
export const DEMO_RESULT = { ...base, market: marketFor("Backend", base.score, base.requirements, demoPeers()) };
