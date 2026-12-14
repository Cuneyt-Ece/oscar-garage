// /api/upload  POST (yönetici): {name, type, data(base64)} → {url}
// /api/img/:key GET: yüklenen görseli sunar
import { store, json, isAdmin } from "../lib/lib.mjs";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export default async (req, context) => {
  const s = store();
  const url = new URL(req.url);

  if (url.pathname.startsWith("/api/img/")) {
    const key = context.params.key;
    if (!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(key || "")) return new Response("Bulunamadı", { status: 404 });
    const r = await s.getWithMetadata("img/" + key, { type: "arrayBuffer" });
    if (!r) return new Response("Bulunamadı", { status: 404 });
    return new Response(r.data, {
      headers: { "content-type": r.metadata?.type || "image/jpeg", "cache-control": "public, max-age=31536000, immutable" },
    });
  }

  if (req.method !== "POST") return json({ error: "desteklenmeyen istek" }, 405);
  if (!isAdmin(req)) return json({ error: "yetkisiz" }, 401);
  const b = await req.json().catch(() => ({}));
  const ext = TYPES[b.type];
  if (!ext || typeof b.data !== "string") return json({ error: "sadece JPG, PNG veya WEBP" }, 400);
  const buf = Buffer.from(b.data, "base64");
  if (buf.length > 4 * 1024 * 1024) return json({ error: "görsel 4 MB'tan büyük" }, 413);
  const slug = String(b.name || "gorsel").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "gorsel";
  const key = `${slug}-${Date.now().toString(36)}.${ext}`;
  await s.set("img/" + key, buf, { metadata: { type: b.type } });
  return json({ url: "/api/img/" + key });
};

export const config = { path: ["/api/upload", "/api/img/:key"] };
