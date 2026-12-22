import { useEffect, useState } from "react";
import type { Theme } from "../hooks/useTheme";
import { IconLayers, IconMoon, IconSun } from "./Icons";

const links = [
  { href: "#console", no: "01", label: "解剖台" },
  { href: "#notes", no: "02", label: "编曲手记" },
  { href: "#practice", no: "03", label: "聆听练习" },
  { href: "#about", no: "04", label: "尾声" },
];

type NavProps = {
  theme: Theme;
  onToggleTheme: () => void;
};

export function Nav({ theme, onToggleTheme }: NavProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const themeLabel = theme === "dark" ? "切换到浅色模式" : "切换到深色模式";

  return (
    <header className={`nav${scrolled ? " is-scrolled" : ""}`}>
      <div className="container nav-inner">
        <a className="nav-brand" href="#top" aria-label="五层 Five Layers，回到顶部">
          <IconLayers className="nav-mark" />
          <span className="nav-name">五层</span>
          <span className="nav-sub" lang="en">
            Five Layers
          </span>
        </a>

        <nav className="nav-links" aria-label="页面章节">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              <span>{l.no}</span>
              {l.label}
            </a>
          ))}
        </nav>

        <button type="button" className="icon-btn" onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}>
          {theme === "dark" ? <IconSun /> : <IconMoon />}
        </button>
      </div>
    </header>
  );
}
