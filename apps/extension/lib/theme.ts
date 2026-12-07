import { useEffect, useState } from "react";
import { browser } from "wxt/browser";

const themes = ["system", "light", "dark"] as const;
type Theme = typeof themes[number];

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("system");
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let mounted = true;
    let changed = false;
    const apply = (value: unknown) => {
      if (themes.some((theme) => theme === value)) setTheme(value as Theme);
      else setTheme("system");
    };
    const onChange: Parameters<typeof browser.storage.onChanged.addListener>[0] = (changes, area) => {
      if (area !== "local" || !changes.theme) return;
      changed = true;
      apply(changes.theme.newValue);
    };
    browser.storage.onChanged.addListener(onChange);
    void browser.storage.local.get("theme").then(({ theme }) => {
      if (mounted && !changed) apply(theme);
    }).catch(() => {});
    return () => {
      mounted = false;
      browser.storage.onChanged.removeListener(onChange);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function saveTheme(next: Theme) {
    setSaveError(false);
    void browser.storage.local.set({ theme: next }).then(() => setTheme(next)).catch(() => setSaveError(true));
  }

  return { theme, saveTheme, saveError, themes };
}
