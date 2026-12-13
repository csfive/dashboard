import { describe, expect, test } from "bun:test";
import { currentStreak, diffDays, formatDaysAgo, localDay, longestStreak } from "./data";

describe("date and streak calculations", () => {
  test("computes active streak on reference day and yesterday", () => {
    const map = { "2025-12-30": 2, "2025-12-31": 1, "2026-01-01": 3 };
    expect(currentStreak(map, "2026-01-01")).toBe(3);
    expect(currentStreak(map, "2026-01-02")).toBe(3);
  });

  test("resets current streak to 0 after missing a full day", () => {
    const map = { "2026-12-08": 4, "2026-12-07": 2 };
    expect(currentStreak(map, "2026-12-10")).toBe(0);
    expect(currentStreak({}, "2026-12-13")).toBe(0);
  });

  test("computes longest streak across year boundaries", () => {
    expect(longestStreak([])).toBe(0);
    expect(longestStreak(["2025-12-31", "2026-01-01", "2026-01-02", "2026-01-05"])).toBe(3);
  });

  test("computes day differences and relative labels", () => {
    expect(diffDays("2026-12-08", "2026-12-13")).toBe(5);
    expect(formatDaysAgo(0)).toBe("同步日活跃");
    expect(formatDaysAgo(1)).toBe("1 天前");
    expect(formatDaysAgo(5)).toBe("5 天前");
    expect(formatDaysAgo(null)).toBe("暂无记录");
    expect(localDay("invalid")).toBe("invalid");
    expect(localDay("2026-12-13T16:30:00Z")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
