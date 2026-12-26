(function () {
  const DATA = window.TEMPLE_DATA;
  let currentLang = "en";
  let currentGuideLang = "en";

  const PAGES = [
    { id: "home", labelKey: "nav_home" },
    { id: "about", labelKey: "nav_about" },
    { id: "gallery", labelKey: "nav_gallery" },
    { id: "notices", labelKey: "nav_notices" },
    { id: "visit", labelKey: "nav_visit" },
    { id: "guide", labelKey: "nav_guide" }
  ];
  let currentPageId = "home";

  const mainView = document.getElementById("main-view");
  const detailView = document.getElementById("event-detail-view");
  const detailCard = document.getElementById("event-detail-card");
  const prevBtn = document.getElementById("prev-event-btn");
  const nextBtn = document.getElementById("next-event-btn");
  const backBtn = document.getElementById("back-to-archive-btn");
  const prevPageBtn = document.getElementById("prev-page-btn");
  const nextPageBtn = document.getElementById("next-page-btn");
  const pageIndicator = document.getElementById("page-indicator");

  const galleryGrid = document.getElementById("gallery-grid");
  const archiveGrid = document.getElementById("event-archive-grid");
  const etiquetteList = document.getElementById("etiquette-list");
  const guideStepsEl = document.getElementById("guide-steps");

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");

  function t(key) {
    return (DATA.i18n[currentLang] && DATA.i18n[currentLang][key]) || DATA.i18n.en[key] || key;
  }

  function applyTranslations() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });
    renderEtiquette();
    renderArchiveCards();
    updatePagePager();
    if (!detailView.hidden) {
      const slug = getEventSlugFromHash();
      if (slug) renderEventDetail(slug);
    }
  }

  function renderEtiquette() {
    const items = DATA.etiquette[currentLang] || DATA.etiquette.en;
    etiquetteList.innerHTML = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  }

  function renderGallery() {
    galleryGrid.innerHTML = DATA.gallery
      .map(
        (item, idx) => `
      <button type="button" class="gallery-item" data-gallery-idx="${idx}">
        <img src="${item.src}" alt="${escapeHtml(item.caption)}" loading="lazy" />
        <div class="gallery-item-caption">${escapeHtml(item.caption)}</div>
      </button>`
      )
      .join("");

    galleryGrid.querySelectorAll(".gallery-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = DATA.gallery[Number(btn.dataset.galleryIdx)];
        lightboxImg.src = item.src;
        lightboxImg.alt = item.caption;
        lightboxCaption.textContent = item.caption;
        lightbox.hidden = false;
      });
    });
  }

  function renderArchiveCards() {
    const isZh = currentLang === "zh";
    archiveGrid.innerHTML = DATA.events
      .map((ev) => {
        const badgeClass = ev.badgeType === "past" ? "badge-past" : "badge-archive";
        const badgeText = isZh ? ev.badgeZh : ev.badgeEn;
        const title = isZh ? ev.titleZh : ev.titleEn;
        const summary = isZh ? ev.summaryZh : ev.summaryEn;
        return `
        <button type="button" class="event-card" data-event-slug="${ev.slug}">
          <img class="event-card-thumb" src="${ev.image}" alt="${escapeHtml(title)}" loading="lazy" />
          <div class="event-card-body">
            <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
            <h4>${escapeHtml(title)}</h4>
            <p class="event-card-meta">${escapeHtml(summary)}</p>
            <span class="event-card-cta">${escapeHtml(t("view_details"))}</span>
          </div>
        </button>`;
      })
      .join("");

    archiveGrid.querySelectorAll(".event-card").forEach((card) => {
      card.addEventListener("click", () => {
        openEventPage(card.dataset.eventSlug);
      });
    });
  }

  function renderGuide(lang) {
    currentGuideLang = lang;
    document.querySelectorAll(".guide-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.guideLang === lang);
    });
    const steps = DATA.guideSteps[lang] || DATA.guideSteps.en;
    guideStepsEl.innerHTML = steps
      .map(
        (step, idx) => `
      <article class="step-card">
        <span class="step-num">${idx + 1}</span>
        <h3>${escapeHtml(step.title)}</h3>
        <p>${escapeHtml(step.body)}</p>
      </article>`
      )
      .join("");
  }

  function renderEventDetail(slug) {
    const index = DATA.events.findIndex((e) => e.slug === slug);
    if (index === -1) {
      showMainView();
      return;
    }

    const ev = DATA.events[index];
    const isZh = currentLang === "zh";
    const badgeClass = ev.badgeType === "past" ? "badge-past" : "badge-archive";

    const title = isZh ? ev.titleZh : ev.titleEn;
    const secondaryTitle = isZh ? ev.titleEn : ev.titleZh;
    const date = isZh ? ev.dateZh : ev.dateEn;
    const intro = isZh ? ev.introZh : ev.introEn;
    const highlights = isZh ? ev.highlightsZh : ev.highlightsEn;
    const highlightsTitle = isZh ? "活动要点" : "Event Highlights";
    const archiveNote = isZh
      ? "注：此页面为早期网站活动存档介绍，非当前开放报名或未来日程。"
      : "Note: This is an archived past notice from the earlier website, not an active registration or future date.";

    detailCard.innerHTML = `
      <img class="detail-hero-img" src="${ev.image}" alt="${escapeHtml(title)}" />
      <div class="detail-content">
        <span class="badge ${badgeClass}">${escapeHtml(isZh ? ev.badgeZh : ev.badgeEn)}</span>
        <h1>${escapeHtml(title)}</h1>
        <div class="detail-meta-row">
          <span>📅 ${escapeHtml(date)}</span>
          <span>📍 ${escapeHtml(ev.location)}</span>
          <span>☸ ${escapeHtml(secondaryTitle)}</span>
        </div>
        <p class="detail-intro">${escapeHtml(intro)}</p>
        <div class="detail-highlights">
          <h3>${escapeHtml(highlightsTitle)}</h3>
          <ul>
            ${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}
          </ul>
        </div>
        <p class="detail-archive-note">${escapeHtml(archiveNote)}</p>
      </div>
    `;

    const prevEv = DATA.events[(index - 1 + DATA.events.length) % DATA.events.length];
    const nextEv = DATA.events[(index + 1) % DATA.events.length];
    prevBtn.textContent = `← ${isZh ? prevEv.titleZh : prevEv.titleEn}`;
    nextBtn.textContent = `${isZh ? nextEv.titleZh : nextEv.titleEn} →`;
    prevBtn.onclick = () => openEventPage(prevEv.slug);
    nextBtn.onclick = () => openEventPage(nextEv.slug);

    mainView.hidden = true;
    detailView.hidden = false;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updatePagePager() {
    const idx = PAGES.findIndex((p) => p.id === currentPageId);
    const safeIdx = idx === -1 ? 0 : idx;
    pageIndicator.textContent = `${safeIdx + 1} / ${PAGES.length}`;

    if (safeIdx > 0) {
      const prev = PAGES[safeIdx - 1];
      prevPageBtn.disabled = false;
      prevPageBtn.textContent = `← ${t("prev_label")}: ${t(prev.labelKey)}`;
      prevPageBtn.onclick = () => navigateToPage(prev.id);
    } else {
      prevPageBtn.disabled = true;
      prevPageBtn.textContent = `← ${t("prev_label")}`;
      prevPageBtn.onclick = null;
    }

    if (safeIdx < PAGES.length - 1) {
      const next = PAGES[safeIdx + 1];
      nextPageBtn.disabled = false;
      nextPageBtn.textContent = `${t("next_label")}: ${t(next.labelKey)} →`;
      nextPageBtn.onclick = () => navigateToPage(next.id);
    } else {
      const home = PAGES[0];
      nextPageBtn.disabled = false;
      nextPageBtn.textContent = `${t("nav_home")} ↺`;
      nextPageBtn.onclick = () => navigateToPage(home.id);
    }
  }

  function showPage(pageId) {
    const validPage = PAGES.some((p) => p.id === pageId) ? pageId : "home";
    currentPageId = validPage;
    detailView.hidden = true;
    mainView.hidden = false;

    document.querySelectorAll(".page-section").forEach((section) => {
      section.classList.toggle("active-page", section.dataset.page === validPage);
    });

    document.querySelectorAll(".main-nav a[data-page-link]").forEach((link) => {
      link.classList.toggle("active", link.dataset.pageLink === validPage);
    });

    updatePagePager();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function navigateToPage(pageId) {
    window.location.hash = `#${pageId}`;
  }

  function showMainView() {
    showPage(currentPageId);
  }

  function openEventPage(slug) {
    window.location.hash = `#event/${slug}`;
  }

  function getEventSlugFromHash() {
    const match = window.location.hash.match(/^#event\/([a-z0-9-]+)$/);
    return match ? match[1] : null;
  }

  function handleHashChange() {
    const slug = getEventSlugFromHash();
    if (slug) {
      document.querySelectorAll(".main-nav a[data-page-link]").forEach((link) => {
        link.classList.toggle("active", link.dataset.pageLink === "notices");
      });
      renderEventDetail(slug);
      return;
    }

    const rawHash = window.location.hash.replace(/^#/, "");
    const targetPage = PAGES.some((p) => p.id === rawHash) ? rawHash : "home";
    showPage(targetPage);
  }

  function escapeHtml(str) {
    return String(str)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  // Event listeners
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentLang = btn.dataset.lang;
      document.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", b === btn));
      applyTranslations();
      renderGuide(currentLang);
    });
  });

  document.querySelectorAll(".guide-tab").forEach((tab) => {
    tab.addEventListener("click", () => renderGuide(tab.dataset.guideLang));
  });

  backBtn.addEventListener("click", () => {
    navigateToPage("notices");
  });

  document.querySelectorAll(".main-nav a, #brand-home-link").forEach((link) => {
    link.addEventListener("click", () => {
      if (!detailView.hidden) {
        detailView.hidden = true;
        mainView.hidden = false;
      }
    });
  });

  lightboxClose.addEventListener("click", () => {
    lightbox.hidden = true;
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) lightbox.hidden = true;
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) lightbox.hidden = true;
  });

  window.addEventListener("hashchange", handleHashChange);

  // Initial render
  renderGallery();
  applyTranslations();
  renderGuide(currentGuideLang);
  handleHashChange();
})();
