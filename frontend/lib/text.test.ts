import { countChars, isBlank, isTooLong, normalizeNewlines } from "@/lib/text";

const MAX = 15000; // fixture value; the real limit comes from /api/status

describe("countChars", () => {
  it("counts code points, not UTF-16 units", () => {
    expect(countChars("😀".repeat(3))).toBe(3);
    expect(countChars("æøå")).toBe(3);
  });

  it("counts the raw value without normalizing newlines or whitespace", () => {
    expect(countChars("a\r\nb ")).toBe(5);
  });
});

describe("isTooLong", () => {
  it.each([
    ["14 999 chars", "a".repeat(14999), false],
    ["15 000 chars", "a".repeat(15000), false],
    ["15 001 chars", "a".repeat(15001), true],
    ["15 000 emoji", "😀".repeat(15000), false],
    ["15 001 emoji", "😀".repeat(15001), true],
  ])("%s", (_name, text, expected) => {
    expect(isTooLong(text, MAX)).toBe(expected);
  });
});

describe("isBlank", () => {
  it.each([
    ["", true],
    ["   \n", true],
    ["\t\r\n ", true],
    [" a ", false],
  ])("%j", (text, expected) => {
    expect(isBlank(text)).toBe(expected);
  });
});

describe("normalizeNewlines", () => {
  it("turns CRLF into LF and leaves lone LF alone", () => {
    expect(normalizeNewlines("a\r\nb\nc")).toBe("a\nb\nc");
  });
});
