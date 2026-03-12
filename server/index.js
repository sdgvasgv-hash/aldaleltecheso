const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const db = require("./db");

const app = express();
const port = process.env.PORT || 3000;
const root = path.join(__dirname, "..");
const uploadDir = path.join(root, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

db.seed();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 6 * 1024 * 1024 }
});

app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(uploadDir));
app.use(express.static(root));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/data", (req, res) => {
  const seed = db.loadSeed();
  res.json({
    company: seed?.company || null,
    settings: db.getSettings(),
    products: db.listProducts(),
    services: db.listServices(),
    projects: db.listProjects()
  });
});

app.get("/api/settings", (req, res) => {
  res.json(db.getSettings());
});

app.put("/api/settings", (req, res) => {
  const current = db.getSettings() || {};
  const payload = normalizeSettings(req.body, current);
  db.saveSettings(payload);
  res.json(payload);
});

app.get("/api/products", (req, res) => {
  res.json(db.listProducts());
});

app.post("/api/products", (req, res) => {
  const payload = normalizeProduct(req.body);
  db.upsertProduct(payload);
  res.json(payload);
});

app.put("/api/products/:id", (req, res) => {
  const payload = normalizeProduct({ ...req.body, id: req.params.id });
  db.upsertProduct(payload);
  res.json(payload);
});

app.delete("/api/products/:id", (req, res) => {
  db.deleteRow("products", req.params.id);
  res.json({ ok: true });
});

app.get("/api/services", (req, res) => {
  res.json(db.listServices());
});

app.post("/api/services", (req, res) => {
  const payload = normalizeService(req.body);
  db.upsertService(payload);
  res.json(payload);
});

app.put("/api/services/:id", (req, res) => {
  const payload = normalizeService({ ...req.body, id: req.params.id });
  db.upsertService(payload);
  res.json(payload);
});

app.delete("/api/services/:id", (req, res) => {
  db.deleteRow("services", req.params.id);
  res.json({ ok: true });
});

app.get("/api/projects", (req, res) => {
  res.json(db.listProjects());
});

app.post("/api/projects", (req, res) => {
  const payload = normalizeProject(req.body);
  db.upsertProject(payload);
  res.json(payload);
});

app.put("/api/projects/:id", (req, res) => {
  const payload = normalizeProject({ ...req.body, id: req.params.id });
  db.upsertProject(payload);
  res.json(payload);
});

app.delete("/api/projects/:id", (req, res) => {
  db.deleteRow("projects", req.params.id);
  res.json({ ok: true });
});

app.post("/api/uploads", upload.single("file"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  res.json({
    url: `/uploads/${req.file.filename}`,
    originalName: req.file.originalname
  });
});

function normalizeProduct(payload = {}) {
  return {
    id: payload.id || payload.slug || `product-${Date.now()}`,
    name: payload.name || "",
    nameAr: payload.nameAr || payload.name_ar || payload.name || "",
    category: payload.category || "",
    categoryAr: payload.categoryAr || payload.category_ar || payload.category || "",
    description: payload.description || "",
    descriptionAr: payload.descriptionAr || payload.description_ar || payload.description || "",
    specs: ensureArray(payload.specs),
    specsAr: ensureArray(payload.specsAr || payload.specs_ar || payload.specs || []),
    tags: ensureArray(payload.tags),
    tagsAr: ensureArray(payload.tagsAr || payload.tags_ar || payload.tags || []),
    image: payload.image || "images/product-camera.svg"
  };
}

function normalizeService(payload = {}) {
  return {
    id: payload.id || payload.slug || `service-${Date.now()}`,
    title: payload.title || "",
    titleAr: payload.titleAr || payload.title_ar || payload.title || "",
    description: payload.description || "",
    descriptionAr: payload.descriptionAr || payload.description_ar || payload.description || "",
    image: payload.image || "images/service-installation.svg"
  };
}

function normalizeProject(payload = {}) {
  return {
    id: payload.id || payload.slug || `project-${Date.now()}`,
    title: payload.title || "",
    titleAr: payload.titleAr || payload.title_ar || payload.title || "",
    description: payload.description || "",
    descriptionAr: payload.descriptionAr || payload.description_ar || payload.description || "",
    location: payload.location || "",
    locationAr: payload.locationAr || payload.location_ar || payload.location || "",
    tags: ensureArray(payload.tags),
    tagsAr: ensureArray(payload.tagsAr || payload.tags_ar || payload.tags || []),
    images: ensureArray(payload.images).length ? ensureArray(payload.images) : ["images/project-city-1.svg"]
  };
}

function normalizeSettings(payload = {}, fallback = {}) {
  const gallery = ensureArray(payload.galleryImages || payload.gallery_images || fallback.galleryImages || []);

  return {
    companyName: payload.companyName || payload.company_name || fallback.companyName || "الدليل الذكي",
    tagline: payload.tagline || fallback.tagline || "",
    phone: payload.phone || fallback.phone || "",
    email: payload.email || fallback.email || "",
    address: payload.address || fallback.address || "",
    logo: payload.logo || fallback.logo || "",
    heroImage: payload.heroImage || payload.hero_image || fallback.heroImage || "",
    primaryColor: payload.primaryColor || payload.primary_color || fallback.primaryColor || "#0b1736",
    accentColor: payload.accentColor || payload.accent_color || fallback.accentColor || "#d72638",
    galleryImages: gallery
  };
}

function ensureArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    return value
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

app.listen(port, () => {
  console.log(`Smart Guide backend running on http://localhost:${port}`);
});


