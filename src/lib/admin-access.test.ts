import { describe, expect, it, vi } from "vitest";
import { administratorEmail, requireAdministrator } from "./admin-access";

describe("authorized administrator access", () => {
  it("normalizes an authorized client's email without changing the account identity", () => {
    expect(administratorEmail.parse({ email: " Cliente@Example.com " }).email).toBe("cliente@example.com");
  });
  it("rejects an invalid email before authorization", () => {
    expect(administratorEmail.safeParse({ email: "cliente" }).success).toBe(false);
  });
  it("permits an existing backend-authorized administrator", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    await expect(requireAdministrator({ rpc }, "existing-admin")).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "existing-admin", _role: "admin" });
  });
  it("permits a second backend-authorized administrator", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    await expect(requireAdministrator({ rpc }, "second-admin")).resolves.toBeUndefined();
    expect(rpc).toHaveBeenCalledWith("has_role", { _user_id: "second-admin", _role: "admin" });
  });
  it("denies registered users without a backend administrator role", async () => {
    await expect(requireAdministrator({ rpc: vi.fn().mockResolvedValue({ data: false, error: null }) }, "unauthorized-user")).rejects.toThrow();
  });
  it("fails closed when backend role validation fails", async () => {
    await expect(requireAdministrator({ rpc: vi.fn().mockResolvedValue({ data: true, error: new Error("offline") }) }, "user")).rejects.toThrow();
  });
});