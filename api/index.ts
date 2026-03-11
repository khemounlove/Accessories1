import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Improved production detection for various cloud environments
const isCloudEnvironment = 
  process.env.NODE_ENV === "production" || 
  process.env.VERCEL || 
  process.env.K_SERVICE || 
  process.env.PORT === "3000"; // Common in Cloud Run/Container environments

// Use current working directory for database to ensure persistence and writability
const dbPath = path.join(process.cwd(), "products.db");

console.log(`Database path: ${dbPath}`);

let db: Database.Database;

function initDb() {
  if (db) return db;
  
  try {
    console.log(`Initializing database at: ${dbPath}`);
    db = new Database(dbPath);
    
    // Initialize database
    db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        price REAL DEFAULT 0,
        cost_price REAL DEFAULT 0,
        description TEXT,
        image TEXT,
        images TEXT,
        stock_quantity INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Migration: Add cost_price if it doesn't exist
    try {
      db.exec("ALTER TABLE products ADD COLUMN cost_price REAL DEFAULT 0");
    } catch (e) {}

    db.exec(`
      CREATE TABLE IF NOT EXISTS sales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_name TEXT,
        price REAL,
        cost_price REAL DEFAULT 0,
        quantity INTEGER,
        sale_date DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Migration: Add cost_price to sales if it doesn't exist
    try {
      db.exec("ALTER TABLE sales ADD COLUMN cost_price REAL DEFAULT 0");
    } catch (e) {}

    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `);

    // Initialize default settings if they don't exist
    const insertSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
    insertSetting.run("default_price", "29.99");
    insertSetting.run("default_cost_price", "15.00");
    insertSetting.run("default_stock", "10");
    insertSetting.run("low_stock_threshold", "5");

    // Seed data if empty
    const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
    if (productCount.count === 0) {
      seedDatabase(db);
    }
    
    return db;
  } catch (err: any) {
    console.error("Database initialization failed:", err);
    throw err;
  }
}

