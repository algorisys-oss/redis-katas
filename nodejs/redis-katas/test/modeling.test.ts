import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { redis } from "../src/redis.js";
import * as modeling from "../src/modeling.js";

beforeEach(async () => {
  await redis.flushdb();
});

afterAll(() => {
  redis.disconnect();
});

describe("modeling", () => {
  it("stores and fetches a session", async () => {
    await modeling.storeSession("abc", "42", "active", 3600);
    const session = await modeling.fetchSession("abc");
    expect(session.user_id).toBe("42");
    expect(session.status).toBe("active");
  });

  it("tracks sessions per user", async () => {
    await modeling.storeSession("abc", "42", "active", 3600);
    const sessions = await modeling.userSessions("42");
    expect(sessions).toContain("session:abc");
  });

  it("applies ttl to sessions", async () => {
    await modeling.storeSession("abc", "42", "active", 3600);
    const ttl = await modeling.sessionTtl("abc");
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(3600);
  });

  it("deletes a session and cleans the index", async () => {
    await modeling.storeSession("abc", "42", "active", 3600);
    await modeling.deleteSession("abc", "42");
    const session = await modeling.fetchSession("abc");
    expect(Object.keys(session)).toHaveLength(0);
    const sessions = await modeling.userSessions("42");
    expect(sessions).not.toContain("session:abc");
  });
});
