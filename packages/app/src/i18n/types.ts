export type Language = "zh" | "en";

/** Selector options are shown in each language's own name, so they are not translated. */
export const LANGUAGES: readonly { id: Language; label: string }[] = [
  { id: "zh", label: "简体中文" },
  { id: "en", label: "English" }
];
