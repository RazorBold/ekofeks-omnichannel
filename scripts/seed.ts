/** Isi database dengan data dummy dari terminal: pnpm db:seed */
import { config } from "dotenv";
config({ path: ".env.local" });
config();

async function main() {
  const { seedDemo } = await import("../src/server/db/demo-seed");
  const r = await seedDemo();
  console.log(
    `Selesai: ${r.brands} brand, ${r.staff} staff, ${r.customers} customer, ` +
      `${r.conversations} percakapan, ${r.messages} pesan, ${r.ratings} rating.`,
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
