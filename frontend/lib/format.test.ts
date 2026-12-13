import { describe, expect, it } from "vitest";
import {
  formatDateTimeIst,
  formatDuration,
  formatInr,
  formatInrCompact,
  formatPercent,
  istDateKey,
  parseTimestamp,
  riskLevel,
  typologyLabel
} from "@/lib/format";

describe("formatInr", () => {
  it("uses Indian digit grouping", () => {
    expect(formatInr(12345678)).toBe("₹1,23,45,678");
  });

  it("supports two-decimal amounts", () => {
    expect(formatInr(49500.5, true)).toBe("₹49,500.50");
  });

  it("coerces null and invalid values to zero", () => {
    expect(formatInr(null)).toBe("₹0");
    expect(formatInr("not-a-number")).toBe("₹0");
  });
});

describe("formatInrCompact", () => {
  it("renders lakh and crore notation", () => {
    expect(formatInrCompact(247000)).toBe("₹2.47L");
    expect(formatInrCompact(12000000)).toBe("₹1.2Cr");
  });

  it("keeps plain grouping below one lakh", () => {
    expect(formatInrCompact(49500)).toBe("₹49,500");
  });
});

describe("timestamp handling", () => {
  it("anchors naive backend timestamps to IST", () => {
    const parsed = parseTimestamp("2026-12-12T10:00:00");
    expect(parsed?.toISOString()).toBe("2026-12-12T04:30:00.000Z");
  });

  it("honours explicit offsets", () => {
    const parsed = parseTimestamp("2026-12-12T10:00:00Z");
    expect(parsed?.toISOString()).toBe("2026-12-12T10:00:00.000Z");
  });

  it("returns null for empty values", () => {
    expect(parseTimestamp(null)).toBeNull();
    expect(formatDateTimeIst(null)).toBe("—");
  });

  it("formats IST date-times with the timezone label", () => {
    const formatted = formatDateTimeIst("2026-12-12T10:00:00");
    expect(formatted).toBe("12 Dec 2026 · 10:00 IST");
  });

  it("groups by IST calendar day", () => {
    expect(istDateKey("2026-12-12T20:00:00Z")).toBe("2026-12-13");
    expect(istDateKey("2026-12-12T10:00:00")).toBe("2026-12-12");
  });
});

describe("presentation helpers", () => {
  it("labels typologies", () => {
    expect(typologyLabel("SMURFING_STRUCTURING")).toBe("Structuring / Smurfing");
    expect(typologyLabel("UNKNOWN_TYPE")).toBe("Unknown type");
  });

  it("maps risk bands", () => {
    expect(riskLevel(92)).toBe("critical");
    expect(riskLevel(75)).toBe("high");
    expect(riskLevel(50)).toBe("medium");
    expect(riskLevel(10)).toBe("low");
  });

  it("formats durations", () => {
    expect(formatDuration(950)).toBe("950 ms");
    expect(formatDuration(5400)).toBe("5.4 s");
    expect(formatDuration(65000)).toBe("1m 5s");
    expect(formatDuration(null)).toBe("—");
  });

  it("formats percentages", () => {
    expect(formatPercent(12.345, 1)).toBe("12.3%");
  });
});
