(function () {
  let initPromise;
  let enabled = false;

  async function init() {
    if (initPromise) return initPromise;
    initPromise = ping()
      .then((ok) => {
        enabled = ok;
        return enabled;
      })
      .catch(() => {
        enabled = false;
        return false;
      });
    return initPromise;
  }

  async function ping() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200);
    try {
      const res = await fetch("/api/health", { signal: controller.signal });
      return res.ok;
    } catch (error) {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function request(path, options) {
    const res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options
    });
    if (!res.ok) {
      throw new Error("API request failed");
    }
    return res.json();
  }

  async function getData() {
    return request("/api/data");
  }

  async function list(resource) {
    return request(`/api/${resource}`);
  }

  async function create(resource, payload) {
    return request(`/api/${resource}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  async function update(resource, id, payload) {
    return request(`/api/${resource}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
  }

  async function remove(resource, id) {
    return request(`/api/${resource}/${id}`, { method: "DELETE" });
  }

  async function getSettings() {
    return request("/api/settings");
  }

  async function saveSettings(payload) {
    return request("/api/settings", {
      method: "PUT",
      body: JSON.stringify(payload)
    });
  }

  async function upload(file) {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: form });
    if (!res.ok) throw new Error("Upload failed");
    return res.json();
  }

  window.SGApi = {
    init,
    get enabled() {
      return enabled;
    },
    getData,
    list,
    create,
    update,
    remove,
    getSettings,
    saveSettings,
    upload
  };

  window.SGDataSource = {
    async load() {
      const apiReady = await init();
      if (apiReady) {
        return getData();
      }
      if (window.SGStorage) return window.SGStorage.load();
      return window.SG_DATA;
    }
  };
})();


