import type { Analysis } from "./schema";
import { toResult } from "./score";

/** A fixed, fictional example so visitors can see a report without uploading anything. */
const demo: Analysis = {
  profile_label: "Backend geliştirici · junior · Python/FastAPI",
  summary:
    "Python ve API tarafı ilanla güçlü biçimde örtüşüyor. Docker ve PostgreSQL deneyimi CV'de görünmüyor; bu ilan için en önemli açık bu.",
  requirements: [
    { requirement: "Python ile backend geliştirme", importance: "zorunlu", status: "var", evidence: "FastAPI ile canlıda çalışan iki servis geliştirdi" },
    { requirement: "REST API tasarımı", importance: "zorunlu", status: "var", evidence: "mobil uygulama için REST ve WebSocket uçları" },
    { requirement: "PostgreSQL", importance: "zorunlu", status: "kısmen", evidence: "Oracle ile çalışmış; PostgreSQL adı geçmiyor" },
    { requirement: "Docker", importance: "zorunlu", status: "yok", evidence: "CV'de geçmiyor" },
    { requirement: "Birim ve entegrasyon testi", importance: "tercih", status: "var", evidence: "~30 test senaryosu, 15 hata raporu (3'ü kritik)" },
    { requirement: "İngilizce teknik dokümantasyon", importance: "tercih", status: "kısmen", evidence: "proje dokümanları İngilizce; seviye belirtilmemiş" },
    { requirement: "Bulut deneyimi (AWS/GCP)", importance: "tercih", status: "yok", evidence: "CV'de geçmiyor" },
  ],
  next_steps: [
    "Projelerde kullandığınız veritabanını açıkça yazın; Oracle deneyimi ilişkisel veritabanı bilgisinin kanıtı.",
    "Bir projenizi Docker ile paketleyip README'ye tek komutluk kurulum ekleyin.",
    "Test deneyiminizi sayılarla, iş deneyimi altında öne çıkarın.",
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

export const DEMO_RESULT = toResult(demo);
