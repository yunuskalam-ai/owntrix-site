import "../styles/base.css";
import "../styles/landing.css";
import { initThemeToggle } from "../shared/theme.ts";

initThemeToggle();

// Phone menu: the button opens the section links and moves focus to the first one (the links come
// before the button in the page). Choosing a link, Escape, focus leaving the menu or widening the
// window past the phone layout closes them.
const menu = document.querySelector<HTMLButtonElement>(".menu-btn");
const nav = document.getElementById("site-nav");
if (menu && nav) {
  const setOpen = (open: boolean) => {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menu.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    setOpen(open);
    if (open) nav.querySelector("a")?.focus();
  });
  nav.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  });
  for (const el of [nav, menu])
    el.addEventListener("focusout", (e) => {
      const next = e.relatedTarget as Node | null;
      if (next && !nav.contains(next) && next !== menu) setOpen(false);
    });
  matchMedia("(max-width: 48rem)").addEventListener("change", () => setOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      menu.focus();
    }
  });
}
