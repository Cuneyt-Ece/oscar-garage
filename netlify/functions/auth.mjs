// /api/auth  POST: yönetim paneli girişinde şifreyi doğrular
import { json, isAdmin } from "../lib/lib.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "desteklenmeyen istek" }, 405);
  if (!process.env.ADMIN_PASSWORD) return json({ error: "ADMIN_PASSWORD tanımlı değil" }, 500);
  if (!isAdmin(req)) {
    await new Promise((r) => setTimeout(r, 800)); // deneme yanılmayı yavaşlat
    return json({ error: "şifre hatalı" }, 401);
  }
  return json({ ok: true });
};

export const config = { path: "/api/auth" };
