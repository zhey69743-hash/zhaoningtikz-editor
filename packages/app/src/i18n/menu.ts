import type { AppMenuDefinition, AppMenuItem, AppMenuSection } from "../app-menu/types";
import type { Language } from "./types";
import { translate } from "./translate";

/**
 * Translate an app menu definition tree. Child items are looked up first with
 * a `"ParentLabel|ChildLabel"` context key (so the plot type "Line" can differ
 * from the drawing tool "Line"), then with the plain label; unknown labels are
 * kept as-is, which keeps English definitions untouched under `en`.
 */
function translateLabel(label: string, parent: string | null, language: Language): string {
  if (parent) {
    const qualified = translate(`${parent}|${label}`, language);
    if (qualified !== `${parent}|${label}`) return qualified;
  }
  return translate(label, language);
}

function translateItems(items: readonly AppMenuItem[], parent: string | null, language: Language): AppMenuItem[] {
  return items.map((item): AppMenuItem => {
    switch (item.kind) {
      case "separator":
      case "workspace-list":
        return item;
      case "command":
        return { ...item, label: translateLabel(item.label, parent, language) };
      case "recent-files":
        return { ...item, label: translateLabel(item.label, parent, language) };
      case "submenu":
        return {
          ...item,
          label: translateLabel(item.label, parent, language),
          items: translateItems(item.items, item.label, language)
        };
    }
  });
}

function translateSection(section: AppMenuSection, language: Language): AppMenuSection {
  return {
    ...section,
    label: translate(section.label, language),
    items: translateItems(section.items, null, language)
  };
}

export function translateAppMenuDefinition(definition: AppMenuDefinition, language: Language): AppMenuDefinition {
  if (language !== "zh") return definition;
  return definition.map((section) => translateSection(section, language));
}
