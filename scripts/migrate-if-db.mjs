// Dipakai saat build di Vercel: jalankan migration hanya bila DATABASE_URL sudah diisi,
// supaya deploy pertama (sebelum Neon disambungkan) tetap berhasil.
import { execSync } from "node:child_process";

if (!process.env.DATABASE_URL) {
  console.log("[migrate] DATABASE_URL kosong, migration dilewati.");
} else {
  console.log("[migrate] Menjalankan drizzle-kit migrate...");
  execSync("pnpm exec drizzle-kit migrate", { stdio: "inherit" });
}
