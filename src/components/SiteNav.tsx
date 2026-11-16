import { useLanguage } from "@/components/LanguageProvider";
import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "./ThemeToggle";

export function SiteNav() {
  const { t } = useLanguage();
  const cls = "rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground";
  const active = { className: `${cls} bg-primary text-primary-foreground hover:text-primary-foreground` };
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
    <nav className="flex flex-wrap gap-1 rounded-full bg-secondary p-1">
      <Link to="/" className={cls} activeProps={active} activeOptions={{ exact: true }}>{t("Testes")}</Link>
      <Link to="/personalizado" className={cls} activeProps={active}>{t("Personalizado")}</Link>
      <Link to="/suporte" className={cls} activeProps={active}>{t("Suporte")}</Link>
      <Link to="/config" className={cls} activeProps={active}>{t("Configurações")}</Link>
      <Link to="/historico" className={cls} activeProps={active}>{t("Histórico")}</Link>
    </nav>
    <ThemeToggle />
    </div>
  );
}
