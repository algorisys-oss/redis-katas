import Fastify from "fastify";
import { runDemo, reset } from "./playground.js";

export async function buildApp() {
  const app = Fastify({ logger: false });

  await app.register(import("@fastify/cors"), {
    origin: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["content-type"],
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  app.post<{ Body: { slug: string; demo_id: string } }>(
    "/api/playground/run",
    async (request, reply) => {
      const { slug, demo_id } = request.body;
      try {
        const result = await runDemo(slug, demo_id);
        return result;
      } catch (err) {
        reply.status(404);
        return { error: (err as Error).message };
      }
    },
  );

  app.post<{ Body: { slug: string } }>(
    "/api/playground/reset",
    async () => {
      const result = await reset();
      return { message: "playground reset", output: result.output };
    },
  );

  return app;
}
