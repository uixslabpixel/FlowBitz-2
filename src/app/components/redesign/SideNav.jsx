import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "../Logo";
import { useBugHover, useSquish } from "../../motion/gsap";

// Main sections of the sidebar. `to: null` renders the item as not yet available.
// `match` lists extra path prefixes that should mark the item as active.
const PRIMARY_NAV = [
  { label: "Tools", to: "/tools" },
  { label: "Effects", to: "/", match: ["/components"] },
  { label: "Templates", to: "/templates" },
];

const SECONDARY_NAV = [
  { label: "Showcase", to: "/showcase" },
  { label: "About", to: "/about" },
];

const isActive = ({ to, match = [] }, pathname) =>
  !!to &&
  (pathname === to ||
    (to !== "/" && pathname.startsWith(`${to}/`)) ||
    match.some((p) => pathname === p || pathname.startsWith(`${p}/`)));

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  className: "w-4 h-4 shrink-0",
};

const ICONS = {
  Tools: <svg {...ICON_PROPS}><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" /></svg>,
  Effects: <svg {...ICON_PROPS}><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></svg>,
  Templates: <svg {...ICON_PROPS}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18" /><path d="M9 21V9" /></svg>,
  Showcase: <svg {...ICON_PROPS}><path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z" /></svg>,
  About: <svg {...ICON_PROPS}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></svg>,
};

// New 3 type: one setting (Inter 14px) for nav, search and buttons.
const itemClass =
  "relative flex items-center gap-2 h-10 text-[14px] leading-5 font-medium transition-colors duration-200";

// Not-yet-available item: clicking it flashes a "Coming soon" tooltip beside the label.
const SoonItem = ({ label }) => {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const show = () => {
    setOpen(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 1500);
  };

  return (
    <button type="button" onClick={show} className={`${itemClass} w-fit text-left text-white/40`}>
      {ICONS[label]}
      <span>{label}</span>
      <span
        role="status"
        aria-hidden={!open}
        className={`absolute left-full top-1/2 ml-2 whitespace-nowrap rounded-[4px] bg-[#27272a] px-2 text-[13px] leading-6 text-white pointer-events-none transition-all duration-200 ${
          open ? "opacity-100 -translate-y-1/2" : "opacity-0 -translate-y-1/2 translate-x-[-4px]"
        }`}
      >
        Coming soon
      </span>
    </button>
  );
};

const NavItem = ({ label, to, active }) => {
  if (!to) return <SoonItem label={label} />;

  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={`${itemClass} ${active ? "text-white" : "text-white/60 hover:text-white"}`}
    >
      {ICONS[label]}
      <span>{label}</span>
    </Link>
  );
};

const NavGroup = ({ items, pathname, className = "", open, firstStep = 0 }) => (
  <nav className={`flex flex-col ${className}`}>
    {items.map((item, i) => (
      <Rise key={item.label} open={open} step={firstStep + i}>
        <NavItem {...item} active={isActive(item, pathname)} />
      </Rise>
    ))}
  </nav>
);

// Sidebar search. It filters the effects grid live: Home listens for the
// "flowbitz:search" event. Off the home page, Enter takes you home with ?q=.
const SEARCH_EVENT = "flowbitz:search";

const SideSearch = () => {
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [value, setValue] = useState(
    () => new URLSearchParams(window.location.search).get("q") || ""
  );

  // "/" focuses search, Esc leaves it.
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target?.matches?.("input, textarea, [contenteditable]");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === "Escape" && e.target === inputRef.current) {
        inputRef.current.blur();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const update = (q) => {
    setValue(q);
    window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: q }));
  };

  const submit = (e) => {
    e.preventDefault();
    if (pathname !== "/") navigate(value.trim() ? `/?q=${encodeURIComponent(value.trim())}` : "/");
  };

  return (
    <form role="search" onSubmit={submit}>
      <label className="flex items-center gap-2.5 h-11 px-3 rounded-[4px] bg-[#18181b] text-[#9f9fa8] shadow-[inset_0_0_0_1px_transparent] focus-within:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] transition-shadow duration-200">
        <svg {...ICON_PROPS}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(e) => update(e.target.value)}
          placeholder="Search..."
          aria-label="Search effects"
          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-white text-[14px] leading-5 placeholder:text-[#9f9fa8] [&::-webkit-search-cancel-button]:hidden"
        />
      </label>
    </form>
  );
};

