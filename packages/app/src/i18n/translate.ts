import type { Language } from "./types";
import { ZH } from "./zh";

/**
 * Translate one UI string. The English source text doubles as the lookup key;
 * untranslated or unknown strings fall back to themselves, so English is the
 * fallback language and partial dictionaries degrade gracefully.
 */
export function translate(text: string, language: Language): string {
  if (language !== "zh") return text;
  return ZH[text] ?? text;
}
