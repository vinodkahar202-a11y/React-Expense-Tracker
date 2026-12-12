import {getDB, rowsToArray} from './database';

export async function getLocalUserByEmail(email) {
  const db = await getDB();
  const [r] = await db.executeSql('SELECT * FROM localUsers WHERE email=? COLLATE NOCASE LIMIT 1', [email.trim().toLowerCase()]);
  return r.rows.length ? r.rows.item(0) : null;
}

export async function saveLocalUser(user) {
  const db = await getDB();
  await db.executeSql(`INSERT INTO localUsers
    (serverId,name,email,passwordHash,syncStatus,createdAt,lastSyncAt,isActive)
    VALUES (?,?,?,?,?,?,?,1)
    ON CONFLICT(email) DO UPDATE SET
      name=excluded.name,
      passwordHash=excluded.passwordHash,
      syncStatus=excluded.syncStatus,
      serverId=CASE WHEN excluded.serverId>0 THEN excluded.serverId ELSE localUsers.serverId END,
      lastSyncAt=excluded.lastSyncAt`,
    [user.serverId || 0, user.name, user.email.trim().toLowerCase(), user.passwordHash || null,
      user.syncStatus || 'PENDING_SYNC', user.createdAt || new Date().toISOString(), user.lastSyncAt || null]);
  return getLocalUserByEmail(user.email);
}

export async function markLocalUserSynced(email, serverId) {
  const db = await getDB();
  await db.executeSql(`UPDATE localUsers SET serverId=?,syncStatus='SYNCED',lastSyncAt=? WHERE email=? COLLATE NOCASE`,
    [Number(serverId || 0), new Date().toISOString(), email.trim().toLowerCase()]);
}

export async function pendingLocalUsers() {
  const db = await getDB();
  const [r] = await db.executeSql("SELECT * FROM localUsers WHERE syncStatus='PENDING_SYNC' ORDER BY localId ASC");
  return rowsToArray(r);
}

export async function updateLocalUserSyncStatus(email, status, message = null) {
  const db = await getDB();
  await db.executeSql('UPDATE localUsers SET syncStatus=?,syncError=? WHERE email=? COLLATE NOCASE',
    [status, message, email.trim().toLowerCase()]);
}
