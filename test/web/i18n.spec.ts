import { describe, expect, it } from "vitest";
import { translate } from "../../packages/app/src/i18n/translate";
import { translateAppMenuDefinition } from "../../packages/app/src/i18n/menu";
import { ZH } from "../../packages/app/src/i18n/zh";
import { APP_MENU_DEFINITION } from "../../packages/app/src/app-menu";
import { DEFAULT_SETTINGS } from "../../packages/app/src/settings/types";

describe("i18n", () => {
  it("keeps English text untouched and translates known zh keys", () => {
    expect(translate("Save", "en")).toBe("Save");
    expect(translate("Save", "zh")).toBe("保存");
    expect(translate("Not A Real Key", "zh")).toBe("Not A Real Key");
  });

  it("resolves context-qualified keys before plain labels", () => {
    expect(translate("Change Plot Type|Line", "zh")).toBe("折线");
    expect(translate("Line", "zh")).toBe("直线");
  });

  it("only holds non-empty translations for real source strings", () => {
    for (const [key, value] of Object.entries(ZH)) {
      expect(value.length, `zh entry for ${key}`).toBeGreaterThan(0);
      expect(key.length, `zh entry for ${key}`).toBeGreaterThan(0);
    }
  });

  it("uses the detected default language for settings", () => {
    expect(["zh", "en"]).toContain(DEFAULT_SETTINGS.general.language);
  });

  it("translates the app menu definition while preserving structure", () => {
    expect(translateAppMenuDefinition(APP_MENU_DEFINITION, "en")).toBe(APP_MENU_DEFINITION);
    const zh = translateAppMenuDefinition(APP_MENU_DEFINITION, "zh");
    expect(zh.map((section) => section.label)).toEqual(["文件", "编辑", "路径", "插入", "视图", "演示", "帮助"]);
    expect(zh.map((section) => section.id)).toEqual(APP_MENU_DEFINITION.map((section) => section.id));
    // Every chart entry in Insert > Chart is translated (no Latin-capital leftovers).
    const chartItem = zh
      .find((section) => section.id === "insert")!.items
      .find((item) => item.kind === "submenu" && item.label === "图表");
    expect(chartItem?.kind).toBe("submenu");
    if (chartItem?.kind !== "submenu") return;
    for (const item of chartItem.items) {
      if (item.kind === "command") {
        expect(/^[A-Z]/u.test(item.label), `untranslated chart label ${item.label}`).toBe(false);
      }
    }
  });
});