const BugIcon = () => (
  <svg viewBox="0 0 24 24" className="w-[17px] h-[15px]" aria-hidden="true">
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="M9 4.5a3 3 0 0 1 6 0V6H9z" />
      <rect x="7" y="8" width="10" height="12" rx="5" />
      <path d="M12 12v8M3 13h4M17 13h4M4 7l3.5 2.5M20 7l-3.5 2.5M4.5 19.5L7.5 17M19.5 19.5L16.5 17" />
    </g>
  </svg>
);

// Press squishes the button flat and wide; release springs it back (GSAP, see motion/gsap.js).
const RequestFeatureButton = () => {
  const ref = useRef(null);
  useSquish(ref);
  return (
    <Link
      ref={ref}
      to={{ search: "?feedback=feature" }}
      className="flex items-center justify-center h-10 rounded-[4px] bg-primary hover:bg-[#2a78ff] text-[14px] leading-5 font-medium text-white transition-colors duration-200"
    >
      Request Feature
    </Link>
  );
};

const ReportBugButton = () => {
  const ref = useRef(null);
  useSquish(ref);
  useBugHover(ref);
  return (
    <Link
      ref={ref}
      to={{ search: "?feedback=report" }}
      className="group flex items-center justify-center gap-2 h-10 overflow-hidden rounded-[4px] border border-white/10 hover:bg-[#18181b] text-[14px] leading-5 font-medium text-[#d4d4d8] transition-colors duration-200"
    >
      {/* Hover: this bug spins a thread and climbs out the top; a second one crawls in below. */}
      <span className="relative flex w-[17px] h-[15px] opacity-60">
        <span className="bug-climb absolute inset-0 flex">
          <span
            aria-hidden="true"
            className="bug-silk absolute left-[8px] bottom-[calc(100%-2px)] w-px h-6 origin-bottom scale-y-0 bg-gradient-to-t from-white to-white/30"
          />
          <BugIcon />
        </span>
        <span className="bug-arrive absolute inset-0 flex translate-y-[30px]">
          <BugIcon />
        </span>
      </span>
      Report Bug
    </Link>
  );
};

// One stroke of the mobile menu icon. Closed: two 26px lines 8px apart (the design's hamburger).
// Open: both meet in the middle and turn ±45° into the design's X, whose box sits 3.8px further right.
const MenuLine = ({ open, edge }) => {
  const top = edge === "top";
  return (
    <span
      aria-hidden="true"
      className="absolute left-0 top-[11.5px] w-[26px] h-[3px] bg-white motion-safe:transition-transform motion-safe:duration-[450ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
      style={{
        transform: open
          ? `translate(3.81px, 0) rotate(${top ? 45 : -45}deg)`
          : `translate(0, ${top ? -4 : 4}px)`,
      }}
    />
  );
};

// Mobile menu line that rises into place from just below its own row, one step after the line above.
// Nothing fades, so text and buttons stay at full contrast the whole way in. Closing drops every line
// back down at once while the panel folds up. Desktop never moves it or clips it.
const RISE_STAGGER_MS = 35;
const Rise = ({ open, step, className = "", children }) => (
  <div className={`max-lg:overflow-hidden ${className}`}>
    <div
      className={`max-lg:motion-safe:transition-transform ${
        open
          ? "duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          : "max-lg:translate-y-full duration-200 ease-[cubic-bezier(0.4,0,1,1)]"
      }`}
      style={{ transitionDelay: open ? `${70 + step * RISE_STAGGER_MS}ms` : "0ms" }}
    >
      {children}
    </div>
  </div>
);

