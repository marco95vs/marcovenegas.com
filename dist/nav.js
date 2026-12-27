// All tools have the same ten destinations. Each page owns its language controls.
(() => {
  const page = location.pathname.split("/")[1].split(".")[0];
  const style = document.createElement("style");
  style.textContent = `
 :root {--ice:#8bdcff;--iris:#b8a7ff;--night:#090e1b;--rule:#2a3247}
 #mvbar,#mvbar *{box-sizing:border-box}
 #mvbar{position:relative;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:20px;width:100%;min-height:76px;height:auto;border:0;border-bottom:1px solid var(--rule);padding:12px 0;margin:0 auto;font:15px/1.3 Arial,Helvetica,sans-serif;color:#f4f6ff}
 #mvbar a{display:flex;align-items:center;color:inherit;text-decoration:none;line-height:1.3;white-space:nowrap}
 #mvbar .mvbrand{gap:11px;font-size:18px;font-weight:600;letter-spacing:-.045em}
 #mvbar .mvpaths{display:flex;gap:clamp(16px,2vw,30px);align-items:center}
 #mvbar .mvpaths a{font-size:15px;color:#bbc4db;min-height:42px;position:relative}
 #mvbar .mvpaths a:hover,#mvbar .mvpaths a[aria-current]{color:#94dbff}
 #mvbar .mvpaths a[aria-current]::after{content:'';position:absolute;bottom:0;left:0;right:0;height:2px;border-radius:2px;background:linear-gradient(100deg,#81deff,#a893ff)}
 #mvbar .mvlang{display:flex;border-radius:25px;border:1px solid #33405a;padding:3px;background:#101829;margin:0;gap:0}
 #mvbar .mvlang button{font:600 13px/1 Arial;color:#afbdd3;border:0;border-radius:22px;height:32px;background:transparent;padding:0 11px;cursor:pointer}
 #mvbar .mvlang button[aria-pressed=true],#mvbar .mvlang .on{background:#dfebff;color:#091122}
 #mvbar :focus-visible{outline:2px solid #8bdcff;outline-offset:3px}
  .verdict{padding:20px 22px;margin:24px 0 16px;line-height:1.55;color:#d7e5f5;background:linear-gradient(110deg,#12293c,#151d37);border:1px solid #304b67;border-radius:17px;font-size:16px;overflow-wrap:anywhere}
 .verdict strong{display:block;color:#94e6dc;font-size:17px;margin-bottom:6px;line-height:1.3}
 @media(max-width:1130px){#mvbar{display:grid;grid-template-columns:1fr auto;gap:5px;padding:12px 0 0}
 #mvbar .mvpaths{grid-column:1/-1;grid-row:2;justify-content:space-between;gap:5px}
 #mvbar .mvpaths a{font-size:14px;min-height:43px}
 #mvbar .mvbrand{font-size:17px}#mvbar .mvlang button{height:33px}}
 @media(max-width:780px){#mvbar .mvpaths{display:grid;grid-template-columns:repeat(3,1fr);gap:0}#mvbar .mvpaths a{justify-content:center}#mvbar .mvpaths a[aria-current]{background:#17273e;border-radius:10px}#mvbar .mvpaths a[aria-current]::after{display:none}}
 @media(max-width:400px){#mvbar .mvpaths a{font-size:13px}}
 @media(max-width:354px){#mvbar .mvpaths{gap:3px}#mvbar .mvpaths a{font-size:12px;letter-spacing:-.02em}}
 `;
  style.textContent += `
 #mvbar .mvMenu{display:none}
 #mvbar .mvpaths{gap:clamp(10px,1.65vw,25px)}
 @media(max-width:1240px){#mvbar{display:grid;grid-template-columns:1fr auto;gap:5px;padding:12px 0 0}#mvbar .mvpaths{grid-column:1/-1;grid-row:2;gap:5px;justify-content:space-between}#mvbar .mvpaths a{font-size:14px}}
 @media(max-width:800px){
 #mvbar{grid-template-columns:minmax(0,1fr) auto auto;gap:9px;align-items:center;padding:10px 0;min-height:63px}
 #mvbar .mvMenu{display:block;grid-column:2;grid-row:1;color:#d1e8ff;border:0;margin:0;padding:0;background:none;width:auto}
 #mvbar .mvMenu summary{cursor:pointer;list-style:none;font:600 14px Arial;padding:9px 3px;color:#c4dbf4;margin:0}
 #mvbar .mvMenu summary::before{content:"☰";margin-right:6px}
 #mvbar .mvMenu[open] summary::before{content:"×"}
 #mvbar .mvlang{grid-column:3;grid-row:1}
 #mvbar .mvlang button{padding:0 9px}#mvbar .mvbrand{font-size:16px;gap:6px}
 #mvbar .mvbrand svg{width:30px}
 #mvbar .mvpaths{display:grid;grid-template-columns:repeat(2,1fr);gap:4px;grid-row:2}
 #mvbar .mvpaths a{justify-content:start;padding-left:14px;font-size:15px;min-height:43px}
 #mvbar:not(:has(.mvMenu[open])) .mvpaths{display:none}
 }
 @media(max-width:370px){#mvbar .mvbrand svg{display:none}#mvbar .mvlang button{padding:0 7px}}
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
    ["pay", "Pay", "Sueldos"],
    ["housing", "Rent or buy", "Vivienda"],
    ["commute", "Commuting costs", "Costo del traslado"],
    ["loans", "Loans", "Préstamos"],
    ["research", "Credit", "Crédito"],
    ["stocks", "Stocks", "Bolsa"],
    ["lab", "What if?", "Simula"],
    ["sql", "SQL", "SQL"],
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
  const menu = document.createElement("details");
  menu.className = "mvMenu";
  menu.innerHTML = '<summary aria-controls="mvLinks"></summary>';
  nav.querySelector(".mvpaths").id = "mvLinks";
  nav.querySelector(".mvpaths").before(menu);
  nav.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) {
      menu.open = false;
      menu.firstElementChild.focus();
    }
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) menu.open = false;
  });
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
    menu.firstElementChild.textContent = es ? "Menú" : "Menu";
    nav.querySelector(".mvbrand span").textContent = es
      ? "Tu dinero"
      : "Money tools";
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
// Share only named calculator values. The fragment stays client-side.
window.MV = (() => {
  const by = (id) => document.getElementById(id),
    es = () => document.documentElement.lang === "es",
    tr = (a, b) => (es() ? b : a);
  const saved = new URLSearchParams(
    location.hash.startsWith("#s?") ? location.hash.slice(3, 2403) : "",
  );
  function restore(ids) {
    for (const id of ids) {
      let el = by(id),
        v = saved.get(id);
      if (!el || v === null) continue;
      if (el.tagName === "SELECT") {
        if ([...el.options].some((o) => o.value === v)) el.value = v;
        continue;
      }
      if (/zip/i.test(id)) {
        if (/^\d{3}(\d\d)?$/.test(v)) el.value = v;
        continue;
      }
      if (!/^-?\d{1,10}(\.\d{1,10})?$/.test(v)) continue;
      if ((el.min !== "" && +v < +el.min) || (el.max !== "" && +v > +el.max))
        continue;
      const old = el.value;
      el.value = v;
      if (!el.validity.valid) el.value = old;
    }
  }
  function collect(ids) {
    return Object.fromEntries(ids.map((id) => [id, by(id)?.value ?? ""]));
  }
  function take(id, msg) {
    const el = by(id);
    if (!el) return;
    let note = by("why-" + id);
    if (!note) {
      note = document.createElement("p");
      note.className = "mvTake";
      note.id = "why-" + id;
      el.before(note);
    }
    note.textContent = msg;
    note.hidden = !msg;
  }
  function share(id, values) {
    const at = by(id);
    if (!at || by("share-" + id)) return;
    const line = document.createElement("div");
    line.id = "share-" + id;
    line.className = "sharing";
    const b = document.createElement("button"),
      message = document.createElement("span");
    b.type = "button";
    b.className = "mvchip";
    message.role = "status";
    line.append(b, message);
    if (at.parentElement.classList.contains("layout") || at.id === "results")
      at.parentElement.after(line);
    else at.after(line);
    const label = () => {
      b.textContent = tr("Copy scenario link", "Copiar enlace del escenario");
      message.textContent = ["payResult", "digest"].includes(id)
        ? tr(
            "Education, pay and tax settings are left out.",
            "Se omiten la escolaridad, el sueldo y los ajustes fiscales.",
          )
        : tr(
            "Anyone with the link can see these inputs.",
            "Quien tenga el enlace verá estos datos.",
          );
    };
    label();
    new MutationObserver(label).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    b.onclick = async () => {
      const v = values();
      if (!v) {
        message.textContent = tr(
          "Check the inputs first.",
          "Revisa los datos primero.",
        );
        return;
      }
      const u = new URL(location.href);
      u.hash = "s?" + new URLSearchParams(v);
      history.replaceState(null, "", u);
      try {
        await navigator.clipboard.writeText(u.href);
        message.textContent = tr(
          "Copied with the displayed inputs.",
          "Enlace copiado con los datos mostrados.",
        );
      } catch {
        message.textContent = tr(
          "Link ready. Copy it from the address bar.",
          "Copia el enlace de la barra del navegador.",
        );
      }
    };
    document.addEventListener("input", label);
  }
  function examples() {
    const zip = by("zip");
    if (!zip) return;
    const row = document.createElement("div");
    row.className = "exZIP";
    zip.closest("label").parentElement.after(row);
    function update() {
      row.textContent = tr("Try an example ZIP", "Prueba un ZIP");
      for (let z of ["92101", "10001", "60601", "77002"]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mvchip";
        b.textContent = z;
        b.onclick = () => {
          zip.value = z;
          zip.dispatchEvent(new Event("input", { bubbles: true }));
        };
        row.append(b);
      }
    }
    new MutationObserver(update).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang"],
    });
    update();
  }
  document.addEventListener("DOMContentLoaded", () => {
    examples();
    const keyboards = () =>
      document
        .querySelectorAll("input[type=number]:not([inputmode])")
        .forEach(
          (el) => (el.inputMode = el.step === "1" ? "numeric" : "decimal"),
        );
    keyboards();
    new MutationObserver(keyboards).observe(
      document.querySelector("main") || document.body,
      { childList: true, subtree: true },
    );
  });
  const css = document.createElement("style");
  css.textContent = `
 :where(a,button,input,select,summary,[tabindex]):focus-visible{outline:3px solid #a5edff!important;outline-offset:3px}
 .sharing,.exZIP{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:#bfcee5;font:14px/1.4 Arial,sans-serif;margin:14px 0}
 .sharing span{flex:1;min-width:155px}
 .mvchip,button.mvchip,a.mvchip{display:inline-block;text-decoration:none;border:1px solid #496382;border-radius:24px;background:#14273e;color:#c6ecff;font:600 14px/1.35 Arial,sans-serif;padding:10px 15px;cursor:pointer;height:auto;min-height:40px;width:auto}
 .mvchip:hover,button.mvchip[aria-pressed=true],a.mvchip:hover{background:#abe9ff;color:#091326}
 .mvTake{color:#96ebdc!important;font:600 16px/1.5 Arial,sans-serif!important;margin:9px 0 14px!important;max-width:72ch}
 #sizes button{font-size:13px;padding:7px 10px;margin:5px 4px 1px 0}
 .caseNotes{margin:32px auto 28px;width:min(100%,1140px);padding:20px;border:1px solid #354563;background:#10192b;border-radius:19px;color:#c6d3e8;font:16px/1.55 Arial,sans-serif;box-sizing:border-box}
 .caseNotes a{color:#a4e0ff;text-decoration:underline}.caseNotes summary{color:#f0f4ff;font-weight:600;cursor:pointer}
 .caseNotes p{margin:12px 0;color:inherit;line-height:1.55}.caseNotes b{color:#99e8db}
 .caseNotes small{display:block;color:#bccce1;font-size:14px;margin:7px 0 0}
 .caseNotes [lang=es],html[lang=es] .caseNotes [lang=en]{display:none}html[lang=es] .caseNotes [lang=es]{display:block}
 .verdict{box-sizing:border-box}.sharing button{flex-shrink:0}
 `;
  document.head.append(css);
  return { saved, restore, collect, take, share, tr };
})();
