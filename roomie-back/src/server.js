import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) =>
    cb(null, `${Date.now()}-${file.originalname.replace(/[^\w.\-]/g, '_')}`),
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'roomsync-api' }));

// DELETE de gastos con consistencia financiera: al borrar, se le resta el
// crédito al que pagó y se le devuelve su parte a los demás integrantes.
// Debe registrarse ANTES del CRUD genérico para tener prioridad en la ruta.
app.delete('/api/expenses/:id', (req, res) => {
  const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ error: 'No encontrado' });

  const rebalanceAndDelete = db.transaction(() => {
    const users = db.prepare('SELECT * FROM users').all();
    if (users.length > 0) {
      const share = expense.amount / users.length;
      const payer =
        expense.paid_by === 'Tú'
          ? users.find((u) => u.role === 'ADMIN')
          : users.find((u) => u.name === expense.paid_by);
      const update = db.prepare('UPDATE users SET balance = ROUND(balance + ?, 2) WHERE id = ?');
      if (payer) {
        for (const u of users) {
          if (u.id === payer.id) update.run(-(expense.amount - share), u.id);
          else update.run(share, u.id);
        }
      }
    }
    db.prepare('DELETE FROM expenses WHERE id = ?').run(expense.id);
  });
  rebalanceAndDelete();

  res.json({
    deleted: expense.id,
    users: db.prepare('SELECT * FROM users ORDER BY id').all(),
  });
});

// Confirmación de compra asignada: reabastece el producto y deja constancia
// en las notificaciones. Registrado antes del CRUD genérico de /api/inventory.
app.put('/api/inventory/confirm/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM inventory WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Producto no encontrado' });

  db.prepare(
    `UPDATE inventory SET stock_pct = 100, status = 'EN STOCK', next_purchase = 'En 30 días' WHERE id = ?`
  ).run(item.id);

  const assignee = req.body?.assignee;
  db.prepare('INSERT INTO notifications (type, message) VALUES (?, ?)').run(
    'compra',
    `Compra confirmada: ${item.name} reabastecido${assignee ? ` por ${assignee}` : ''}`
  );

  res.json(db.prepare('SELECT * FROM inventory WHERE id = ?').get(item.id));
});

// Subida de documentos (multipart/form-data): guarda el archivo en /uploads,
// registra sus metadatos y actualiza los contadores de la carpeta.
app.post('/api/documents/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo' });

  const category = String(req.body.category || 'recibos').toLowerCase();
  const { originalname, filename, size } = req.file;

  const registerFile = db.transaction(() => {
    db.prepare(
      'INSERT INTO document_files (name, stored_name, category, size_bytes) VALUES (?, ?, ?, ?)'
    ).run(originalname, filename, category, size);

    const sizeMB = size / 1048576;
    const folder = db.prepare('SELECT * FROM documents WHERE category = ?').get(category);
    if (folder) {
      const currentMB = parseFloat(folder.size) || 0;
      db.prepare('UPDATE documents SET files = files + 1, size = ? WHERE id = ?').run(
        `${(currentMB + sizeMB).toFixed(1)}MB`,
        folder.id
      );
    } else {
      db.prepare('INSERT INTO documents (name, category, files, size) VALUES (?, ?, 1, ?)').run(
        category.charAt(0).toUpperCase() + category.slice(1),
        category,
        `${sizeMB.toFixed(1)}MB`
      );
    }
  });
  registerFile();

  res.status(201).json({
    file: { name: originalname, url: `/uploads/${filename}`, category, size },
    folders: db.prepare('SELECT * FROM documents ORDER BY id').all(),
  });
});

// Liquidación de saldos: con userId salda a ese usuario; sin userId salda a todos.
app.post('/api/payments/settle', (req, res) => {
  const { userId } = req.body || {};
  if (userId !== undefined) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    db.prepare(`UPDATE users SET balance = 0, status = 'Pagado' WHERE id = ?`).run(userId);
  } else {
    db.prepare(`UPDATE users SET balance = 0, status = 'Pagado'`).run();
  }
  res.json({
    settled: userId ?? 'all',
    users: db.prepare('SELECT * FROM users ORDER BY id').all(),
  });
});

// Generic CRUD factory: list / get / create / update / delete for each table
function crud(route, table, columns) {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json(db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all());
  });

  router.get('/:id', (req, res) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ error: 'No encontrado' });
    res.json(row);
  });

  router.post('/', (req, res) => {
    const cols = columns.filter((c) => req.body[c] !== undefined);
    if (cols.length === 0) return res.status(400).json({ error: 'Cuerpo vacío' });
    const placeholders = cols.map(() => '?').join(', ');
    const stmt = db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`);
    const info = stmt.run(...cols.map((c) => req.body[c]));
    res.status(201).json(db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid));
  });

  router.put('/:id', (req, res) => {
    const cols = columns.filter((c) => req.body[c] !== undefined);
    if (cols.length === 0) return res.status(400).json({ error: 'Cuerpo vacío' });
    const setClause = cols.map((c) => `${c} = ?`).join(', ');
    db.prepare(`UPDATE ${table} SET ${setClause} WHERE id = ?`).run(
      ...cols.map((c) => req.body[c]),
      req.params.id
    );
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ error: 'No encontrado' });
    res.json(row);
  });

  router.delete('/:id', (req, res) => {
    const info = db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'No encontrado' });
    res.json({ deleted: Number(req.params.id) });
  });

  app.use(route, router);
}

crud('/api/users', 'users', ['name', 'email', 'role', 'status', 'balance']);
crud('/api/households', 'households', ['name', 'invite_code', 'budget_limit', 'currency']);
crud('/api/expenses', 'expenses', ['detail', 'category', 'paid_by', 'amount', 'status', 'date']);
crud('/api/inventory', 'inventory', ['name', 'quantity', 'consumption', 'next_purchase', 'stock_pct', 'status']);
crud('/api/documents', 'documents', ['name', 'category', 'files', 'size']);
crud('/api/notifications', 'notifications', ['type', 'message']);

// Aggregated summary for the dashboard cards
app.get('/api/summary', (_req, res) => {
  const totalMonth = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
       WHERE status = 'Pagado' AND strftime('%Y-%m', date) = strftime('%Y-%m', 'now')`
    )
    .get().total;
  const pendingDebts = db
    .prepare(`SELECT COALESCE(SUM(ABS(balance)), 0) AS total FROM users WHERE balance != 0`)
    .get().total;
  const lowStock = db
    .prepare(`SELECT COUNT(*) AS n FROM inventory WHERE status IN ('BAJO STOCK', 'AGOTADO')`)
    .get().n;
  const notifications = db.prepare('SELECT COUNT(*) AS n FROM notifications').get().n;
  res.json({ totalMonth, pendingDebts, lowStock, notifications });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`RoomSync API escuchando en http://0.0.0.0:${PORT}`);
});
