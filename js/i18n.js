(function () {
  const STORAGE_KEY = "sg-lang";
  const DEFAULT_LANG = "en";

  function getLang() {
    return localStorage.getItem(STORAGE_KEY) || DEFAULT_LANG;
  }

  function setLang(lang) {
    localStorage.setItem(STORAGE_KEY, lang);
    apply(lang);
    document.dispatchEvent(new CustomEvent("sg-lang-change", { detail: { lang } }));
  }

  function apply(lang) {
    const dict = (window.SG_I18N && window.SG_I18N[lang]) || {};
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (dict[key]) {
        el.setAttribute("placeholder", dict[key]);
      }
    });

    document.querySelectorAll("[data-i18n-value]").forEach((el) => {
      const key = el.getAttribute("data-i18n-value");
      if (dict[key]) {
        el.setAttribute("value", dict[key]);
      }
    });

    const toggle = document.querySelector("[data-lang-toggle]");
    if (toggle) {
      toggle.textContent = lang === "ar" ? "English" : "العربية";
    }
  }

  function initToggle() {
    const toggle = document.querySelector("[data-lang-toggle]");
    if (!toggle) return;
    toggle.addEventListener("click", () => {
      const next = getLang() === "ar" ? "en" : "ar";
      setLang(next);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const lang = getLang();
    apply(lang);
    initToggle();
  });

  window.SGI18n = {
    getLang,
    setLang,
    apply
  };
})();


