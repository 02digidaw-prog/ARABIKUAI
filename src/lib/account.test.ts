import { describe, expect, it } from "vitest";
import { nameKey } from "./account";

describe("nama unik", () => {
  it("nama dengan huruf besar/kecil dan spasi berbeda dianggap sama", () => {
    expect(nameKey("  Ahmad   Fauzi ")).toBe(nameKey("ahmad fauzi"));
  });
});

import { normalizeAnswer } from "./account";
import { it as _it2, expect as _e2 } from "vitest";
_it2("security answers ignore case and extra spaces", () => {
  _e2(normalizeAnswer("  Kucing   Oren ")).toBe(normalizeAnswer("kucing oren"));
});
