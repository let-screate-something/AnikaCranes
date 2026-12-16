import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { createApiApp } from "./app.js";
import { createTestPool } from "./test-db.js";

const db = createTestPool();
const app = createApiApp({ db, adminEmail: "admin@example.test", adminPassword: "correct-password", sessionSecret: "local-test-session-secret-more-than-32" });
afterAll(async () => { await db.end(); });

describe("separate Admin and API apps", () => {
  it("keeps the backend health endpoint available", async () => {
    await request(app).get("/health").expect(200).expect({ status: "ok" });
  });

  it("does not serve the separate Admin app from the backend", async () => {
    await request(app).get("/admin").expect(404);
  });
});
