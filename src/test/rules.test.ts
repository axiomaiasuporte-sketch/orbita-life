import { describe, expect, it } from "vitest";
import { isEmailIdentifier, passwordSchema, safeRedirect, signUpSchema, usernameSchema } from "@/lib/validation";
import { locateBlocks, zonedNow } from "@/lib/time";

describe("username rules", () => {
  it("accepts 3–20 lowercase letters, numbers, dot or underscore", () => {
    expect(usernameSchema.safeParse("kaleby").success).toBe(true);
    expect(usernameSchema.safeParse("ana_b.92").success).toBe(true);
  });
  it("lowercases input", () => {
    expect(usernameSchema.parse("Kaleby")).toBe("kaleby");
  });
  it("rejects too short, too long and invalid characters", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(21)).success).toBe(false);
    expect(usernameSchema.safeParse("ana-b").success).toBe(false);
    expect(usernameSchema.safeParse("ana b").success).toBe(false);
  });
});

describe("password policy", () => {
  it("requires 8+ chars with upper, lower and number", () => {
    expect(passwordSchema.safeParse("Abcdefg1").success).toBe(true);
    expect(passwordSchema.safeParse("Abcdef1").success).toBe(false);
    expect(passwordSchema.safeParse("abcdefg1").success).toBe(false);
    expect(passwordSchema.safeParse("ABCDEFG1").success).toBe(false);
    expect(passwordSchema.safeParse("Abcdefgh").success).toBe(false);
  });
  it("signup requires matching confirmation", () => {
    const base = { fullName: "Teste", email: "teste@example.com", username: "teste", password: "Abcdefg1" };
    expect(signUpSchema.safeParse({ ...base, confirmPassword: "Abcdefg1" }).success).toBe(true);
    expect(signUpSchema.safeParse({ ...base, confirmPassword: "Abcdefg2" }).success).toBe(false);
  });
});

describe("login identifier", () => {
  it("treats text with @ as e-mail, otherwise username", () => {
    expect(isEmailIdentifier("a@b.com")).toBe(true);
    expect(isEmailIdentifier("kaleby")).toBe(false);
  });
});

describe("redirect safety", () => {
  it("only allows same-origin relative paths", () => {
    expect(safeRedirect("/configuracoes")).toBe("/configuracoes");
    expect(safeRedirect("//evil.com")).toBe("/inicio");
    expect(safeRedirect("https://evil.com")).toBe("/inicio");
    expect(safeRedirect(undefined)).toBe("/inicio");
  });
});

describe("timezone", () => {
  it("defaults to São Paulo time (UTC-3)", () => {
    // 2026-11-16 04:18 UTC = Monday 01:18 in São Paulo
    const z = zonedNow(new Date("2026-11-16T04:18:00Z"));
    expect(z.weekday).toBe(1);
    expect(z.minutes).toBe(78);
    expect(z.isoDate).toBe("2026-11-16");
  });
});

describe("routine timeline", () => {
  const blocks = [
    { id: "a", start_time: "08:00:00", end_time: "08:10:00" },
    { id: "b", start_time: "09:15:00", end_time: "11:15:00" },
    { id: "c", start_time: "23:00:00", end_time: null },
  ];
  it("finds the current and next block", () => {
    const r = locateBlocks(blocks, 10 * 60);
    expect(r.current?.id).toBe("b");
    expect(r.next?.id).toBe("c");
  });
  it("has no current block in a gap", () => {
    const r = locateBlocks(blocks, 8 * 60 + 30);
    expect(r.current).toBeNull();
    expect(r.next?.id).toBe("b");
  });
  it("a block without end lasts until midnight when it is the last", () => {
    expect(locateBlocks(blocks, 23 * 60 + 30).current?.id).toBe("c");
  });
});
