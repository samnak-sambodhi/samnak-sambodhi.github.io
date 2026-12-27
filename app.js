(function () {
  const DATA = window.TEMPLE_DATA;
  const LANGS = ["en", "zh", "ms", "my"];
  const LOCALE = { en: "en-GB", zh: "zh-CN", ms: "ms-MY", my: "my-MM-u-nu-mymr" };
  const STICKS = [0, 0, 3, 3, 3, 4]; // sticks placed at each guide step
  const TITLES = { home: "nav_home", visit: "nav_visit", guide: "nav_guide", activities: "nav_activities", about: "nav_about", photos: "nav_gallery", contact: "nav_contact" };
  const PAGES = Object.keys(TITLES);
  const $ = (id) => document.getElementById(id);

  // Storage can be blocked (private mode), so never depend on it.
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }
  };

  // Language: ?lang= link first, then the visitor's last choice, then the browser.
  function pickLang() {
    const wanted = [new URLSearchParams(location.search).get("lang"), store.get("lang"), ...(navigator.languages || [])];
    for (const w of wanted) {
      const code = (w || "").slice(0, 2).toLowerCase();
      if (LANGS.includes(code)) return code;
    }
    return "en";
  }

  let lang = pickLang();
  let step = -1;
  let photo = 0;

  const t = (key) => DATA.i18n[lang][key] ?? DATA.i18n.en[key] ?? key;
  const num = (n) => new Intl.NumberFormat(LOCALE[lang]).format(n);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const date = (iso) => new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));

  function render() {
    document.documentElement.lang = { zh: "zh-CN", my: "my" }[lang] || lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    document.querySelectorAll("[data-i18n-label]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nLabel)));
    document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $("copy-status").textContent = "";

    $("etiquette").innerHTML = DATA.etiquette[lang].map((x) => `<li>${esc(x)}</li>`).join("");
    $("steps").innerHTML = DATA.guideSteps[lang].map((s, i) => `
      <li><button type="button" data-step="${i}">
        <span class="step-title">${esc(s.title)}</span>
        <span class="step-body">${esc(s.body)}</span>
        ${STICKS[i] ? `<span class="step-count">${esc(t("step_sticks").replace("{n}", num(STICKS[i])))}</span>` : ""}
      </button></li>`).join("");
    $("events").innerHTML = DATA.events.map((e) => `
      <li><a href="#event/${e.slug}">
        <img src="${e.image}" alt="" loading="lazy" />
        <span><strong>${esc(e.title[lang])}</strong><time datetime="${e.date}">${esc(date(e.date))}</time></span>
      </a></li>`).join("");
    $("gallery").innerHTML = DATA.gallery.map((g, i) => `
      <li><button type="button" data-photo="${i}">
        <img src="${g.src}" alt="" loading="lazy" /><span>${esc(g.caption[lang])}</span>
      </button></li>`).join("");

    showStep(step);
    status();
    route(false);
  }

  function showStep(i) {
    step = i;
    const lit = STICKS.slice(0, i + 1).reduce((a, b) => a + b, 0);
    [...$("sticks").children].forEach((s, n) => s.classList.toggle("lit", n < lit));
    document.querySelectorAll("[data-step]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.step) === i));
    $("count").textContent = t("sticks_placed").replace("{n}", num(lit));
  }

  function status() {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Kuala_Lumpur" }).format(new Date()));
    const open = hour >= 7 && hour < 19;
    $("open-status").textContent = t(open ? "open_now" : "closed_now");
    $("open-status").className = open ? "open" : "closed";
  }

  function route(move) {
    const hash = location.hash.slice(1);
    const ev = DATA.events.find((e) => hash === `event/${e.slug}`);
    // "#past" is a spot inside the activities page; anything unknown goes home.
    const page = ev ? "activities" : hash === "past" ? "activities" : PAGES.includes(hash) ? hash : "home";

    PAGES.forEach((id) => ($(id).hidden = !!ev || id !== page));
    $("event-view").hidden = !ev;
    document.querySelectorAll("#nav a").forEach((a) => {
      if (a.hash === `#${page}`) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    const i = PAGES.indexOf(page);
    const link = (el, id, text) => {
      el.hidden = !id;
      if (id) { el.href = `#${id}`; el.textContent = text(t(TITLES[id])); }
    };
    document.querySelector(".pager").hidden = !!ev;
    link($("page-prev"), PAGES[i - 1], (name) => `← ${t("page_prev")}: ${name}`);
    link($("page-next"), PAGES[i + 1], (name) => `${t("page_next")}: ${name} →`);
    $("page-count").textContent = `${num(i + 1)} / ${num(PAGES.length)}`;

    if (ev) {
      $("event-view").innerHTML = `
        <p><a class="btn" href="#past">${esc(t("back"))}</a></p>
        <h1 tabindex="-1">${esc(ev.title[lang])}</h1>
        <p><time datetime="${ev.date}">${esc(date(ev.date))}</time></p>
        <img src="${ev.image}" alt="" />
        <p>${esc(ev.text[lang])}</p>
        <ul>${ev.points[lang].map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
    }
    if (!move) return;
    scrollTo({ top: 0, behavior: "instant" });
    if (hash === "past") $("past").scrollIntoView({ behavior: "instant" });
    (ev ? $("event-view").querySelector("h1") : $("main")).focus({ preventScroll: true });
  }

  function showPhoto(i) {
    photo = (i + DATA.gallery.length) % DATA.gallery.length;
    const g = DATA.gallery[photo];
    $("lb-img").src = g.src;
    $("lb-img").alt = g.caption[lang];
    $("lb-cap").textContent = g.caption[lang];
  }

  function setMenu(open) {
    $("menu-btn").setAttribute("aria-expanded", open);
    $("nav").classList.toggle("open", open);
  }

  function setSize(big) {
    document.documentElement.classList.toggle("big", big);
    $("size-btn").setAttribute("aria-pressed", big);
  }

  $("sticks").innerHTML = "<i></i>".repeat(13);

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang],[data-step],[data-photo]");
    if (!b) return;
    if (b.dataset.lang) {
      lang = b.dataset.lang;
      store.set("lang", lang);
      const url = new URL(location.href);
      url.searchParams.set("lang", lang);
      history.replaceState(null, "", url);
      render();
    } else if (b.dataset.step) {
      showStep(Number(b.dataset.step));
    } else {
      showPhoto(Number(b.dataset.photo));
      $("lightbox").showModal();
    }
  });

  $("lb-prev").addEventListener("click", () => showPhoto(photo - 1));
  $("lb-next").addEventListener("click", () => showPhoto(photo + 1));
  $("lightbox").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showPhoto(photo - 1);
    if (e.key === "ArrowRight") showPhoto(photo + 1);
  });
  $("menu-btn").addEventListener("click", () => setMenu($("menu-btn").getAttribute("aria-expanded") !== "true"));
  $("nav").addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  $("size-btn").addEventListener("click", () => {
    const big = !document.documentElement.classList.contains("big");
    setSize(big);
    store.set("big", big ? "1" : "");
  });
  $("copy-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("address").textContent);
      $("copy-status").textContent = t("copied");
    } catch {
      getSelection().selectAllChildren($("address"));
    }
  });
  addEventListener("hashchange", () => route(true));

  setSize(store.get("big") === "1");
  render();
  if (location.hash) route(true);
  setInterval(status, 60000);
})();