function seedDatabase(db: Database.Database) {
  // Clear existing data first to ensure a clean seed if called manually
  db.prepare("DELETE FROM products").run();
  db.prepare("DELETE FROM sales").run();
  
  const seedProducts = [
    {
      name: "Glitter Star Phone Case",
      price: 24.99,
      cost_price: 10.00,
      description: "A sparkling case with floating glitter stars for a magical look.",
      image: "https://picsum.photos/seed/stars/800/600",
      stock_quantity: 12
    },
    {
      name: "Pastel Heart Grip Tok",
      price: 12.50,
      cost_price: 4.00,
      description: "Cute heart-shaped phone grip in soft pastel lavender.",
      image: "https://picsum.photos/seed/heart/800/600",
      stock_quantity: 25
    },
    {
      name: "Holographic Camera Lens Protector",
      price: 15.99,
      cost_price: 6.50,
      description: "Protect your lenses with a touch of rainbow shimmer.",
      image: "https://picsum.photos/seed/lens/800/600",
      stock_quantity: 8
    },
    {
      name: "Beaded Phone Charm - Candy",
      price: 18.00,
      cost_price: 5.00,
      description: "Handmade beaded strap with colorful candy-inspired charms.",
      image: "https://picsum.photos/seed/beads/800/600",
      stock_quantity: 15
    }
  ];

  const insertProduct = db.prepare(
    "INSERT INTO products (name, price, cost_price, description, image, stock_quantity) VALUES (?, ?, ?, ?, ?, ?)"
  );

  for (const p of seedProducts) {
    insertProduct.run(p.name, p.price, p.cost_price, p.description, p.image, p.stock_quantity);
  }
  
  console.log("Database seeded successfully");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  
  app.get("/api/health", (req, res) => {
    try {
      const db = initDb();
      db.prepare("SELECT 1").get();
      res.json({ status: "ok", database: "connected", time: new Date().toISOString() });
    } catch (err: any) {
      res.status(500).json({ status: "error", database: "disconnected", error: err.message, time: new Date().toISOString() });
    }
  });

  // API Routes
  app.get("/api/products", (req, res) => {
    const db = initDb();
    const products = db.prepare("SELECT * FROM products ORDER BY created_at DESC").all();
    res.json(products);
  });

  app.post("/api/products", (req, res) => {
    const { name, price, cost_price, description, image, stock_quantity } = req.body;
    console.log(`[API] Attempting to add product: "${name}"`);
    
    try {
      const db = initDb();
      
      if (!name) {
        console.warn("[API] Product name missing in request");
        return res.status(400).json({ error: "Product name is required" });
      }

      const info = db.prepare(
        "INSERT INTO products (name, price, cost_price, description, image, stock_quantity) VALUES (?, ?, ?, ?, ?, ?)"
      ).run(name, price || 0, cost_price || 0, description || "", image || "", stock_quantity || 0);
      
      console.log(`[API] Product added successfully with ID: ${info.lastInsertRowid}`);
      res.json({ id: info.lastInsertRowid, success: true });
    } catch (err: any) {
      console.error("[API] Failed to add product:", err);
      
      // Check for specific SQLite errors
      let errorMessage = "Database error: " + err.message;
      let statusCode = 500;
      
      if (err.code === 'SQLITE_CANTOPEN') {
        errorMessage = "Cannot open database file. The directory might not be writable.";
      } else if (err.code === 'SQLITE_BUSY') {
        errorMessage = "Database is busy. Please try again.";
        statusCode = 503;
      }
      
      res.status(statusCode).json({ 
        error: errorMessage,
        code: err.code
      });
    }
  });

  app.patch("/api/products/:id/stock", (req, res) => {
    const db = initDb();
    const { stock_quantity } = req.body;
    db.prepare("UPDATE products SET stock_quantity = ? WHERE id = ?").run(stock_quantity || 0, req.params.id);
    res.json({ success: true });
  });

  app.put("/api/products/:id", (req, res) => {
    const db = initDb();
    const { name, price, cost_price, description, image, stock_quantity } = req.body;
    db.prepare(
      "UPDATE products SET name = ?, price = ?, cost_price = ?, description = ?, image = ?, stock_quantity = ? WHERE id = ?"
    ).run(name, price, cost_price || 0, description, image, stock_quantity, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/products/:id", (req, res) => {
    const db = initDb();
    db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/sales", (req, res) => {
    const db = initDb();
    const sales = db.prepare("SELECT * FROM sales ORDER BY sale_date DESC").all();
    res.json(sales);
  });

  app.post("/api/sales", (req, res) => {
    const db = initDb();
    const { product_name, price, cost_price, quantity } = req.body;
    db.prepare(
      "INSERT INTO sales (product_name, price, cost_price, quantity) VALUES (?, ?, ?, ?)"
    ).run(product_name, price, cost_price || 0, quantity);
    res.json({ success: true });
  });

  app.delete("/api/sales/:id", (req, res) => {
    const db = initDb();
    db.prepare("DELETE FROM sales WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/settings", (req, res) => {
    const db = initDb();
    const settings = db.prepare("SELECT * FROM settings").all();
    const settingsMap = settings.reduce((acc: any, s: any) => {
      acc[s.key] = s.value;
      return acc;
    }, {});
    res.json(settingsMap);
  });

  app.post("/api/settings", (req, res) => {
    const db = initDb();
    const { key, value } = req.body;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value.toString());
    res.json({ success: true });
  });

  app.post("/api/generate-description", async (req, res) => {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "Name is required" });

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error("GEMINI_API_KEY not configured");

      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Write a short, cute, and chic product description for a phone accessory named "${name}". Keep it under 20 words.`,
      });
      res.json({ description: response.text || "" });
    } catch (err: any) {
      console.error("AI generation failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/api/reset-database", (req, res) => {
    try {
      const db = initDb();
      seedDatabase(db);
      res.json({ success: true, message: "Database reset and seeded successfully" });
    } catch (err: any) {
      console.error("Failed to reset database:", err);
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production" && !process.env.VERCEL) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production or Vercel, serve static files
    const distPath = path.join(__dirname, "..", "dist");
    app.use(express.static(distPath));
    
    // API routes are already defined above
    
    // Fallback for SPA
    app.get("*", (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Always listen on port 3000 in this environment
  try {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
  }
  
  return app;
}

const appPromise = startServer();

export default async (req: any, res: any) => {
  const app = await appPromise;
  return app(req, res);
};
