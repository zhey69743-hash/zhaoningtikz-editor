import { useCallback } from "react";
import { useSettingsStore } from "../settings/useSettingsStore";
import { translate } from "./translate";

/**
 * A reactive translate function: components calling it re-render when the
 * language setting changes.
 */
export function useT(): (text: string) => string {
  const language = useSettingsStore((s) => s.settings.general.language);
  return useCallback((text: string) => translate(text, language), [language]);
}
