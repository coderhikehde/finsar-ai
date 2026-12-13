import { describe, expect, it } from "vitest";
import { splitSentences } from "@/lib/text";

describe("splitSentences", () => {
  it("splits on sentence-ending punctuation followed by whitespace", () => {
    expect(splitSentences("First sentence. Second sentence! Third?")).toEqual([
      "First sentence.",
      "Second sentence!",
      "Third?"
    ]);
  });

  it("does not split decimals or amounts", () => {
    expect(splitSentences("Inflow was 49.50x the declared income. Retention was 1.01%.")).toEqual([
      "Inflow was 49.50x the declared income.",
      "Retention was 1.01%."
    ]);
  });

  it("keeps currency amounts with Indian grouping intact", () => {
    expect(splitSentences("The account received ₹2,47,500.00 across 12 credits. No KYC matched.")).toEqual([
      "The account received ₹2,47,500.00 across 12 credits.",
      "No KYC matched."
    ]);
  });

  it("treats newlines as breaks and drops empty fragments", () => {
    expect(splitSentences("Line one\n\nLine two without a stop")).toEqual([
      "Line one",
      "Line two without a stop"
    ]);
  });

  it("returns an empty array for blank input", () => {
    expect(splitSentences("   ")).toEqual([]);
  });
});
