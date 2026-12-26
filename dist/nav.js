// All tools have the same seven destinations. Each page owns its language controls.
(() => {
  const page = location.pathname.split("/")[1].split(".")[0];
  const style = document.createElement("style");
  style.textContent = `
 :root {--ice:#8bdcff;--iris:#b8a7ff;--night:#090e1b;--rule:#2a3247}
 #mvbar,#mvbar *{box-sizing:border-box}
 #mvbar{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;min-height:76px;height:auto;border:0;border-bottom:1px solid var(--rule);padding:12px 0;margin:0 auto;font:15px/1.3 Arial,Helvetica,sans-serif;color:#f4f6ff}
 #mvbar a{display:flex;align-items:center;color:inherit;text-decoration:none;line-height:1.3;white-space:nowrap}
 #mvbar .mvbrand{gap:11px;font-size:18px;font-weight:600;letter-spacing:-.045em}
 #mvbar .mvpaths{display:flex;gap:clamp(16px,2.65vw,38px);align-items:center}
 #mvbar .mvpaths a{font-size:15px;color:#bbc4db;min-height:42px;position:relative}
 #mvbar .mvpaths a:hover,#mvbar .mvpaths a[aria-current]{color:#94dbff}
 #mvbar .mvpaths a[aria-current]::after{content:'';position:absolute;bottom:0;left:0;right:0;height:2px;border-radius:2px;background:linear-gradient(100deg,#81deff,#a893ff)}
 #mvbar .mvlang{display:flex;border-radius:25px;border:1px solid #33405a;padding:3px;background:#101829;margin:0;gap:0}
 #mvbar .mvlang button{font:600 13px/1 Arial;color:#afbdd3;border:0;border-radius:22px;height:32px;background:transparent;padding:0 11px;cursor:pointer}
 #mvbar .mvlang button[aria-pressed=true],#mvbar .mvlang .on{background:#dfebff;color:#091122}
 #mvbar :focus-visible{outline:2px solid #8bdcff;outline-offset:3px}
  .verdict{padding:20px 22px;margin:24px 0 16px;line-height:1.55;color:#d7e5f5;background:linear-gradient(110deg,#12293c,#151d37);border:1px solid #304b67;border-radius:17px;font-size:16px;overflow-wrap:anywhere}
 .verdict strong{display:block;color:#94e6dc;font-size:17px;margin-bottom:6px;line-height:1.3}
 @media(max-width:1010px){#mvbar{display:grid;grid-template-columns:1fr auto;gap:5px;padding:12px 0 0}
 #mvbar .mvpaths{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:5px}
 #mvbar .mvpaths a{font-size:14px;min-height:43px}
 #mvbar .mvbrand{font-size:17px}#mvbar .mvlang button{height:33px}}
 @media(max-width:540px){#mvbar .mvpaths{display:grid;grid-template-columns:repeat(4,1fr);gap:0}#mvbar .mvpaths a{justify-content:center}#mvbar .mvpaths a:nth-child(5){grid-column:2}#mvbar .mvpaths a[aria-current]{background:#17273e;border-radius:10px}#mvbar .mvpaths a[aria-current]::after{display:none}}
 @media(max-width:400px){#mvbar .mvpaths a{font-size:13px}}
 @media(max-width:354px){#mvbar .mvpaths{gap:3px}#mvbar .mvpaths a{font-size:12px;letter-spacing:-.02em}}
 `;
  document.head.append(style);
  const nav = document.createElement("nav");
  nav.id = "mvbar";
  const id = page === "loans" ? "lang" : "languages";
  nav.innerHTML =
    '<a href="/" id="home" class="mvbrand"><svg width="39" height="32" viewBox="0 0 48 36" fill="none" aria-hidden="true"><defs><linearGradient id="mvink"><stop stop-color="#75e2fb"/><stop offset="1" stop-color="#b29cff"/></linearGradient></defs><path d="M2 30 10 6l10 21 8-21 10 21 8-21" stroke="url(#mvink)" stroke-width="4" stroke-linejoin="round"/></svg><span>Marco Venegas</span></a><div class="mvpaths"></div><div class="mvlang languages" id="' +
    id +
    '"><button type="button" lang="en" aria-label="English">EN</button><button type="button" lang="es" aria-label="Español">ES</button></div>';
  const routes = [
    ["", "Home", "Inicio"],
    ["commute", "Car costs", "Autos"],
    ["housing", "Housing", "Hogar"],
    ["loans", "Loans", "Préstamos"],
    ["research", "Credit", "Crédito"],
    ["stocks", "Stocks", "Bolsa"],
    ["profile", "Profile", "Perfil"],
  ];
  for (const [key] of routes) {
    const a = document.createElement("a");
    if (key === page) a.setAttribute("aria-current", "page");
    nav.querySelector(".mvpaths").append(a);
  }
  nav.querySelectorAll("button").forEach((b) =>
    b.addEventListener(
      "click",
      () => {
        nav.dataset.languageChanged = "yes";
      },
      true,
    ),
  );
  const sync = () => {
    const es = document.documentElement.lang === "es",
      lang = es ? "?lang=es" : "";
    // Preserve the selected language on reload, including deep links to tools.
    if (nav.dataset.languageChanged === "yes") {
      const url = new URL(location.href);
      if (es) url.searchParams.set("lang", "es");
      else url.searchParams.delete("lang");
      if (url.href !== location.href) history.replaceState(null, "", url);
    }
    nav.setAttribute("aria-label", es ? "Principal" : "Main");
    nav.querySelector("#home").href = "/" + lang;
    nav.querySelectorAll(".mvpaths a").forEach((a, i) => {
      const [key, en, sp] = routes[i];
      a.textContent = es ? sp : en;
      a.href = (key ? "/" + key + "/" : "/") + lang;
    });
    nav
      .querySelectorAll("button")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          b.lang === document.documentElement.lang,
        ),
      );
    for (const a of document.querySelectorAll("a[data-dest]")) {
      const [base, hash] = a.dataset.dest.split("#");
      a.href = base + lang + (hash ? "#" + hash : "");
    }
  };
  document.currentScript.replaceWith(nav);
  if (page === "loans")
    nav
      .querySelectorAll("button")
      .forEach((b, i) => (b.onclick = () => language(i)));
  new MutationObserver(sync).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"],
  });
  sync();
  document.addEventListener("DOMContentLoaded", sync);
})();
