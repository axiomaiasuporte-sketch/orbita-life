import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes, randomUUID } from "node:crypto";

// Live integration checks use disposable accounts only. No credentials are persisted.
const base = process.env["SUPABASE_URL"];
const adminKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
const live = Boolean(base && adminKey && publicKey);
const ids: string[] = [];
let tokenA = "";
let tokenB = "";
let rowId = "";

async function request(path: string, token: string, body?: object, method = "GET") {
  const key = token === adminKey ? adminKey : publicKey;
  return fetch(`${base}${path}`, {
    method,
    headers: { apikey: key ?? "", Authorization: `Bearer ${token}`, "Content-Type": "application/json", Prefer: "return=representation" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

describe.skipIf(!live)("Live account isolation (disposable users)", () => {
  beforeAll(async () => {
    for (let n = 0; n < 2; n++) {
      const suffix = randomUUID().replaceAll("-", "").slice(0, 10);
      const email = `orbita-integration-${suffix}@example.com`;
      const password = `Aa9!${randomBytes(24).toString("base64url")}`;
      const created = await request("/auth/v1/admin/users", adminKey ?? "", {
        email, password, email_confirm: true, user_metadata: { username: `t_${suffix}`, full_name: "Teste descartável" },
      }, "POST");
      expect(created.status).toBe(200);
      const user = await created.json();
      ids.push(user.id);
      const signed = await request("/auth/v1/token?grant_type=password", publicKey ?? "", { email, password }, "POST");
      expect(signed.status).toBe(200);
      const session = await signed.json();
      if (n === 0) tokenA = session.access_token;
      else tokenB = session.access_token;
    }
  }, 30_000);

  afterAll(async () => {
    for (const id of ids) {
      const removed = await request(`/auth/v1/admin/users/${id}`, adminKey ?? "", undefined, "DELETE");
      expect(removed.ok).toBe(true);
      const leftovers = await request(`/rest/v1/tasks?user_id=eq.${id}`, adminKey ?? "");
      expect(await leftovers.json()).toEqual([]);
    }
  }, 30_000);

  it("inserting with another user's ID still belongs to the signed-in user", async () => {
    const inserted = await request("/rest/v1/tasks", tokenA, { user_id: ids[1], title: "Tarefa descartável de teste" }, "POST");
    expect(inserted.status).toBe(201);
    const rows = await inserted.json();
    expect(rows[0].user_id).toBe(ids[0]);
    rowId = rows[0].id;
  });

  it("another user cannot read or alter a private row by guessing its ID", async () => {
    expect(rowId.length).toBeGreaterThan(0);
    const read = await request(`/rest/v1/tasks?id=eq.${rowId}`, tokenB);
    expect(await read.json()).toEqual([]);
    const changed = await request(`/rest/v1/tasks?id=eq.${rowId}`, tokenB, { title: "Intrusão" }, "PATCH");
    expect(await changed.json()).toEqual([]);
    const original = await request(`/rest/v1/tasks?id=eq.${rowId}`, tokenA);
    const rows = await original.json();
    expect(rows[0].title).toBe("Tarefa descartável de teste");
  });

  it("another user cannot delete a private row", async () => {
    const deleted = await request(`/rest/v1/tasks?id=eq.${rowId}`, tokenB, undefined, "DELETE");
    expect(await deleted.json()).toEqual([]);
    const own = await request(`/rest/v1/tasks?id=eq.${rowId}`, tokenA);
    expect((await own.json()).length).toBe(1);
  });

  it("owner allowlist stays inaccessible to ordinary clients", async () => {
    const result = await request("/rest/v1/owner_allowlist", tokenA);
    expect(result.ok).toBe(false);
  });

  it("kaleby cannot be claimed by a non-allowlisted user", async () => {
    const renamed = await request(`/rest/v1/profiles?id=eq.${ids[0]}`, tokenA, { username: "kaleby" }, "PATCH");
    expect(renamed.ok).toBe(false);
  });

  it("only the server can consume login attempts; the sixth attempt is blocked", async () => {
    const hash = randomBytes(32).toString("hex");
    try {
      const denied = await request("/rest/v1/rpc/consume_login_attempt", tokenA, { p_key_hash: hash }, "POST");
      expect(denied.ok).toBe(false);
      for (let attempt = 0; attempt < 6; attempt++) {
        const result = await request("/rest/v1/rpc/consume_login_attempt", adminKey ?? "", { p_key_hash: hash }, "POST");
        expect(await result.json()).toBe(attempt < 5);
      }
    } finally {
      await request(`/rest/v1/login_attempts?key_hash=eq.${hash}`, adminKey ?? "", undefined, "DELETE");
    }
  });
  it("completes onboarding, saves selected modules and never duplicates setup on retry", async () => {
    const data = {
      name: "Teste descartável", spaceName: "Espaço de teste", goal: "Organizar minha rotina",
      style: "visual", dayStart: "06:00", weekStart: 1, wake: "07:00", sleep: "23:00",
      theme: "dark", accent: "azul", timeFormat: "24h",
      modules: { rotina: true, financeiro: false }, notifications: { rotina: true },
      blocks: [{ title: "Bloco de teste", start: "07:00", end: "08:00", category: "pessoal", weekdays: [1, 2, 3, 4, 5] }],
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      const completed = await request("/rest/v1/rpc/finish_onboarding", tokenA, { p_data: data }, "POST");
      expect(completed.status).toBe(204);
    }
    const profile = await request(`/rest/v1/profiles?id=eq.${ids[0]}`, tokenA);
    const rows = await profile.json();
    expect(rows[0].onboarding_step).toBe(5);
    expect(rows[0].onboarding_completed_at).toBeTruthy();
    expect(rows[0].onboarding_data.modules).toEqual(data.modules);
    const preferences = await request(`/rest/v1/user_preferences?user_id=eq.${ids[0]}`, tokenA);
    expect((await preferences.json())[0].modules).toEqual(data.modules);
    const blocks = await request(`/rest/v1/routine_blocks?user_id=eq.${ids[0]}`, tokenA);
    expect((await blocks.json()).length).toBe(1);
    const templates = await request(`/rest/v1/task_templates?user_id=eq.${ids[0]}`, tokenA);
    expect((await templates.json()).length).toBe(2);
  });

});