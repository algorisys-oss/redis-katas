import { describe, it, expect, beforeEach, afterAll } from "vitest";
import { redis } from "../src/redis.js";
import * as ds from "../src/data-structures.js";

beforeEach(async () => {
  await redis.flushdb();
});

afterAll(() => {
  redis.disconnect();
});

describe("data structures", () => {
  it("manages a job queue with lists", async () => {
    await ds.pushRecentJob("jobs", "job-1");
    await ds.appendJob("jobs", "job-2");
    const jobs = await ds.listJobs("jobs");
    expect(jobs).toContain("job-1");
    expect(jobs).toContain("job-2");
    const popped = await ds.popNextJob("jobs");
    expect(popped).toBe("job-1");
  });

  it("tracks unique tags with sets", async () => {
    await ds.addTag("tags", "redis");
    await ds.addTag("tags", "redis");
    await ds.addTag("tags", "node");
    const tags = await ds.listTags("tags");
    expect(tags).toEqual(["node", "redis"]);
    expect(await ds.tagMember("tags", "redis")).toBe(true);
    expect(await ds.tagMember("tags", "go")).toBe(false);
  });

  it("manages a leaderboard with sorted sets", async () => {
    await ds.recordScore("lb", "alice", 10);
    await ds.recordScore("lb", "bob", 20);
    const top = await ds.topScores("lb", 10);
    expect(top[0]).toBe("bob");
  });

  it("stores and retrieves hash profiles", async () => {
    await ds.profilePut("profile:1", { name: "Rajesh", role: "student" });
    const name = await ds.profileGet("profile:1", "name");
    expect(name).toBe("Rajesh");
    const all = await ds.profileAll("profile:1");
    expect(all).toEqual({ name: "Rajesh", role: "student" });
  });
});
