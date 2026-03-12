// تفاعلات الموقع وعرض البيانات (نسخة عربية)
(async function () {
  const data = window.SGDataSource
    ? await window.SGDataSource.load()
    : window.SGStorage
    ? window.SGStorage.load()
    : window.SG_DATA;

  const page = document.body.getAttribute("data-page") || "";

  const settings = data.settings || {};
  const company = data.company || {};

  const siteInfo = {
    companyName: settings.companyName || company.name || "الدليل الذكي",
    tagline: settings.tagline || company.tagline || "شركة تقنية وأنظمة أمنية",
    phone: settings.phone || company.phone || "",
    email: settings.email || company.email || "",
    address: settings.address || company.address || "",
    logo: settings.logo || "",
    heroImage: settings.heroImage || "",
    primaryColor: settings.primaryColor || "#0b1736",
    accentColor: settings.accentColor || "#d72638",
    galleryImages: settings.galleryImages || []
  };

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }

  function field(item, key) {
    return item[`${key}Ar`] || item[key] || "";
  }

  function listField(item, key) {
    return item[`${key}Ar`] || item[key] || [];
  }

  function hasImage(value) {
    return typeof value === "string" && value.trim().length > 0;
  }

  function bindImageFallbacks() {
    qsa("img[data-hide-on-error]").forEach((img) => {
      if (img.dataset.fallbackBound) return;
      img.dataset.fallbackBound = "1";
      img.addEventListener(
        "error",
        () => {
          const galleryItem = img.closest(".gallery-item");
          if (galleryItem) {
            galleryItem.remove();
            return;
          }
          const card = img.closest(".card");
          if (card) {
            card.classList.add("no-media");
          }
          img.remove();
        },
        { once: true }
      );
    });
  }

  function applyGlobalReveals() {
    qsa(".page-hero, .section, .detail-grid").forEach((el) => {
      el.classList.add("reveal");
    });
    qsa(".grid, .stats, .footer-grid").forEach((el) => {
      el.classList.add("reveal-grid");
    });
  }

  function setupNav() {
    const toggle = qs(".nav-toggle");
    const header = qs(".site-header");
    if (!toggle || !header) return;

    toggle.addEventListener("click", () => {
      header.classList.toggle("nav-open");
    });

    qsa(".site-nav a").forEach((link) => {
      link.addEventListener("click", () => header.classList.remove("nav-open"));
    });
  }

  function setYear() {
    const year = qs("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
  }

  function applySettings() {
    qsa("[data-company-name]").forEach((el) => {
      el.textContent = siteInfo.companyName;
    });

    qsa("[data-company-tagline]").forEach((el) => {
      el.textContent = siteInfo.tagline;
    });

    qsa("[data-company-phone]").forEach((el) => {
      el.textContent = siteInfo.phone;
    });

    qsa("[data-company-email]").forEach((el) => {
      el.textContent = siteInfo.email;
    });

    qsa("[data-company-address]").forEach((el) => {
      el.textContent = siteInfo.address;
    });

    const logoWraps = qsa("[data-logo-wrap]");
    const logoImgs = qsa("[data-company-logo]");
    const initials = qsa("[data-company-initials]");

    if (siteInfo.logo) {
      logoImgs.forEach((img) => {
        img.src = siteInfo.logo;
      });
      logoWraps.forEach((wrap) => wrap.classList.add("has-image"));
      initials.forEach((span) => {
        span.style.display = "none";
      });
    } else {
      logoWraps.forEach((wrap) => wrap.classList.remove("has-image"));
      initials.forEach((span) => {
        span.style.display = "block";
      });
    }

    document.documentElement.style.setProperty("--navy", siteInfo.primaryColor);
    document.documentElement.style.setProperty("--navy-2", siteInfo.primaryColor);
    document.documentElement.style.setProperty("--navy-3", siteInfo.primaryColor);
    document.documentElement.style.setProperty("--red", siteInfo.accentColor);
    document.documentElement.style.setProperty("--red-2", siteInfo.accentColor);

    const hero = qs(".hero");
    if (hero && siteInfo.heroImage) {
      hero.style.backgroundImage = `linear-gradient(120deg, rgba(11, 23, 54, 0.85), rgba(19, 47, 109, 0.8)), url('${siteInfo.heroImage}')`;
      hero.style.backgroundSize = "cover";
      hero.style.backgroundPosition = "center";
    }

    renderGallery();
  }

  function renderGallery() {
    const grid = qs("#galleryGrid");
    if (!grid) return;
    const images = (siteInfo.galleryImages || []).filter(hasImage);
    if (!images.length) {
      grid.innerHTML = `<div class="empty">لا توجد صور بعد</div>`;
      return;
    }
    grid.innerHTML = images
      .map(
        (img) => `
          <div class="gallery-item">
            <img src="${img}" alt="معرض الصور" data-hide-on-error>
          </div>
        `
      )
      .join("");
    bindImageFallbacks();
  }

  function renderFeaturedProducts() {
    const target = qs("#featuredProducts");
    if (!target) return;
    const items = data.products.slice(0, 3);
    target.innerHTML = items.map(productCard).join("");
    bindImageFallbacks();
  }

  function renderFeaturedServices() {
    const target = qs("#featuredServices");
    if (!target) return;
    const items = data.services.slice(0, 3);
    target.innerHTML = items.map(serviceCard).join("");
    bindImageFallbacks();
  }

  function renderProductsPage() {
    const grid = qs("#productGrid");
    const filters = qs("#productFilters");
    const tagsWrap = qs("#productTags");
    const search = qs("#productSearch");
    if (!grid || !filters || !tagsWrap || !search) return;

    const ALL_KEY = "__all__";

    const state = {
      category: ALL_KEY,
      tag: ALL_KEY,
      query: ""
    };

    const categories = Array.from(new Set(data.products.map((p) => field(p, "category"))));
    const tags = Array.from(
      new Set(
        data.products.flatMap((product) => listField(product, "tags"))
      )
    );

    function buildFilters() {
      const items = [ALL_KEY].concat(categories);
      filters.innerHTML = items
        .map((cat) => {
          const label = cat === ALL_KEY ? "الكل" : cat;
          return `<button class="chip ${cat === state.category ? "active" : ""}" data-filter="${cat}">${label}</button>`;
        })
        .join("");
    }

    function buildTags() {
      const items = [ALL_KEY].concat(tags);
      tagsWrap.innerHTML = items
        .map((tag) => {
          const label = tag === ALL_KEY ? "الكل" : tag;
          return `<button class="chip ${tag === state.tag ? "active" : ""}" data-tag="${tag}">${label}</button>`;

        })
        .join("");
    }

    function matchesQuery(product) {
      if (!state.query) return true;
      const query = state.query.toLowerCase();
      const fields = [
        product.name,
        product.nameAr,
        product.description,
        product.descriptionAr,
        ...(product.tags || []),
        ...(product.tagsAr || []),
        ...(product.specs || []),
        ...(product.specsAr || [])
      ];
      const pool = fields.filter(Boolean).join(" ").toLowerCase();
      return pool.includes(query);
    }

    function render() {
      let items = data.products.slice();
      if (state.category !== ALL_KEY) {
        items = items.filter((product) => field(product, "category") === state.category);
      }
      if (state.tag !== ALL_KEY) {
        items = items.filter((product) => listField(product, "tags").includes(state.tag));
      }
      if (state.query) {
        items = items.filter(matchesQuery);
      }

      grid.innerHTML = items.length
        ? items.map(productCard).join("")
        : `<div class="empty">لا توجد منتجات مطابقة</div>`;
      bindImageFallbacks();
    }

    filters.addEventListener("click", (event) => {
      const btn = event.target.closest(".chip");
      if (!btn) return;
      state.category = btn.dataset.filter;
      buildFilters();
      render();
    });

    tagsWrap.addEventListener("click", (event) => {
      const btn = event.target.closest(".chip");
      if (!btn) return;
      state.tag = btn.dataset.tag;
      buildTags();
      render();
    });

    search.addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      render();
    });

    buildFilters();
    buildTags();
    render();
  }

  function renderProductDetails() {
    const wrap = qs("#productDetail");
    if (!wrap) return;
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id");
    const product = data.products.find((item) => item.id === id) || data.products[0];
    const specs = listField(product, "specs");
    const tags = listField(product, "tags");
    const hasMedia = hasImage(product.image);
    const mediaMarkup = hasMedia
      ? `
      <div class="detail-media">
        <img src="${product.image}" alt="${field(product, "name")}" data-hide-on-error>
      </div>
    `
      : "";

    wrap.innerHTML = `
      ${mediaMarkup}
      <div class="detail-content">
        <div class="badge">${field(product, "category")}</div>
        <h1>${field(product, "name")}</h1>
        <p>${field(product, "description")}</p>
        <h3>المواصفات الفنية</h3>
        <ul>
          ${specs.map((spec) => `<li>${spec}</li>`).join("")}
        </ul>
        <div class="tag-row">
          <strong>الوسوم</strong>
          <div class="tag-wrap">
            ${tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
          </div>
        </div>
        <div class="detail-actions">
          <a class="btn btn-primary" href="contact.html">اطلب عرض سعر</a>
          <a class="btn btn-outline" href="products.html">العودة للمنتجات</a>
        </div>
      </div>
    `;
    bindImageFallbacks();
  }

  function renderServicesPage() {
    const grid = qs("#servicesGrid");
    if (!grid) return;
    grid.innerHTML = data.services.map(serviceCard).join("");
    bindImageFallbacks();
  }

  function renderProjectsPage() {
    const grid = qs("#projectsGrid");
    const tagsWrap = qs("#projectTags");
    const search = qs("#projectSearch");
    if (!grid || !tagsWrap || !search) return;

    const ALL_KEY = "__all__";

    const state = {
      tag: ALL_KEY,
      query: ""
    };

    const tags = Array.from(
      new Set(
        data.projects.flatMap((project) => listField(project, "tags"))
      )
    );

    function buildTags() {
      const items = [ALL_KEY].concat(tags);
      tagsWrap.innerHTML = items
        .map((tag) => {
          const label = tag === ALL_KEY ? "الكل" : tag;
          return `<button class="chip ${tag === state.tag ? "active" : ""}" data-tag="${tag}">${label}</button>`;

        })
        .join("");
    }

    function matchesQuery(project) {
      if (!state.query) return true;
      const query = state.query.toLowerCase();
      const fields = [
        project.title,
        project.titleAr,
        project.description,
        project.descriptionAr,
        project.location,
        project.locationAr,
        ...(project.tags || []),
        ...(project.tagsAr || [])
      ];
      const pool = fields.filter(Boolean).join(" ").toLowerCase();
      return pool.includes(query);
    }

    function render() {
      let items = data.projects.slice();
      if (state.tag !== ALL_KEY) {
        items = items.filter((project) => listField(project, "tags").includes(state.tag));
      }
      if (state.query) {
        items = items.filter(matchesQuery);
      }

      grid.innerHTML = items.length
        ? items.map(projectCard).join("")
        : `<div class="empty">لا توجد مشاريع مطابقة</div>`;
      bindImageFallbacks();
    }

    tagsWrap.addEventListener("click", (event) => {
      const btn = event.target.closest(".chip");
      if (!btn) return;
      state.tag = btn.dataset.tag;
      buildTags();
      render();
    });

    search.addEventListener("input", (event) => {
      state.query = event.target.value.trim();
      render();
    });

    buildTags();
    render();
  }

  function productCard(product) {
    const tags = listField(product, "tags").slice(0, 3);
    const hasMedia = hasImage(product.image);
    const mediaMarkup = hasMedia
      ? `<img src="${product.image}" alt="${field(product, "name")}" data-hide-on-error>`
      : "";
    return `
      <article class="card product-card${hasMedia ? "" : " no-media"}">
        ${mediaMarkup}
        <div class="card-body">
          <div class="badge">${field(product, "category")}</div>
          <h3>${field(product, "name")}</h3>
          <p>${field(product, "description")}</p>
          <div class="tag-wrap">
            ${tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
          </div>
          <a class="text-link" href="product-details.html?id=${product.id}">عرض التفاصيل</a>
        </div>
      </article>
    `;
  }

  function serviceCard(service) {
    const hasMedia = hasImage(service.image);
    const mediaMarkup = hasMedia
      ? `<img src="${service.image}" alt="${field(service, "title")}" data-hide-on-error>`
      : "";
    return `
      <article class="card service-card${hasMedia ? "" : " no-media"}">
        ${mediaMarkup}
        <div class="card-body">
          <h3>${field(service, "title")}</h3>
          <p>${field(service, "description")}</p>
        </div>
      </article>
    `;
  }

  function projectCard(project) {
    const images = (project.images || []).filter(hasImage);
    const cover = images[0];
    const thumbs = images.slice(0, 2);
    const tags = listField(project, "tags").slice(0, 3);
    const hasMedia = Boolean(cover);
    const mediaMarkup = hasMedia
      ? `<img src="${cover}" alt="${field(project, "title")}" data-hide-on-error>`
      : "";
    const thumbsMarkup = thumbs.length
      ? `
          <div class="thumbs">
            ${thumbs.map((img) => `<img src="${img}" alt="${field(project, "title")}" data-hide-on-error>`).join("")}
          </div>
        `
      : "";
    return `
      <article class="card project-card${hasMedia ? "" : " no-media"}">
        ${mediaMarkup}
        <div class="card-body">
          <div class="meta">${field(project, "location")}</div>
          <h3>${field(project, "title")}</h3>
          <p>${field(project, "description")}</p>
          <div class="tag-wrap">
            ${tags.map((tag) => `<span class="tag">${tag}</span>`).join("")}
          </div>
          ${thumbsMarkup}
        </div>
      </article>
    `;
  }

  function setupContactForm() {
    const form = qs("#contactForm");
    const note = qs("#contactNote");
    if (!form || !note) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      note.textContent = "شكرًا لك! تم إرسال رسالتك وسيرد فريقنا خلال يوم عمل واحد.";
      note.classList.add("visible");
      form.reset();
    });
  }

  function enableAnimations() {
    if (document.body.classList.contains("is-loaded")) return;
    requestAnimationFrame(() => {
      document.body.classList.add("is-loaded");
    });
  }

  function setupPageTransitions() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
        return;
      }
      if (link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      document.body.classList.add("is-exiting");
      setTimeout(() => {
        window.location.href = url.href;
      }, 220);
    });

    window.addEventListener("pageshow", () => {
      document.body.classList.remove("is-exiting");
    });
  }

  function renderPage() {
    if (page === "home") {
      renderFeaturedProducts();
      renderFeaturedServices();
      renderGallery();
    }

    if (page === "products") {
      renderProductsPage();
    }

    if (page === "product-details") {
      renderProductDetails();
    }

    if (page === "services") {
      renderServicesPage();
    }

    if (page === "projects") {
      renderProjectsPage();
    }
  }

  setupNav();
  setYear();
  applySettings();
  applyGlobalReveals();
  setupPageTransitions();
  setupContactForm();
  renderPage();
  enableAnimations();
})();







