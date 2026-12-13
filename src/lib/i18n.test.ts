import { describe, expect, test } from "bun:test";
import { detectLocale, getMessages, localizeRepo } from "./i18n";

describe("locale detection and localization", () => {
  test("detects Chinese vs English from browser language list", () => {
    expect(detectLocale(["zh-CN", "en-US"], "")).toBe("zh");
    expect(detectLocale(["zh-TW"], "")).toBe("zh");
    expect(detectLocale(["en-US", "zh-CN"], "")).toBe("en");
    expect(detectLocale(["ja-JP"], "")).toBe("en");
  });

  test("honors optional lang query parameter override", () => {
    expect(detectLocale(["zh-CN"], "?lang=en")).toBe("en");
    expect(detectLocale(["en-US"], "?lang=zh-CN")).toBe("zh");
  });

  test("formats localized labels and repo names cleanly", () => {
    const en = getMessages("en");
    expect(en.pageTitle).toBe("Study Dashboard · CS Five");
    expect(en.commitTip("2026-12-13", 1)).toBe("2026-12-13 · 1 commit");
    expect(en.commitTip("2026-12-13", 3)).toBe("2026-12-13 · 3 commits");
    expect(localizeRepo("en", "home", "CS Five 笔记站", "自学指北与课程笔记").title).toBe(
      "CS Five Notes",
    );

    const zh = getMessages("zh");
    expect(zh.pageTitle).toBe("自学看板 · CS Five");
    expect(zh.monthLabel(11)).toBe("12月");
  });
});
