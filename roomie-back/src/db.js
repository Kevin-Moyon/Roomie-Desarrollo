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
    currency TEXT NOT NULL DEFAULT 'USD'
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
`);

// Seed only once, so the app shows data on first boot
const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
if (userCount === 0) {
  const seed = db.transaction(() => {
    db.prepare(`INSERT INTO households (name, invite_code, budget_limit, currency)
                VALUES ('Residencia Santa Clara', 'RSC-2026', 2500, 'USD')`).run();

    const insertUser = db.prepare(
      'INSERT INTO users (name, email, role, status, balance) VALUES (?, ?, ?, ?, ?)'
    );
    // balance > 0: el roomie te debe; balance < 0: tú le debes al roomie
    insertUser.run('Esteban', 'esteban@roomsync.com', 'ADMIN', 'Pagado', 0);
    insertUser.run('Kevin', 'kevin@roomsync.com', 'MIEMBRO', 'Pagado', 0);
    insertUser.run('Sarith', 'sarith@roomsync.com', 'MIEMBRO', 'Pendiente', -5.0);
    insertUser.run('Jefferson', 'jefferson@roomsync.com', 'MIEMBRO', 'Atrasado', 12.5);

    const insertExpense = db.prepare(
      'INSERT INTO expenses (detail, category, paid_by, amount, status, date) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertExpense.run('Gastos varios de convivencia', 'Servicios', 'Kevin', 295.5, 'Pagado', '2026-07-01');
    insertExpense.run('Supermercado Coral', 'Alimentación', 'Jefferson', 45.0, 'Pagado', '2026-07-08');
    insertExpense.run('Plan Internet Netlife', 'Internet', 'Sarith', 35.0, 'Pendiente', '2026-07-07');
    insertExpense.run('Arriendo Julio', 'Arriendo', 'Tú', 600.0, 'Pagado', '2026-06-28');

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
    insertDoc.run('Recibos', 'recibos', 24, '12MB');
    insertDoc.run('Contratos', 'contratos', 5, '45MB');
    insertDoc.run('Servicios', 'servicios', 18, '8MB');

    const insertNotif = db.prepare('INSERT INTO notifications (type, message) VALUES (?, ?)');
    insertNotif.run('gasto', 'Kevin compró víveres por $45.00');
    insertNotif.run('tarea', 'Sarith marcó como completada la Limpieza de Cocina');
  });
  seed();
}

export default db;
