import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'roomsync.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL DEFAULT 'MIEMBRO',
    status TEXT NOT NULL DEFAULT 'Pagado',
    balance REAL NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS households (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    invite_code TEXT NOT NULL,
    budget_limit REAL NOT NULL DEFAULT 2500,
    currency TEXT NOT NULL DEFAULT 'USD',
    push_notifications INTEGER NOT NULL DEFAULT 1,
    whatsapp_notifications INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    detail TEXT NOT NULL,
    category TEXT NOT NULL,
    paid_by TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pendiente',
    date TEXT NOT NULL DEFAULT (date('now'))
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    quantity TEXT NOT NULL,
    consumption TEXT NOT NULL,
    next_purchase TEXT NOT NULL,
    stock_pct INTEGER NOT NULL DEFAULT 100,
    status TEXT NOT NULL DEFAULT 'EN STOCK'
  );

  CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    files INTEGER NOT NULL DEFAULT 0,
    size TEXT NOT NULL DEFAULT '0MB'
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS document_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    category TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shopping_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product TEXT NOT NULL,
    assignee TEXT NOT NULL,
    reason TEXT,
    due TEXT NOT NULL DEFAULT 'Hoy',
    status TEXT NOT NULL DEFAULT 'Pendiente'
  );

  CREATE TABLE IF NOT EXISTS role_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    requested_role TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Pendiente',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Safe migrations for existing databases
try {
  db.exec("ALTER TABLE households ADD COLUMN push_notifications INTEGER NOT NULL DEFAULT 1;");
} catch (e) {
  // column already exists
}
try {
  db.exec("ALTER TABLE households ADD COLUMN whatsapp_notifications INTEGER NOT NULL DEFAULT 1;");
} catch (e) {
  // column already exists
}
try {
  db.exec("ALTER TABLE households ADD COLUMN wa_token TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE households ADD COLUMN wa_phone_id TEXT;");
} catch (e) {}
try {
  db.exec("ALTER TABLE households ADD COLUMN wa_recipient TEXT;");
} catch (e) {}

// Wipe old database seeded state to start fresh with role rules (first registration is ADMIN)
try {
  const estebanUser = db.prepare("SELECT * FROM users WHERE name = 'Esteban'").get();
  if (estebanUser) {
    db.exec(`
      DELETE FROM users;
      DELETE FROM expenses;
      DELETE FROM document_files;
      DELETE FROM shopping_list;
      DELETE FROM notifications;
      DELETE FROM role_requests;
    `);
    
    // Clear uploads files
    const uploadsPath = path.join(__dirname, '..', 'uploads');
    if (fs.existsSync(uploadsPath)) {
      const files = fs.readdirSync(uploadsPath);
      for (const file of files) {
        fs.unlinkSync(path.join(uploadsPath, file));
      }
    }
  }
} catch (e) {
  // ignore if tables not created yet
}

// Seed only once, so the app shows data on first boot
const householdCount = db.prepare('SELECT COUNT(*) AS n FROM households').get().n;
if (householdCount === 0) {
  const seed = db.transaction(() => {
    db.prepare(`INSERT INTO households (name, invite_code, budget_limit, currency)
                VALUES ('Residencia Santa Clara', 'RSC-2026', 2500, 'USD')`).run();

    const insertItem = db.prepare(
      'INSERT INTO inventory (name, quantity, consumption, next_purchase, stock_pct, status) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertItem.run('Leche Entera', '1.2L', 'Último uso: hace 2 horas', 'En 3 días', 25, 'BAJO STOCK');
    insertItem.run('Papel Higiénico', '4 u.', 'Crítico: comprar pronto', 'Hoy', 8, 'AGOTADO');
    insertItem.run('Detergente Líquido', '3.5L', 'Uso promedio: 100ml/día', 'En 20 días', 70, 'EN STOCK');
    insertItem.run('Frutas Variadas', '1.5kg', 'Consumir antes de: 2 días', 'En 5 días', 80, 'EN STOCK');
    insertItem.run('Huevos (Docena)', '6 unidades', '2 u. / día', 'En 3 días', 50, 'EN STOCK');
    insertItem.run('Arroz Integral', '2.5 kg', '0.2 kg / día', 'En 12 días', 65, 'EN STOCK');
    insertItem.run('Café en Grano', '0.1 kg', '30g / día', 'Hoy', 10, 'BAJO STOCK');

    const insertDoc = db.prepare(
      'INSERT INTO documents (name, category, files, size) VALUES (?, ?, ?, ?)'
    );
    insertDoc.run('Recibos', 'recibos', 0, '0MB');
    insertDoc.run('Contratos', 'contratos', 0, '0MB');
    insertDoc.run('Servicios', 'servicios', 0, '0MB');
  });
  seed();
}

const shoppingListCount = db.prepare('SELECT COUNT(*) AS n FROM shopping_list').get().n;
if (shoppingListCount === 0) {
  const seedShopping = db.transaction(() => {
    const insertShoppingItem = db.prepare(
      'INSERT INTO shopping_list (product, assignee, reason, due, status) VALUES (?, ?, ?, ?, ?)'
    );
    insertShoppingItem.run('Papel Higiénico', 'Jefferson', 'Balance de deudas (debe $23.10)', 'Hoy', 'Pendiente');
    insertShoppingItem.run('Leche Entera', 'Sarith', 'Turno rotativo semanal', 'En 3 días', 'Pendiente');
    insertShoppingItem.run('Café en Grano', 'Kevin', 'Historial de compras', 'Hoy', 'Pendiente');
  });
  seedShopping();
}

export default db;
