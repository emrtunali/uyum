"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { BandStats, SalaryKind, Spread } from "@/lib/salary";
import { demoSalaryStats } from "@/lib/demo-salary";
import { CITIES, ROLE_FAMILIES, MIN_GROUP, type RoleFamily } from "@/lib/taxonomy";
import { Circles } from "../marks";

const tl = (n: number) => `${Math.round(n / 1000).toLocaleString("tr-TR")} bin ₺`;
const shown = (s: Spread): s is { n: number; p25: number; median: number; p75: number } => !("hidden" in s);

export default function SalaryPage() {
  return (
    <main className="mx-auto w-full max-w-[860px] px-6 pb-24 pt-8">
      <nav className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Circles size={44} /> uyum
        </Link>
        <Link href="/" className="text-sm text-soft hover:text-ink">CV&apos;ni bir ilanla karşılaştır →</Link>
      </nav>
      <Suspense>
        <Salaries />
      </Suspense>
    </main>
  );
}

function Salaries() {
  const demo = useSearchParams().has("ornek");
  const [role, setRole] = useState<RoleFamily>("Backend");
  const [city, setCity] = useState("");
  const [bands, setBands] = useState<BandStats[] | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    if (demo) {
      Promise.resolve(demoSalaryStats(role, city || undefined)).then((b) => live && setBands(b));
    } else {
      fetch(`/api/salaries?role=${encodeURIComponent(role)}${city ? `&city=${encodeURIComponent(city)}` : ""}`)
        .then((r) => r.json())
        .then((d) => {
          if (!live) return;
          setEnabled(d.enabled !== false);
          setBands(d.bands ?? []);
        })
        .catch(() => live && setBands([]));
    }
    return () => {
      live = false;
    };
  }, [role, city, demo, version]);

  const anything = bands?.some((b) => shown(b.verified) || shown(b.reported) || shown(b.expected));

  return (
    <>
      <header className="pb-12 pt-20 text-center">
        <h1 className="text-balance text-[40px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[56px]">
          Gerçekte ne kazanılıyor,
          <br />
          ne bekleniyor?
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-balance text-lg leading-relaxed text-soft">
          Bordrosuyla doğrulanmış maaşlar, beyan edilenler ve beklentiler, deneyim yılına göre ayrı ayrı.
        </p>
        {demo && (
          <p className="mx-auto mt-6 w-fit rounded-full bg-cobalt-soft px-4 py-1.5 text-sm text-cobalt">
            Örnek veri gösteriliyor: kurgusal, gerçek maaş değil.
          </p>
        )}
      </header>

      <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-2">
        {ROLE_FAMILIES.map((r) => (
          <button key={r} onClick={() => setRole(r)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${r === role ? "bg-ink text-white" : "border border-line bg-white hover:border-soft"}`}>
            {r}
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Şehir"
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-cobalt">
          <option value="">Tüm şehirler</option>
          {CITIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Legend />
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8">
        {!enabled ? (
          <p className="text-soft">Maaş verileri bu kurulumda kapalı (veritabanı tanımlı değil).</p>
        ) : bands === null ? (
          <p className="text-faint">Yükleniyor…</p>
        ) : !anything ? (
          <Empty role={role} />
        ) : (
          <Chart key={`${role}-${city}-${demo}`} bands={bands} />
        )}
      </section>

      {!demo && enabled && <Contribute role={role} onSaved={() => setVersion((v) => v + 1)} />}

      <section className="mt-20 grid gap-8 text-[15px] leading-relaxed text-soft sm:grid-cols-3">
        <p><b className="text-ink">Belgeli</b>, yüklenen bordronun net tutarı, dönemi ve para biriminin yazılan rakamla tutarlı olduğu anlamına gelir. Bordro okunduktan sonra silinir; ad, T.C. no, IBAN okunmaz.</p>
        <p><b className="text-ink">En az {MIN_GROUP} kayıt</b> olmayan gruplar gösterilmez. Az kayıtla hem yanıltıcı sonuç çıkar hem de kişiler tanınabilir hâle gelir.</p>
        <p><b className="text-ink">Çubuklar</b> ortadaki yarıyı gösterir (25. ile 75. yüzdelik), nokta ortancadır. Ortalama yerine ortanca kullanılır; tek bir uçuk rakam tabloyu bozmaz.</p>
      </section>
    </>
  );
}

function Legend() {
  return (
    <div className="hidden items-center gap-5 text-xs text-soft sm:flex">
      <span className="flex items-center gap-2"><i className="block h-2 w-5 rounded-full bg-cobalt" />belgeli</span>
      <span className="flex items-center gap-2"><i className="block h-2 w-5 rounded-full border border-cobalt" />beyan</span>
      <span className="flex items-center gap-2"><i className="block h-0 w-5 border-t-2 border-dashed border-ink" />beklenti</span>
    </div>
  );
}

function Empty({ role }: { role: string }) {
  return (
    <div className="py-10 text-center">
      <p className="text-lg">{role} için henüz yeterli kayıt yok.</p>
      <p className="mt-2 text-soft">İlk katkıyı sen yap ya da nasıl görüneceğine <Link href="/maas?ornek" className="text-cobalt underline underline-offset-4">örnek veriyle</Link> bak.</p>
    </div>
  );
}

function Chart({ bands }: { bands: BandStats[] }) {
  const all = bands.flatMap((b) => [b.verified, b.reported, b.expected].filter(shown).flatMap((s) => [s.p25, s.p75]));
  const hi = Math.max(...all) * 1.22; // room for the labels on the right
  const lo = Math.max(0, Math.min(...all) * 0.85);
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const w = (a: number, b: number) => `${((b - a) / (hi - lo)) * 100}%`;
  const ticks = niceTicks(lo, hi);

  return (
    <div>
      <div className="relative ml-[5.5rem] mr-16 h-5 text-xs text-faint">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: x(t) }}>{Math.round(t / 1000)}b</span>
        ))}
      </div>
      <ul className="mt-2 divide-y divide-line">
        {bands.map((b, i) => (
          <li key={b.band} className="flex items-center gap-4 py-5">
            <span className="w-[4.5rem] shrink-0 text-sm text-soft">{b.label}</span>
            <div className="relative h-[66px] flex-1">
              {ticks.map((t) => <span key={t} className="absolute inset-y-0 w-px bg-line/70" style={{ left: x(t) }} />)}
              <Row s={b.verified} top={4} x={x} w={w} delay={i * 90} kind="verified" />
              <Row s={b.reported} top={26} x={x} w={w} delay={i * 90 + 60} kind="reported" />
              <Row s={b.expected} top={48} x={x} w={w} delay={i * 90 + 140} kind="expected" />
              {!shown(b.verified) && !shown(b.reported) && !shown(b.expected) && (
                <span className="absolute inset-0 flex items-center text-sm text-faint">
                  yeterli veri yok · {Math.max(b.reported.n, b.expected.n)}/{MIN_GROUP}
                </span>
              )}
            </div>
            <span className="w-12 shrink-0 text-right text-sm" style={{ fontFeatureSettings: "'tnum'" }}>
              {b.gap !== null && (
                <span className={b.gap > 0 ? "text-ink" : "text-cobalt"} title="Ortanca beklenti, ortanca maaşa göre">
                  {b.gap > 0 ? "+" : "−"}%{Math.abs(Math.round(b.gap * 100))}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-right text-xs text-faint">sağdaki yüzde: beklentinin gerçek maaşın ne kadar üstünde olduğu</p>
    </div>
  );
}

function Row({ s, top, x, w, delay, kind }: {
  s: Spread; top: number; x: (v: number) => string; w: (a: number, b: number) => string; delay: number;
  kind: "verified" | "reported" | "expected";
}) {
  if (!shown(s)) return null;
  const bar =
    kind === "verified" ? "h-3 rounded-full bg-cobalt" :
    kind === "reported" ? "h-3 rounded-full border border-cobalt bg-white" :
    "h-0 border-t-2 border-dashed border-ink";
  const dot = kind === "expected" ? "bg-ink" : kind === "verified" ? "bg-white ring-2 ring-cobalt" : "bg-cobalt";
  return (
    <div className="absolute inset-x-0 h-3" style={{ top }}>
      <div className={`grow-mid absolute ${bar}`} style={{ left: x(s.p25), width: w(s.p25, s.p75), animationDelay: `${delay}ms`, top: kind === "expected" ? 5 : 0 }} />
      <div className={`pop absolute size-3 -translate-x-1/2 rounded-full ${dot}`} style={{ left: x(s.median), animationDelay: `${delay + 500}ms` }} />
      <span className="pop absolute whitespace-nowrap pl-2 text-[11px] leading-3 text-soft" style={{ left: x(s.p75), animationDelay: `${delay + 560}ms` }}>
        {tl(s.median)} <span className="text-faint">· {s.n} kişi</span>
      </span>
    </div>
  );
}

function niceTicks(lo: number, hi: number): number[] {
  const step = [10_000, 20_000, 25_000, 50_000, 100_000, 200_000].find((s) => (hi - lo) / s <= 6) ?? 500_000;
  const out = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) out.push(t);
  return out;
}

function Contribute({ role, onSaved }: { role: RoleFamily; onSaved: () => void }) {
  const [kind, setKind] = useState<SalaryKind>("mevcut");
  const [form, setForm] = useState({ role_family: role, years: "", city: "İstanbul", net: "" });
  const [proof, setProof] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.set("kind", kind);
    Object.entries(form).forEach(([k, v]) => fd.set(k, k === "net" ? v.replace(/\D/g, "") : v));
    if (kind === "mevcut" && proof) fd.set("proof", proof);
    try {
      const r = await fetch("/api/salaries", { method: "POST", body: fd });
      const d = await r.json();
      setMsg({ ok: r.ok, text: r.ok ? d.note : d.error });
      if (r.ok) {
        onSaved();
        setForm((f) => ({ ...f, net: "" }));
        setProof(null);
      }
    } catch {
      setMsg({ ok: false, text: "Gönderilemedi." });
    } finally {
      setBusy(false);
    }
  }

  const field = "w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-cobalt";
  return (
    <form onSubmit={submit} className="mt-16">
      <h2 className="text-2xl font-semibold tracking-tight">Sen de ekle</h2>
      <p className="mt-2 text-soft">Adın, şirketin ya da e-postan sorulmaz. Kayıt yalnızca rol, deneyim, şehir ve rakamdan oluşur.</p>

      <div className="mt-6 inline-flex rounded-full border border-line bg-white p-1">
        {(["mevcut", "beklenti"] as const).map((k) => (
          <button type="button" key={k} onClick={() => setKind(k)}
            className={`rounded-full px-5 py-2 text-sm transition ${kind === k ? "bg-ink text-white" : "text-soft"}`}>
            {k === "mevcut" ? "Şu anki maaşım" : "Beklentim"}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-soft">Rol
          <select className={`${field} mt-1.5 text-ink`} value={form.role_family} onChange={(e) => setForm({ ...form, role_family: e.target.value as RoleFamily })}>
            {ROLE_FAMILIES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label className="text-sm text-soft">Toplam deneyim (yıl)
          <input required inputMode="numeric" className={`${field} mt-1.5 text-ink`} value={form.years}
            onChange={(e) => setForm({ ...form, years: e.target.value.replace(/\D/g, "").slice(0, 2) })} placeholder="3" />
        </label>
        <label className="text-sm text-soft">Şehir
          <select className={`${field} mt-1.5 text-ink`} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-sm text-soft">{kind === "mevcut" ? "Aylık net maaş (TL)" : "Beklediğin aylık net maaş (TL)"}
          <input required inputMode="numeric" className={`${field} mt-1.5 text-ink`} placeholder="65.000"
            value={form.net ? Number(form.net.replace(/\D/g, "")).toLocaleString("tr-TR") : ""}
            onChange={(e) => setForm({ ...form, net: e.target.value.replace(/\D/g, "").slice(0, 7) })} />
        </label>
      </div>

      {kind === "mevcut" && (
        <label className={`mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-dashed p-4 ${proof ? "border-cobalt bg-cobalt-soft" : "border-line bg-white"}`}>
          <span>
            <span className="block">{proof ? proof.name : "Bordro ekle (isteğe bağlı)"}</span>
            <span className="mt-0.5 block text-sm text-soft">Rakamın &quot;belgeli&quot; sayılır. Belge yalnızca net tutar ve dönem için okunur, sonra silinir.</span>
          </span>
          <input type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
          <span className="shrink-0 text-sm text-cobalt">{proof ? "değiştir" : "seç"}</span>
        </label>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button disabled={busy} className="rounded-full bg-ink px-7 py-3.5 font-medium text-white transition hover:bg-cobalt disabled:opacity-40">
          {busy ? (proof ? "Bordro okunuyor…" : "Ekleniyor…") : "Ekle"}
        </button>
        {msg && <p className={msg.ok ? "text-cobalt" : "text-red-700"}>{msg.text}</p>}
      </div>
    </form>
  );
}
