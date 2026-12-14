// /api/content  GET: sitenin tüm içeriği   PUT: yönetim panelinden kaydet (şifreli)
import { store, json, isAdmin } from "../lib/lib.mjs";

export default async (req) => {
  const s = store();
  if (req.method === "GET") {
    const data = await s.get("content", { type: "json" });
    if (data) return json(data);
    // Panelden hiç kayıt yapılmadıysa varsayılan içerik
    const r = await fetch(new URL("/data/content.json", req.url));
    return json(await r.json());
  }
  if (req.method === "PUT") {
    if (!isAdmin(req)) return json({ error: "yetkisiz" }, 401);
    const text = await req.text();
    if (text.length > 900_000) return json({ error: "içerik çok büyük" }, 413);
    let data;
    try { data = JSON.parse(text); } catch { return json({ error: "geçersiz JSON" }, 400); }
    if (!data || typeof data !== "object" || !data.site) return json({ error: "eksik içerik" }, 400);
    const prev = await s.get("content", { type: "json" });
    if (prev) await s.setJSON("content-backup", prev); // bir önceki sürüm yedek
    await s.setJSON("content", data);
    return json({ ok: true, savedAt: new Date().toISOString() });
  }
  return json({ error: "desteklenmeyen istek" }, 405);
};

export const config = { path: "/api/content" };
