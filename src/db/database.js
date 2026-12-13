import SQLite from 'react-native-sqlite-storage';

SQLite.enablePromise(true);

const DB_NAME = 'smart_expense_tracker.db';

let dbInstance = null;
let dbInitPromise = null;

export function rowsToArray(resultSet) {
  const list = [];
  if (!resultSet?.rows) return list;
  for (let i = 0; i < resultSet.rows.length; i += 1) {
    list.push(resultSet.rows.item(i));
  }
  return list;
}

async function getSchemaVersion(db) {
  const [res] = await db.executeSql('PRAGMA user_version;');
  return res.rows.length > 0 ? Number(res.rows.item(0).user_version || 0) : 0;
}

async function setSchemaVersion(db, version) {
  await db.executeSql(`PRAGMA user_version = ${Number(version)};`);
}

async function columnExists(db, tableName, columnName) {
  const [res] = await db.executeSql(`PRAGMA table_info(${tableName});`);
  for (let i = 0; i < res.rows.length; i += 1) {
    if (res.rows.item(i).name === columnName) {
      return true;
    }
  }
  return false;
}

async function runMigrations(db) {
  await db.executeSql('PRAGMA journal_mode = WAL;');
  await db.executeSql('PRAGMA foreign_keys = ON;');

  const currentVersion = await getSchemaVersion(db);

  // Version 1: Base tables
  if (currentVersion < 1) {
    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        localId TEXT UNIQUE,
        serverId TEXT,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Other',
        amount REAL NOT NULL DEFAULT 0,
        expenseDate TEXT NOT NULL,
        notes TEXT DEFAULT '',
        imagePath TEXT,
        syncStatus TEXT NOT NULL DEFAULT 'PENDING',
        isDeleted INTEGER NOT NULL DEFAULT 0,
        retryCount INTEGER NOT NULL DEFAULT 0,
        lastSyncError TEXT DEFAULT '',
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS user_profile (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        name TEXT DEFAULT '',
        email TEXT DEFAULT '',
        phone TEXT DEFAULT '',
        dob TEXT DEFAULT '',
        address TEXT DEFAULT '',
        gender TEXT DEFAULT '',
        imageUri TEXT,
        updatedAt TEXT NOT NULL
      );
    `);

    await setSchemaVersion(db, 1);
  }

  // Version 2: Safe column upgrade + indexes
  if (currentVersion < 2) {
    const missingColumns = [
      ['localId', 'TEXT'],
      ['serverId', 'TEXT'],
      ['notes', "TEXT DEFAULT ''"],
      ['imagePath', 'TEXT'],
      ['isDeleted', 'INTEGER NOT NULL DEFAULT 0'],
      ['retryCount', 'INTEGER NOT NULL DEFAULT 0'],
      ['lastSyncError', "TEXT DEFAULT ''"],
      ['createdAt', "TEXT DEFAULT ''"],
      ['updatedAt', "TEXT DEFAULT ''"],
    ];

    for (const [col, definition] of missingColumns) {
      const exists = await columnExists(db, 'expenses', col);
      if (!exists) {
        await db.executeSql(
          `ALTER TABLE expenses ADD COLUMN ${col} ${definition};`,
        );
      }
    }

    await db.executeSql(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_expenses_local_id ON expenses(localId);',
    );
    await db.executeSql(
      'CREATE INDEX IF NOT EXISTS idx_expenses_sync_status ON expenses(syncStatus, isDeleted);',
    );
    await db.executeSql(
      'CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(expenseDate DESC);',
    );

    await setSchemaVersion(db, 2);
  }

  // Version 3: Add localUsers table + ensure imagePath exists for v2 devices
  if (currentVersion < 3) {
    if (!(await columnExists(db, 'expenses', 'imagePath'))) {
      await db.executeSql('ALTER TABLE expenses ADD COLUMN imagePath TEXT;');
    }

    await db.executeSql(`
      CREATE TABLE IF NOT EXISTS localUsers (
        localId INTEGER PRIMARY KEY AUTOINCREMENT,
        serverId INTEGER NOT NULL DEFAULT 0,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE COLLATE NOCASE,
        passwordHash TEXT,
        syncStatus TEXT NOT NULL DEFAULT 'PENDING_SYNC',
        syncError TEXT,
        createdAt TEXT NOT NULL,
        lastSyncAt TEXT,
        isActive INTEGER NOT NULL DEFAULT 1
      );
    `);

    await db.executeSql(
      'CREATE INDEX IF NOT EXISTS idx_local_users_sync ON localUsers(syncStatus);',
    );

    await setSchemaVersion(db, 3);
  }
}

export async function getDB() {
  if (dbInstance) return dbInstance;

  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      try {
        const db = await SQLite.openDatabase({
          name: DB_NAME,
          location: 'default',
        });
        await runMigrations(db);
        dbInstance = db;
        return dbInstance;
      } catch (error) {
        dbInitPromise = null;
        throw error;
      }
    })();
  }

  return dbInitPromise;
}

export async function closeDB() {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
    dbInitPromise = null;
  }
}