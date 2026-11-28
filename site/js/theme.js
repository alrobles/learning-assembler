/**
 * Conmutador de tema compartido: Silicon Die (oscuro) ↔ Esquemático Blueprint (claro).
 */
export function initThemeToggle(btnId = "btnTheme") {
  const root = document.documentElement;
  const saved = localStorage.getItem("dentro-silicio-theme");
  if (saved === "light") root.dataset.theme = "light";

  const btn = document.getElementById(btnId);
  if (!btn) return;

  const sync = () => {
    const isLight = root.dataset.theme === "light";
    btn.textContent = isLight ? "☾" : "☀";
    btn.title = isLight ? "Cambiar a modo Silicon Die (oscuro)" : "Cambiar a modo Blueprint (claro)";
  };
  sync();

  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    if (next === "light") root.dataset.theme = "light";
    else delete root.dataset.theme;
    localStorage.setItem("dentro-silicio-theme", next);
    sync();
  });
}
