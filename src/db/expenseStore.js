import { getDB, rowsToArray } from './database';

export async function listExpenses() {
  const db = await getDB();
  const [r] = await db.executeSql(
    "SELECT * FROM expenses WHERE pendingAction != 'DELETE' ORDER BY localId DESC",
  );
  return rowsToArray(r);
}
export async function getExpense(localId) {
  const db = await getDB();
  const [r] = await db.executeSql('SELECT * FROM expenses WHERE localId=?', [
    localId,
  ]);
  return r.rows.length ? r.rows.item(0) : null;
}
export async function addExpense(data) {
  const db = await getDB();
  const clientId = createUUID();
  await db.executeSql(
    `INSERT INTO expenses
    (serverId,clientId,title,amount,category,expenseDate,notes,syncStatus,pendingAction,imagePath)
    VALUES (0,?,?,?,?,?,?,'PENDING','CREATE',?)`,
    [
      clientId,
      data.title,
      data.amount,
      data.category,
      data.expenseDate,
      data.notes || '',
      data.imagePath || null,
    ],
  );
  return clientId;
}
export async function updateExpense(localId, data) {
  const db = await getDB();
  await db.executeSql(
    `UPDATE expenses SET title=?,amount=?,category=?,expenseDate=?,notes=?,imagePath=?,
    syncStatus='PENDING',pendingAction=CASE WHEN serverId=0 THEN 'CREATE' ELSE 'UPDATE' END
    WHERE localId=? AND pendingAction!='DELETE'`,
    [
      data.title,
      data.amount,
      data.category,
      data.expenseDate,
      data.notes || '',
      data.imagePath || null,
      localId,
    ],
  );
}
export async function deleteExpense(localId) {
  const db = await getDB();
  const item = await getExpense(localId);
  if (!item) return;
  if (item.serverId === 0 && item.pendingAction === 'CREATE') {
    await db.executeSql('DELETE FROM expenses WHERE localId=?', [localId]);
  } else {
    await db.executeSql(
      "UPDATE expenses SET syncStatus='PENDING',pendingAction='DELETE' WHERE localId=?",
      [localId],
    );
  }
}
export async function pendingExpenses() {
  const db = await getDB();
  const [r] = await db.executeSql(
    "SELECT * FROM expenses WHERE syncStatus='PENDING' ORDER BY localId ASC",
  );
  return rowsToArray(r);
}
export async function saveServerId(localId, serverId) {
  const db = await getDB();
  await db.executeSql('UPDATE expenses SET serverId=? WHERE localId=?', [
    serverId,
    localId,
  ]);
}
export async function markSyncedIfUnchanged(before) {
  const db = await getDB();
  const [r] = await db.executeSql(
    `UPDATE expenses SET syncStatus='SYNCED',pendingAction='NONE'
    WHERE localId=? AND title=? AND amount=? AND category=? AND expenseDate=? AND notes=?
    AND serverId!=0 AND pendingAction!='DELETE'`,
    [
      before.localId,
      before.title,
      before.amount,
      before.category,
      before.expenseDate,
      before.notes || '',
    ],
  );
  return r.rowsAffected > 0;
}
export async function removeExpense(localId) {
  const db = await getDB();
  await db.executeSql('DELETE FROM expenses WHERE localId=?', [localId]);
}
export async function saveProfile(profile) {
  const db = await getDB();
  await db.executeSql(
    `INSERT OR REPLACE INTO userProfile
    (serverId,name,email,phone,dob,address,gender,imageUri) VALUES (1,?,?,?,?,?,?,?)`,
    [
      profile.name,
      profile.email,
      profile.phone,
      profile.dob,
      profile.address,
      profile.gender,
      profile.imageUri || null,
    ],
  );
}
export async function loadProfile() {
  const db = await getDB();
  const [r] = await db.executeSql('SELECT * FROM userProfile WHERE serverId=1');
  return r.rows.length ? r.rows.item(0) : null;
}
function createUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}
