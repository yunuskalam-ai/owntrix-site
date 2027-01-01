import "../styles/base.css";
import "../styles/landing.css";
import { initThemeToggle } from "../shared/theme.ts";

initThemeToggle();

// Phone menu: the button opens the section links; choosing one or pressing Escape closes them.
const menu = document.querySelector<HTMLButtonElement>(".menu-btn");
const nav = document.getElementById("site-nav");
if (menu && nav) {
  const setOpen = (open: boolean) => {
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menu.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => {
    if ((e.target as HTMLElement).closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      menu.focus();
    }
  });
}
