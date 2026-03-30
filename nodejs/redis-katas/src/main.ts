import { buildApp } from "./router.js";
import { redis } from "./redis.js";

const port = Number(process.env.PORT ?? 4000);

const app = await buildApp();

await app.listen({ port, host: "0.0.0.0" });

console.log(`redis-katas listening on http://localhost:${port}`);

async function shutdown() {
  await app.close();
  redis.disconnect();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
