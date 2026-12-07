import type { Language } from "./types";

/**
 * The default interface language: Chinese on Chinese-system machines, English
 * otherwise. Environments without `navigator` (Node-side tests) get English,
 * which keeps every English-text assertion stable.
 */
export function detectLanguage(): Language {
  try {
    const languages: readonly (string | undefined)[] = typeof navigator === "undefined"
      ? []
      : Array.isArray(navigator.languages) ? navigator.languages : [navigator.language];
    const tags = languages.filter((tag): tag is string => typeof tag === "string");
    for (const tag of tags) {
      const lower = tag.toLowerCase();
      if (lower.startsWith("zh")) return "zh";
      if (lower.startsWith("en")) return "en";
    }
  } catch {
    // fall through to the default
  }
  return "en";
}
