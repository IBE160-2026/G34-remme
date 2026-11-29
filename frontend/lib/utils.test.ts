import { cn } from "@/lib/utils";

describe("cn", () => {
  it("keeps a DESIGN text level next to a text color", () => {
    expect(cn("text-label text-ink", "text-on-ink")).toBe("text-label text-on-ink");
  });

  it("lets a later text level replace an earlier one", () => {
    expect(cn("text-label", "text-meta")).toBe("text-meta");
  });
});
