// Admin dashboard interactions (Arabic-ready)
(async function () {
  const page = document.body.getAttribute("data-page") || "";
  const AUTH_KEY = "sg-admin-auth";
  const DEFAULT_USER = {
    email: "admin@smartguide.com",
    password: "SmartGuide2026"
  };

  const apiReady = window.SGApi ? await window.SGApi.init() : false;

  function qs(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function qsa(selector, scope) {
    return Array.from((scope || document).querySelectorAll(selector));
  }

  function isAuthed() {
    return sessionStorage.getItem(AUTH_KEY) === "true";
  }

  function requireAuth() {
    if (!isAuthed()) {
      window.location.href = "login.html";
    }
  }

  function setAuth() {
    sessionStorage.setItem(AUTH_KEY, "true");
  }

  function clearAuth() {
    sessionStorage.removeItem(AUTH_KEY);
  }

  function setActiveNav() {
    const path = window.location.pathname.split("/").pop();
    qsa(".admin-nav a").forEach((link) => {
      if (link.getAttribute("href") === path) {
        link.classList.add("active");
      }
    });
  }

  function bindLogout() {
    const btn = qs("#logoutBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      clearAuth();
      window.location.href = "login.html";
    });
  }

  function bindResetData() {
    const btn = qs("#resetDataBtn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const ok = confirm("سيتم مسح البيانات المحلية المحفوظة وتحديثها من الملف. هل تريد المتابعة؟");
      if (!ok) return;
      if (window.SGStorage) {
        window.SGStorage.reset();
      }
      window.location.reload();
    });
  }

  function slugify(value) {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }

  function parseLines(value) {
    return value
      .split(/\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function parseList(value) {
    return value
      .split(/\n|,/) 
      .map((item) => item.trim())
      .filter(Boolean);
  }


  function dataStore() {
    const data = window.SGStorage.load();
    return {
      get() {
        return data;
      },
      save(next) {
        window.SGStorage.save(next);
      }
    };
  }

  async function uploadImage(file) {
    if (apiReady && window.SGApi) {
      const result = await window.SGApi.upload(file);
      return result.url;
    }
    return readFile(file);
  }

  function initLogin() {
    const form = qs("#loginForm");
    const note = qs("#loginNote");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = qs("#loginEmail").value.trim();
      const password = qs("#loginPassword").value.trim();

      if (email === DEFAULT_USER.email && password === DEFAULT_USER.password) {
        setAuth();
        window.location.href = "dashboard.html";
        return;
      }

      note.textContent = "بيانات الدخول غير صحيحة. استخدم admin@smartguide.com / SmartGuide2026";
      note.classList.add("visible");
    });
  }

  async function initDashboard() {
    let products = [];
    let services = [];
    let projects = [];

    if (apiReady && window.SGApi) {
      [products, services, projects] = await Promise.all([
        window.SGApi.list("products"),
        window.SGApi.list("services"),
        window.SGApi.list("projects")
      ]);
    } else {
      const store = dataStore();
      const data = store.get();
      products = data.products;
      services = data.services;
      projects = data.projects;
    }

    const productCount = qs("#productCount");
    const serviceCount = qs("#serviceCount");
    const projectCount = qs("#projectCount");

    if (productCount) productCount.textContent = products.length;
    if (serviceCount) serviceCount.textContent = services.length;
    if (projectCount) projectCount.textContent = projects.length;
  }

  async function initProducts() {
    const store = dataStore();
    const form = qs("#productForm");
    const list = qs("#productList");
    const note = qs("#productNote");

    if (!form || !list) return;

    async function loadProducts() {
      if (apiReady && window.SGApi) {
        return window.SGApi.list("products");
      }
      return store.get().products;
    }

    let products = await loadProducts();

    function render() {
      list.innerHTML = products
        .map(
          (product) => `
            <tr>
              <td>${product.name}</td>
              <td>${product.category}</td>
              <td>${(product.specs || []).length}</td>
              <td>
                <button class="btn btn-sm" data-edit="${product.id}">تعديل</button>
                <button class="btn btn-sm btn-outline" data-delete="${product.id}">حذف</button>
              </td>
            </tr>
          `
        )
        .join("");
    }

    function resetForm() {
      form.reset();
      qs("#productId").value = "";
      qs("#productSubmit").textContent = "حفظ المنتج";
    }

    list.addEventListener("click", (event) => {
      const editId = event.target.getAttribute("data-edit");
      const deleteId = event.target.getAttribute("data-delete");

      if (editId) {
        const item = products.find((product) => product.id === editId);
        if (!item) return;
        qs("#productId").value = item.id;
        qs("#productName").value = item.name;
        qs("#productCategory").value = item.category;
        qs("#productDescription").value = item.description;
        qs("#productSpecs").value = (item.specs || []).join("\n");
        qs("#productTags").value = (item.tags || []).join(", ");
        qs("#productImageUrl").value = item.image && item.image.startsWith("data:") ? "" : item.image;
        qs("#productSubmit").textContent = "تحديث المنتج";
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      if (deleteId) {
        (async () => {
          if (apiReady && window.SGApi) {
            await window.SGApi.remove("products", deleteId);
          } else {
            const data = store.get();
            data.products = data.products.filter((product) => product.id !== deleteId);
            store.save(data);
          }
          products = await loadProducts();
          render();
        })();
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const idField = qs("#productId");
      const name = qs("#productName").value.trim();
      const category = qs("#productCategory").value.trim();
      const description = qs("#productDescription").value.trim();
      const specs = parseLines(qs("#productSpecs").value);
      const tags = parseList(qs("#productTags").value);
      const imageUrl = qs("#productImageUrl").value.trim();
      const file = qs("#productImageFile").files[0];

      let image = imageUrl;

      if (file) {
        image = await uploadImage(file);
      }

      if (!name || !category || !description) {
        note.textContent = "يرجى إدخال اسم المنتج والفئة والوصف.";
        note.classList.add("visible");
        return;
      }

      const payload = {
        id: idField.value || slugify(name) || `product-${Date.now()}`,
        name,
        nameAr: name,
        category,
        categoryAr: category,
        description,
        descriptionAr: description,
        specs,
        specsAr: specs,
        tags,
        tagsAr: tags,
        image
      };

      if (apiReady && window.SGApi) {
        if (idField.value) {
          await window.SGApi.update("products", payload.id, payload);
        } else {
          await window.SGApi.create("products", payload);
        }
      } else {
        const data = store.get();
        const index = data.products.findIndex((product) => product.id === payload.id);
        if (index > -1) {
          data.products[index] = payload;
        } else {
          data.products.push(payload);
        }
        store.save(data);
      }

      products = await loadProducts();
      render();
      resetForm();
      note.textContent = "تم الحفظ بنجاح.";
      note.classList.add("visible");
    });

    qs("#productReset").addEventListener("click", () => {
      resetForm();
    });

    render();
  }

  async function initServices() {
    const store = dataStore();
    const form = qs("#serviceForm");
    const list = qs("#serviceList");
    const note = qs("#serviceNote");

    if (!form || !list) return;

    async function loadServices() {
      if (apiReady && window.SGApi) {
        return window.SGApi.list("services");
      }
      return store.get().services;
    }

    let services = await loadServices();

    function render() {
      list.innerHTML = services
        .map(
          (service) => `
            <tr>
              <td>${service.title}</td>
              <td>${service.description.substring(0, 40)}...</td>
              <td>
                <button class="btn btn-sm" data-edit="${service.id}">تعديل</button>
                <button class="btn btn-sm btn-outline" data-delete="${service.id}">حذف</button>
              </td>
            </tr>
          `
        )
        .join("");
    }

    function resetForm() {
      form.reset();
      qs("#serviceId").value = "";
      qs("#serviceSubmit").textContent = "حفظ الخدمة";
    }

    list.addEventListener("click", (event) => {
      const editId = event.target.getAttribute("data-edit");
      const deleteId = event.target.getAttribute("data-delete");

      if (editId) {
        const item = services.find((service) => service.id === editId);
        if (!item) return;
        qs("#serviceId").value = item.id;
        qs("#serviceTitle").value = item.title;
        qs("#serviceDescription").value = item.description;
        qs("#serviceImageUrl").value = item.image && item.image.startsWith("data:") ? "" : item.image;
        qs("#serviceSubmit").textContent = "تحديث الخدمة";
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      if (deleteId) {
        (async () => {
          if (apiReady && window.SGApi) {
            await window.SGApi.remove("services", deleteId);
          } else {
            const data = store.get();
            data.services = data.services.filter((service) => service.id !== deleteId);
            store.save(data);
          }
          services = await loadServices();
          render();
        })();
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const idField = qs("#serviceId");
      const title = qs("#serviceTitle").value.trim();
      const description = qs("#serviceDescription").value.trim();
      const imageUrl = qs("#serviceImageUrl").value.trim();
      const file = qs("#serviceImageFile").files[0];

      let image = imageUrl;

      if (file) {
        image = await uploadImage(file);
      }

      if (!title || !description) {
        note.textContent = "يرجى إدخال عنوان الخدمة ووصفها.";
        note.classList.add("visible");
        return;
      }

      const payload = {
        id: idField.value || slugify(title) || `service-${Date.now()}`,
        title,
        titleAr: title,
        description,
        descriptionAr: description,
        image
      };

      if (apiReady && window.SGApi) {
        if (idField.value) {
          await window.SGApi.update("services", payload.id, payload);
        } else {
          await window.SGApi.create("services", payload);
        }
      } else {
        const data = store.get();
        const index = data.services.findIndex((service) => service.id === payload.id);
        if (index > -1) {
          data.services[index] = payload;
        } else {
          data.services.push(payload);
        }
        store.save(data);
      }

      services = await loadServices();
      render();
      resetForm();
      note.textContent = "تم الحفظ بنجاح.";
      note.classList.add("visible");
    });

    qs("#serviceReset").addEventListener("click", () => {
      resetForm();
    });

    render();
  }

  async function initProjects() {
    const store = dataStore();
    const form = qs("#projectForm");
    const list = qs("#projectList");
    const note = qs("#projectNote");

    if (!form || !list) return;

    async function loadProjects() {
      if (apiReady && window.SGApi) {
        return window.SGApi.list("projects");
      }
      return store.get().projects;
    }

    let projects = await loadProjects();

    function render() {
      list.innerHTML = projects
        .map(
          (project) => `
            <tr>
              <td>${project.title}</td>
              <td>${project.location}</td>
              <td>${(project.images || []).length}</td>
              <td>
                <button class="btn btn-sm" data-edit="${project.id}">تعديل</button>
                <button class="btn btn-sm btn-outline" data-delete="${project.id}">حذف</button>
              </td>
            </tr>
          `
        )
        .join("");
    }

    function resetForm() {
      form.reset();
      qs("#projectId").value = "";
      qs("#projectSubmit").textContent = "حفظ المشروع";
    }

    list.addEventListener("click", (event) => {
      const editId = event.target.getAttribute("data-edit");
      const deleteId = event.target.getAttribute("data-delete");

      if (editId) {
        const item = projects.find((project) => project.id === editId);
        if (!item) return;
        qs("#projectId").value = item.id;
        qs("#projectTitle").value = item.title;
        qs("#projectLocation").value = item.location;
        qs("#projectDescription").value = item.description;
        qs("#projectTags").value = (item.tags || []).join(", ");
        qs("#projectImages").value = (item.images || []).filter((img) => !img.startsWith("data:")).join(", ");
        qs("#projectSubmit").textContent = "تحديث المشروع";
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      if (deleteId) {
        (async () => {
          if (apiReady && window.SGApi) {
            await window.SGApi.remove("projects", deleteId);
          } else {
            const data = store.get();
            data.projects = data.projects.filter((project) => project.id !== deleteId);
            store.save(data);
          }
          projects = await loadProjects();
          render();
        })();
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const idField = qs("#projectId");
      const title = qs("#projectTitle").value.trim();
      const location = qs("#projectLocation").value.trim();
      const description = qs("#projectDescription").value.trim();
      const tags = parseList(qs("#projectTags").value);
      const imageList = parseList(qs("#projectImages").value);
      const file = qs("#projectImageFile").files[0];

      let images = imageList;

      if (file) {
        const uploaded = await uploadImage(file);
        images = [uploaded].concat(imageList);
      }

      if (!images.length) {
        images = [];
      }

      if (!title || !description || !location) {
        note.textContent = "يرجى إدخال عنوان المشروع والموقع والوصف.";
        note.classList.add("visible");
        return;
      }

      const payload = {
        id: idField.value || slugify(title) || `project-${Date.now()}`,
        title,
        titleAr: title,
        location,
        locationAr: location,
        description,
        descriptionAr: description,
        tags,
        tagsAr: tags,
        images
      };

      if (apiReady && window.SGApi) {
        if (idField.value) {
          await window.SGApi.update("projects", payload.id, payload);
        } else {
          await window.SGApi.create("projects", payload);
        }
      } else {
        const data = store.get();
        const index = data.projects.findIndex((project) => project.id === payload.id);
        if (index > -1) {
          data.projects[index] = payload;
        } else {
          data.projects.push(payload);
        }
        store.save(data);
      }

      projects = await loadProjects();
      render();
      resetForm();
      note.textContent = "تم الحفظ بنجاح.";
      note.classList.add("visible");
    });

    qs("#projectReset").addEventListener("click", () => {
      resetForm();
    });

    render();
  }

  async function initSettings() {
    const store = dataStore();
    const form = qs("#settingsForm");
    const note = qs("#settingsNote");
    const galleryPreview = qs("#galleryPreview");

    if (!form) return;

    async function loadSettings() {
      if (apiReady && window.SGApi) {
        return window.SGApi.getSettings();
      }
      const data = store.get();
      return data.settings || {};
    }

    async function saveSettings(payload) {
      if (apiReady && window.SGApi) {
        return window.SGApi.saveSettings(payload);
      }
      const data = store.get();
      data.settings = payload;
      store.save(data);
      return payload;
    }

    let current = await loadSettings();

    function renderPreview(images) {
      if (!galleryPreview) return;
      galleryPreview.innerHTML = (images || [])
        .map((img) => `<img src="${img}" alt="معرض الصور">`)
        .join("");
    }

    function fillForm(settings) {
      qs("#companyName").value = settings.companyName || "";
      qs("#companyTagline").value = settings.tagline || "";
      qs("#companyPhone").value = settings.phone || "";
      qs("#companyEmail").value = settings.email || "";
      qs("#companyAddress").value = settings.address || "";
      qs("#logoUrl").value = settings.logo || "";
      qs("#heroUrl").value = settings.heroImage || "";
      qs("#primaryColor").value = settings.primaryColor || "#0b1736";
      qs("#accentColor").value = settings.accentColor || "#d72638";
      qs("#galleryUrls").value = (settings.galleryImages || []).join("\n");
      renderPreview(settings.galleryImages || []);
    }

    fillForm(current);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const name = qs("#companyName").value.trim();
      const tagline = qs("#companyTagline").value.trim();
      const phone = qs("#companyPhone").value.trim();
      const email = qs("#companyEmail").value.trim();
      const address = qs("#companyAddress").value.trim();
      const logoUrl = qs("#logoUrl").value.trim();
      const heroUrl = qs("#heroUrl").value.trim();
      const primaryColor = qs("#primaryColor").value.trim();
      const accentColor = qs("#accentColor").value.trim();
      const galleryUrls = parseLines(qs("#galleryUrls").value);

      const logoFile = qs("#logoFile").files[0];
      const heroFile = qs("#heroFile").files[0];
      const galleryFiles = Array.from(qs("#galleryFiles").files || []);

      let logo = logoUrl || current.logo || "";
      let heroImage = heroUrl || current.heroImage || "";

      if (logoFile) {
        logo = await uploadImage(logoFile);
      }

      if (heroFile) {
        heroImage = await uploadImage(heroFile);
      }

      let galleryImages = galleryUrls.length ? galleryUrls : current.galleryImages || [];

      if (galleryFiles.length) {
        const uploads = [];
        for (const file of galleryFiles) {
          uploads.push(await uploadImage(file));
        }
        galleryImages = uploads.concat(galleryImages);
      }

      const payload = {
        companyName: name || "الدليل الذكي",
        tagline: tagline || "شركة تقنية وأنظمة أمنية",
        phone,
        email,
        address,
        logo,
        heroImage,
        primaryColor,
        accentColor,
        galleryImages
      };

      current = await saveSettings(payload);
      fillForm(current);
      note.textContent = "تم تحديث الإعدادات بنجاح.";
      note.classList.add("visible");
    });
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  if (page !== "admin-login") {
    requireAuth();
    setActiveNav();
    bindLogout();
    bindResetData();
  }

  if (page === "admin-login") {
    initLogin();
  }

  if (page === "admin-dashboard") {
    initDashboard();
  }

  if (page === "admin-products") {
    initProducts();
  }

  if (page === "admin-services") {
    initServices();
  }

  if (page === "admin-projects") {
    initProjects();
  }

  if (page === "admin-settings") {
    initSettings();
  }
})();



