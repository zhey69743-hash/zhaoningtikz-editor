import { useSettingsStore } from "../settings/useSettingsStore";
import { translate } from "./translate";
import type { Language } from "./types";

/** The active language, readable outside React (menus, dock model, plain data). */
export function currentLanguage(): Language {
  return useSettingsStore.getState().settings.general.language;
}

/**
 * Translate with the current language. Components that must re-render when the
 * language changes use `useT` instead; transient surfaces (context menus,
 * popups, dock labels) can call this directly.
 */
export function t(text: string): string {
  return translate(text, currentLanguage());
}
