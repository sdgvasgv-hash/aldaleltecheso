const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "smartguide.db");
const seedPath = path.join(__dirname, "seed.json");

const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    category TEXT NOT NULL,
    category_ar TEXT NOT NULL,
    description TEXT NOT NULL,
    description_ar TEXT NOT NULL,
    specs TEXT NOT NULL,
    specs_ar TEXT NOT NULL,
    tags TEXT NOT NULL,
    tags_ar TEXT NOT NULL,
    image TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    title_ar TEXT NOT NULL,
    description TEXT NOT NULL,
    description_ar TEXT NOT NULL,
    image TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    title_ar TEXT NOT NULL,
    description TEXT NOT NULL,
    description_ar TEXT NOT NULL,
    location TEXT NOT NULL,
    location_ar TEXT NOT NULL,
    tags TEXT NOT NULL,
    tags_ar TEXT NOT NULL,
    images TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    company_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    address TEXT NOT NULL,
    logo TEXT NOT NULL,
    hero_image TEXT NOT NULL,
    primary_color TEXT NOT NULL,
    accent_color TEXT NOT NULL,
    gallery_images TEXT NOT NULL
  );
`);

function toJson(value) {
  return JSON.stringify(value || []);
}

function fromJson(value) {
  if (!value) return [];
  try {
    return JSON.parse(value);
  } catch (error) {
    return [];
  }
}

function loadSeed() {
  if (!fs.existsSync(seedPath)) return null;
  return JSON.parse(fs.readFileSync(seedPath, "utf8"));
}

function seed() {
  const seedData = loadSeed();
  if (!seedData) return;

  const hasProducts = db.prepare("SELECT COUNT(*) as count FROM products").get();
  const isEmpty = hasProducts.count === 0;

  const insertProduct = db.prepare(`
    INSERT INTO products
      (id, name, name_ar, category, category_ar, description, description_ar, specs, specs_ar, tags, tags_ar, image)
    VALUES
      (@id, @name, @nameAr, @category, @categoryAr, @description, @descriptionAr, @specs, @specsAr, @tags, @tagsAr, @image)
  `);

  const insertService = db.prepare(`
    INSERT INTO services
      (id, title, title_ar, description, description_ar, image)
    VALUES
      (@id, @title, @titleAr, @description, @descriptionAr, @image)
  `);

  const insertProject = db.prepare(`
    INSERT INTO projects
      (id, title, title_ar, description, description_ar, location, location_ar, tags, tags_ar, images)
    VALUES
      (@id, @title, @titleAr, @description, @descriptionAr, @location, @locationAr, @tags, @tagsAr, @images)
  `);

  if (isEmpty) {
    const productTx = db.transaction((items) => {
      items.forEach((item) => {
        insertProduct.run({
          ...item,
          specs: toJson(item.specs),
          specsAr: toJson(item.specsAr || item.specs),
          tags: toJson(item.tags),
          tagsAr: toJson(item.tagsAr || item.tags)
        });
      });
    });

    const serviceTx = db.transaction((items) => {
      items.forEach((item) => insertService.run(item));
    });

    const projectTx = db.transaction((items) => {
      items.forEach((item) => {
        insertProject.run({
          ...item,
          tags: toJson(item.tags),
          tagsAr: toJson(item.tagsAr || item.tags),
          images: toJson(item.images)
        });
      });
    });

    productTx(seedData.products || []);
    serviceTx(seedData.services || []);
    projectTx(seedData.projects || []);
  }

  ensureSettings(seedData);
}

function ensureSettings(seedData) {
  const exists = db.prepare("SELECT COUNT(*) as count FROM settings").get();
  if (exists.count > 0) return;

  const company = seedData.company || {};
  const settings = seedData.settings || {};

  const defaults = {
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

  saveSettings(defaults);
}

function listProducts() {
  const rows = db.prepare("SELECT * FROM products ORDER BY name").all();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    nameAr: row.name_ar,
    category: row.category,
    categoryAr: row.category_ar,
    description: row.description,
    descriptionAr: row.description_ar,
    specs: fromJson(row.specs),
    specsAr: fromJson(row.specs_ar),
    tags: fromJson(row.tags),
    tagsAr: fromJson(row.tags_ar),
    image: row.image
  }));
}

function listServices() {
  const rows = db.prepare("SELECT * FROM services ORDER BY title").all();
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    titleAr: row.title_ar,
    description: row.description,
    descriptionAr: row.description_ar,
    image: row.image
  }));
}

function listProjects() {
  const rows = db.prepare("SELECT * FROM projects ORDER BY title").all();
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    titleAr: row.title_ar,
    description: row.description,
    descriptionAr: row.description_ar,
    location: row.location,
    locationAr: row.location_ar,
    tags: fromJson(row.tags),
    tagsAr: fromJson(row.tags_ar),
    images: fromJson(row.images)
  }));
}

function getSettings() {
  const row = db.prepare("SELECT * FROM settings WHERE id = 1").get();
  if (!row) return null;
  return {
    companyName: row.company_name,
    tagline: row.tagline,
    phone: row.phone,
    email: row.email,
    address: row.address,
    logo: row.logo,
    heroImage: row.hero_image,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    galleryImages: fromJson(row.gallery_images)
  };
}

function saveSettings(payload) {
  const stmt = db.prepare(`
    INSERT INTO settings
      (id, company_name, tagline, phone, email, address, logo, hero_image, primary_color, accent_color, gallery_images)
    VALUES
      (1, @companyName, @tagline, @phone, @email, @address, @logo, @heroImage, @primaryColor, @accentColor, @galleryImages)
    ON CONFLICT(id) DO UPDATE SET
      company_name = excluded.company_name,
      tagline = excluded.tagline,
      phone = excluded.phone,
      email = excluded.email,
      address = excluded.address,
      logo = excluded.logo,
      hero_image = excluded.hero_image,
      primary_color = excluded.primary_color,
      accent_color = excluded.accent_color,
      gallery_images = excluded.gallery_images
  `);

  stmt.run({
    ...payload,
    galleryImages: toJson(payload.galleryImages)
  });
}

function upsertProduct(payload) {
  const stmt = db.prepare(`
    INSERT INTO products
      (id, name, name_ar, category, category_ar, description, description_ar, specs, specs_ar, tags, tags_ar, image)
    VALUES
      (@id, @name, @nameAr, @category, @categoryAr, @description, @descriptionAr, @specs, @specsAr, @tags, @tagsAr, @image)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      name_ar = excluded.name_ar,
      category = excluded.category,
      category_ar = excluded.category_ar,
      description = excluded.description,
      description_ar = excluded.description_ar,
      specs = excluded.specs,
      specs_ar = excluded.specs_ar,
      tags = excluded.tags,
      tags_ar = excluded.tags_ar,
      image = excluded.image
  `);

  stmt.run({
    ...payload,
    specs: toJson(payload.specs),
    specsAr: toJson(payload.specsAr),
    tags: toJson(payload.tags),
    tagsAr: toJson(payload.tagsAr)
  });
}

function upsertService(payload) {
  const stmt = db.prepare(`
    INSERT INTO services
      (id, title, title_ar, description, description_ar, image)
    VALUES
      (@id, @title, @titleAr, @description, @descriptionAr, @image)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      title_ar = excluded.title_ar,
      description = excluded.description,
      description_ar = excluded.description_ar,
      image = excluded.image
  `);

  stmt.run(payload);
}

function upsertProject(payload) {
  const stmt = db.prepare(`
    INSERT INTO projects
      (id, title, title_ar, description, description_ar, location, location_ar, tags, tags_ar, images)
    VALUES
      (@id, @title, @titleAr, @description, @descriptionAr, @location, @locationAr, @tags, @tagsAr, @images)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      title_ar = excluded.title_ar,
      description = excluded.description,
      description_ar = excluded.description_ar,
      location = excluded.location,
      location_ar = excluded.location_ar,
      tags = excluded.tags,
      tags_ar = excluded.tags_ar,
      images = excluded.images
  `);

  stmt.run({
    ...payload,
    tags: toJson(payload.tags),
    tagsAr: toJson(payload.tagsAr),
    images: toJson(payload.images)
  });
}

function deleteRow(table, id) {
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id);
}

module.exports = {
  db,
  seed,
  loadSeed,
  listProducts,
  listServices,
  listProjects,
  getSettings,
  saveSettings,
  upsertProduct,
  upsertService,
  upsertProject,
  deleteRow
};