const SideNav = () => {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  // While the mobile menu is open: the page behind it dims to 40% (Base.astro styles main off
  // data-menu-open), the page scroller is locked, Esc closes it, and widening to desktop closes it.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const scroller = document.getElementById("main-content");
    const desktop = window.matchMedia("(min-width: 1024px)");
    const close = () => setMenuOpen(false);
    const onKey = (e) => e.key === "Escape" && close();
    const onWiden = (e) => e.matches && close();

    scroller?.setAttribute("data-menu-open", "");
    if (scroller) scroller.style.overflowY = "hidden";
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onWiden);
    return () => {
      scroller?.removeAttribute("data-menu-open");
      if (scroller) scroller.style.overflowY = "";
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onWiden);
    };
  }, [menuOpen]);

  return (
    // Mobile: this box holds the bar's place in the page (60px bar + 8px margins), and the menu card
    // floats over the content below it when it opens. Desktop: the sidebar is fixed, so the box is empty.
    <div className="relative z-30 max-lg:h-[76px]">
      {/* Tapping the dimmed page closes the menu; it also keeps the page from taking taps meanwhile. */}
      {menuOpen && (
        <div aria-hidden="true" onClick={() => setMenuOpen(false)} className="lg:hidden fixed inset-0" />
      )}
      <aside
        className={`relative isolate max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:max-h-[calc(100dvh-16px)] overscroll-contain lg:fixed lg:left-0 lg:top-0 lg:bottom-0 lg:w-[250px] m-2 lg:m-0 bg-[#09090b] border border-white/10 lg:border-0 lg:border-r rounded-md lg:rounded-none flex flex-col text-white font-inter z-20 overflow-y-auto overflow-x-hidden max-lg:before:hidden before:content-[''] before:absolute before:inset-x-0 before:bottom-0 before:h-[70%] before:-z-10 before:pointer-events-none before:bg-[url(/images/footer-gradient.webp)] before:bg-[length:1000px_auto] before:bg-[center_bottom] before:bg-no-repeat ${
          menuOpen ? "max-lg:shadow-[0_16px_40px_rgba(0,0,0,0.5)]" : ""
        }`}
      >
        {/* Brand bar: 60px on mobile with the menu button, 72px with a hairline on desktop. */}
        <div className="flex items-center justify-between h-[60px] lg:h-[72px] px-4 shrink-0 lg:border-b lg:border-white/10">
          <Link to="/" aria-label="FlowBitz home" className="block w-fit">
            <Logo fill="white" className="h-[28px] lg:h-8 w-auto" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="side-nav-links"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="lg:hidden relative mx-[6px] w-[26px] h-[26px] rounded-[26px]"
          >
            <MenuLine open={menuOpen} edge="top" />
            <MenuLine open={menuOpen} edge="bottom" />
          </button>
        </div>

        {/* Mobile: the panel grows from 0fr to 1fr rows, so its height animates to its real content
            height; the sections then rise in a short stagger. Desktop: always shown, no motion. */}
        <div
          id="side-nav-links"
          className={`grid lg:flex lg:flex-col lg:flex-1 lg:visible motion-safe:transition-[grid-template-rows,visibility] ${
            menuOpen
              ? "grid-rows-[1fr] visible duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
              : "grid-rows-[0fr] invisible duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]"
          }`}
        >
          <div className="relative min-h-0 overflow-hidden lg:overflow-visible flex flex-col lg:flex-1 p-4">
            <Rise open={menuOpen} step={0}>
              <SideSearch />
            </Rise>
            <NavGroup items={PRIMARY_NAV} pathname={pathname} className="pt-4" open={menuOpen} firstStep={1} />
            <NavGroup
              items={SECONDARY_NAV}
              pathname={pathname}
              className="mt-2 pt-2 border-t border-white/10"
              open={menuOpen}
              firstStep={4}
            />
            <div className="flex flex-col gap-2 pt-6 lg:mt-auto">
              <Rise open={menuOpen} step={6}>
                <RequestFeatureButton />
              </Rise>
              <Rise open={menuOpen} step={7}>
                <ReportBugButton />
              </Rise>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default SideNav;
