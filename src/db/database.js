import SQLite from 'react-native-sqlite-storage';
SQLite.enablePromise(true);
let db;
export async function getDB() {
  if (db) return db;
  db = await SQLite.openDatabase({name: 'expense_database.db', location: 'default'});
  await db.executeSql(`CREATE TABLE IF NOT EXISTS expenses (
    localId INTEGER PRIMARY KEY AUTOINCREMENT,
    serverId INTEGER NOT NULL DEFAULT 0,
    clientId TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    expenseDate TEXT NOT NULL,
    notes TEXT,
    syncStatus TEXT NOT NULL,
    pendingAction TEXT NOT NULL,
    imagePath TEXT
  )`);
  await db.executeSql(`CREATE TABLE IF NOT EXISTS userProfile (
    serverId INTEGER PRIMARY KEY DEFAULT 1, name TEXT, email TEXT, phone TEXT,
    dob TEXT, address TEXT, gender TEXT, imageUri TEXT
  )`);

  await db.executeSql(`CREATE TABLE IF NOT EXISTS userLogin(login)`)
  return db;
}
export function rowsToArray(result) {
  const out = [];
  for (let i = 0; i < result.rows.length; i++) out.push(result.rows.item(i));
  return out;
}
