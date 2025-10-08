import { describe, expect, it } from "vitest";

import { hashEventPasscode, hashWithSecret } from "@/lib/security";

describe("security utils", () => {
  it("hashes passcodes deterministically", () => {
    const first = hashEventPasscode("secret");
    const second = hashEventPasscode("secret");
    expect(first).toEqual(second);
  });

  it("hashWithSecret changes when input changes", () => {
    const base = hashWithSecret("abc");
    const other = hashWithSecret("abcd");
    expect(base).not.toEqual(other);
  });
});
