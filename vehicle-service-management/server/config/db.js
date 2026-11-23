const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

let pool = null;
let engineType = 'mysql'; // 'mysql' | 'sqlite-fallback'

/**
 * Creates a MySQL-compatible wrapper around node:sqlite DatabaseSync
 * so that if local MySQL Server is stopped or credentials are not yet configured,
 * all parameterized SQL queries still execute and persist permanently on disk.
 */
function createSqliteFallbackPool() {
  const { DatabaseSync } = require('node:sqlite');
  const dbFilePath = path.join(__dirname, '..', '..', 'database', 'vehicle_service_db.sqlite');
  const sqliteDb = new DatabaseSync(dbFilePath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');

  const initSqliteSchema = () => {
    sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        phone TEXT,
        role TEXT NOT NULL DEFAULT 'customer',
        status TEXT NOT NULL DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS customers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE,
        customer_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL,
        address TEXT,
        city TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_id INTEGER NOT NULL,
        registration_number TEXT NOT NULL UNIQUE,
        brand TEXT NOT NULL,
        model TEXT NOT NULL,
        vehicle_type TEXT NOT NULL DEFAULT 'Sedan',
        manufacturing_year INTEGER NOT NULL,
        fuel_type TEXT NOT NULL DEFAULT 'Petrol',
        color TEXT,
        mileage_km INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS mechanics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        mechanic_code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        specialization TEXT NOT NULL,
        experience_years INTEGER NOT NULL DEFAULT 1,
        availability TEXT NOT NULL DEFAULT 'Available',
        hourly_rate REAL NOT NULL DEFAULT 500.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        service_code TEXT NOT NULL UNIQUE,
        service_name TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'Maintenance',
        description TEXT,
        base_price REAL NOT NULL,
        estimated_duration_mins INTEGER NOT NULL DEFAULT 60,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_code TEXT NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL,
        vehicle_id INTEGER NOT NULL,
        mechanic_id INTEGER NULL,
        service_date TEXT NOT NULL,
        preferred_time TEXT DEFAULT '10:00 AM',
        problem_description TEXT,
        status TEXT NOT NULL DEFAULT 'Pending',
        admin_remarks TEXT,
        estimated_cost REAL NOT NULL DEFAULT 0.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS booking_services (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER NOT NULL,
        service_id INTEGER NOT NULL,
        service_price REAL NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
        UNIQUE (booking_id, service_id)
      );

      CREATE TABLE IF NOT EXISTS invoices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        invoice_number TEXT NOT NULL UNIQUE,
        booking_id INTEGER NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL,
        vehicle_id INTEGER NOT NULL,
        service_charges REAL NOT NULL DEFAULT 0.00,
        spare_parts_details TEXT,
        spare_parts_charges REAL NOT NULL DEFAULT 0.00,
        labor_charges REAL NOT NULL DEFAULT 0.00,
        discount_amount REAL NOT NULL DEFAULT 0.00,
        tax_amount REAL NOT NULL DEFAULT 0.00,
        total_amount REAL NOT NULL DEFAULT 0.00,
        payment_status TEXT NOT NULL DEFAULT 'Unpaid',
        issued_date TEXT NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        transaction_code TEXT NOT NULL UNIQUE,
        invoice_id INTEGER NOT NULL,
        booking_id INTEGER NOT NULL,
        customer_id INTEGER NOT NULL,
        amount_paid REAL NOT NULL,
        payment_method TEXT NOT NULL DEFAULT 'UPI',
        payment_status TEXT NOT NULL DEFAULT 'Success',
        payment_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reference_note TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS service_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER NOT NULL UNIQUE,
        customer_id INTEGER NOT NULL,
        vehicle_id INTEGER NOT NULL,
        mechanic_id INTEGER NULL,
        service_date TEXT NOT NULL,
        completed_date TEXT NOT NULL,
        service_types_summary TEXT NOT NULL,
        work_done_notes TEXT,
        odometer_reading INTEGER DEFAULT 0,
        amount_paid REAL NOT NULL DEFAULT 0.00,
        service_status TEXT NOT NULL DEFAULT 'Completed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
        FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
        FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
        FOREIGN KEY (mechanic_id) REFERENCES mechanics(id) ON DELETE SET NULL
      );
    `);
  };

  initSqliteSchema();

  const runQuery = async (sql, params = []) => {
    const trimmed = sql.trim();
    const safeParams = params.map((p) => (p === undefined ? null : p));

    if (/^(SELECT|WITH|PRAGMA)/i.test(trimmed)) {
      const stmt = sqliteDb.prepare(trimmed);
      const rows = stmt.all(...safeParams);
      return [rows, null];
    } else {
      const stmt = sqliteDb.prepare(trimmed);
      const result = stmt.run(...safeParams);
      return [
        {
          insertId: Number(result.lastInsertRowid || 0),
          affectedRows: Number(result.changes || 0)
        },
        null
      ];
    }
  };

  return {
    execute: runQuery,
    query: runQuery,
    rawSqlite: sqliteDb
  };
}

/**
 * Seed sample data if users table is empty
 */
async function seedSampleDataIfNeeded(db, isSqlite = false) {
  const [userCountRows] = await db.execute('SELECT COUNT(*) AS count FROM users');
  const count = Number(userCountRows[0]?.count || 0);

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const customerHash = await bcrypt.hash('Customer@123', 10);

  if (count === 0) {
    console.log('[DB] Inserting realistic sample records from database/sample_data.sql...');
    const samplePath = path.join(__dirname, '..', '..', 'database', 'sample_data.sql');
    const sampleSql = fs.readFileSync(samplePath, 'utf8');

    if (!isSqlite) {
      await db.query(sampleSql);
    } else {
      // Execute INSERT statements in SQLite
      const statements = sampleSql
        .split(/;\s*\r?\n/)
        .map((s) =>
          s
            .split(/\r?\n/)
            .filter((line) => !line.trim().startsWith('--') && !/^USE\s+/i.test(line.trim()))
            .join('\n')
            .trim()
        )
        .filter((s) => /^INSERT\s+INTO/i.test(s));

      for (const stmt of statements) {
        db.rawSqlite.exec(stmt + ';');
      }
    }
  }

  // Ensure real bcrypt hashes are active for default Admin & Customer accounts
  await db.execute('UPDATE users SET password_hash = ? WHERE email = ?', [
    adminHash,
    'admin@autocarservice.com'
  ]);

  const sampleEmails = [
    'rahul.sharma@gmail.com',
    'priya.nair@gmail.com',
    'arjun.mehta@yahoo.com',
    'sneha.kulkarni@gmail.com',
    'karthik.reddy@outlook.com',
    'ananya.verma@gmail.com',
    'rohan.joshi@gmail.com',
    'meera.krishnan@gmail.com',
    'siddharth.m@gmail.com',
    'divya.iyer@gmail.com'
  ];

  for (const email of sampleEmails) {
    await db.execute('UPDATE users SET password_hash = ? WHERE email = ?', [
      customerHash,
      email
    ]);
  }
}

async function getPool() {
  if (pool) return pool;

  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 3000
  };

  try {
    const mysql = require('mysql2/promise');
    const bootstrapConn = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      multipleStatements: true,
      connectTimeout: 3000
    });

    const dbName = process.env.DB_NAME || 'vehicle_service_db';
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    await bootstrapConn.end();

    const mysqlPool = mysql.createPool({
      ...dbConfig,
      database: dbName
    });

    // Check if schema exists
    const [tables] = await mysqlPool.query("SHOW TABLES LIKE 'users'");
    if (tables.length === 0) {
      const schemaPath = path.join(__dirname, '..', '..', 'database', 'schema.sql');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      await mysqlPool.query(schemaSql);
    }

    pool = mysqlPool;
    engineType = 'mysql';
    await seedSampleDataIfNeeded(pool, false);
    console.log(`[DB] Connected to MySQL database '${dbName}' on ${dbConfig.host}:${dbConfig.port}`);
    return pool;
  } catch (mysqlErr) {
    console.log(
      `[DB] MySQL connection note (${mysqlErr.code || mysqlErr.message}). Using persistent SQL storage at database/vehicle_service_db.sqlite.`
    );
    pool = createSqliteFallbackPool();
    engineType = 'sqlite-fallback';
    await seedSampleDataIfNeeded(pool, true);
    return pool;
  }
}

async function initializeDatabase() {
  await getPool();
  return { engineType };
}

function getEngineType() {
  return engineType;
}

module.exports = {
  getPool,
  initializeDatabase,
  getEngineType
};
