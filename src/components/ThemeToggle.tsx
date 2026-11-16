import { useLanguage } from "@/components/LanguageProvider";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { t } = useLanguage();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("mente-ativa-theme", next ? "dark" : "light");
  }
  return (
    <button onClick={toggle} aria-label={dark ? t("Modo claro") : t("Modo escuro")} title={dark ? t("Modo claro") : t("Modo escuro")}
      className="rounded-full bg-secondary px-3 py-1.5 text-sm transition hover:opacity-80">
      {dark ? "☀️" : "🌙"}
    </button>
  );
}
