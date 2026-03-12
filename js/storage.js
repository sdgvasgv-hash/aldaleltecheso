// Storage helpers to persist admin edits in the browser.
(function () {
  const STORAGE_KEY = "sg-data";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    return clone(window.SG_DATA);
  }

  function save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function reset() {
    localStorage.removeItem(STORAGE_KEY);
  }

  window.SGStorage = {
    load,
    save,
    reset,
    clone
  };
})();


