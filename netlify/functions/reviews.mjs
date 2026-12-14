// /api/reviews
//  GET            : onaylı yorumlar (herkese açık)
//  GET ?all=1     : tüm yorumlar (yönetici)
//  POST           : ziyaretçi yorumu (onay bekler)
//  PATCH          : {id, status:"approved"|"hidden", ...düzenleme} (yönetici)
//  DELETE ?id=..  : yorumu sil (yönetici)
import { store, json, isAdmin, telegram, clean } from "../lib/lib.mjs";

const KEY = "reviews";
const load = async (s) => (await s.get(KEY, { type: "json" })) || [];
const pub = (r) => ({ id: r.id, name: r.name, car: r.car, rating: r.rating, text: r.text, date: r.date });

export default async (req, context) => {
  const s = store();
  const url = new URL(req.url);

  if (req.method === "GET") {
    const list = await load(s);
    if (url.searchParams.get("all") === "1") {
      if (!isAdmin(req)) return json({ error: "yetkisiz" }, 401);
      return json({ reviews: list });
    }
    return json({ reviews: list.filter((r) => r.status === "approved").map(pub) });
  }

  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "geçersiz" }, 400); }
    if (b.website) return json({ ok: true }); // bot tuzağı
    const name = clean(b.name, 40), text = clean(b.text, 800), car = clean(b.car, 40);
    const rating = Math.max(1, Math.min(5, parseInt(b.rating, 10) || 5));
    if (name.length < 2 || text.length < 5) return json({ error: "eksik bilgi" }, 400);
    const list = await load(s);
    const ip = context.ip || "";
    const now = Date.now();
    const recent = list.filter((r) => r.ip === ip && now - Date.parse(r.createdAt) < 10 * 60 * 1000);
    if (ip && recent.length >= 3) return json({ error: "çok sık" }, 429);
    if (list.filter((r) => r.status === "pending").length >= 300) return json({ error: "kuyruk dolu" }, 429);
    const d = new Date();
    const rev = {
      id: d.getTime().toString(36) + Math.random().toString(36).slice(2, 7),
      name, car, rating, text,
      date: d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", month: "long", year: "numeric" }),
      createdAt: d.toISOString(), status: "pending", ip,
    };
    list.unshift(rev);
    await s.setJSON(KEY, list.slice(0, 2000));
    await telegram(`Yeni site yorumu (onay bekliyor)\n${name}${car ? " · " + car : ""} · ${"★".repeat(rating)}\n${text}\n\nOnaylamak için: /yonetim`);
    return json({ ok: true });
  }

  if (!isAdmin(req)) return json({ error: "yetkisiz" }, 401);

  if (req.method === "PATCH") {
    const b = await req.json().catch(() => ({}));
    const list = await load(s);
    const r = list.find((x) => x.id === b.id);
    if (!r) return json({ error: "bulunamadı" }, 404);
    if (["approved", "hidden", "pending"].includes(b.status)) r.status = b.status;
    if (b.name != null) r.name = clean(b.name, 40);
    if (b.car != null) r.car = clean(b.car, 40);
    if (b.text != null) r.text = clean(b.text, 800);
    if (b.rating != null) r.rating = Math.max(1, Math.min(5, parseInt(b.rating, 10) || 5));
    await s.setJSON(KEY, list);
    return json({ ok: true, review: r });
  }

  if (req.method === "DELETE") {
    const id = url.searchParams.get("id");
    const list = await load(s);
    await s.setJSON(KEY, list.filter((x) => x.id !== id));
    return json({ ok: true });
  }

  return json({ error: "desteklenmeyen istek" }, 405);
};

export const config = { path: "/api/reviews" };
