import { getDB, rowsToArray } from './database';

export function generateLocalId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const rand = (Math.random() * 16) | 0;
    const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}

function mapExpenseRow(row) {
  return {
    id: row.id,
    localId: row.localId,
    serverId: row.serverId || null,
    title: row.title || '',
    category: row.category || 'Other',
    amount: Number(row.amount || 0),
    expenseDate: row.expenseDate,
    date: row.expenseDate,
    notes: row.notes || '',
    imagePath: row.imagePath || null,
    syncStatus: row.syncStatus || 'PENDING',
    isDeleted: Boolean(row.isDeleted),
    retryCount: Number(row.retryCount || 0),
    lastSyncError: row.lastSyncError || '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listExpenses({
  category = null,
  syncStatus = null,
  search = '',
  limit = null,
  offset = 0,
} = {}) {
  const db = await getDB();
  const clauses = ['isDeleted = 0'];
  const params = [];

  if (category && category !== 'All') {
    clauses.push('category = ?');
    params.push(category);
  }

  if (syncStatus && syncStatus !== 'ALL') {
    clauses.push('syncStatus = ?');
    params.push(syncStatus);
  }

  if (search && search.trim()) {
    clauses.push('(title LIKE ? OR category LIKE ? OR notes LIKE ?)');
    const pattern = `%${search.trim()}%`;
    params.push(pattern, pattern, pattern);
  }

  let sql = `
    SELECT * FROM expenses
    WHERE ${clauses.join(' AND ')}
    ORDER BY expenseDate DESC, id DESC
  `;

  if (Number.isInteger(limit) && limit > 0) {
    sql += ' LIMIT ? OFFSET ?';
    params.push(limit, Math.max(0, Number(offset || 0)));
  }

  const [res] = await db.executeSql(sql, params);
  return rowsToArray(res).map(mapExpenseRow);
}

export async function getExpenseById(idOrLocalId) {
  const db = await getDB();
  const [res] = await db.executeSql(
    'SELECT * FROM expenses WHERE id = ? OR localId = ? LIMIT 1;',
    [idOrLocalId, String(idOrLocalId)],
  );
  if (res.rows.length === 0) return null;
  return mapExpenseRow(res.rows.item(0));
}

// Backward-compatible alias for ExpenseFormScreen
export const getExpense = getExpenseById;

export async function addExpense({
  title,
  category = 'Other',
  amount,
  expenseDate,
  date,
  notes = '',
  imagePath = null,
}) {
  const db = await getDB();
  const now = new Date().toISOString();
  const localId = generateLocalId();
  const finalDate = expenseDate || date || now.slice(0, 10);
  const numericAmount = Number(amount || 0);

  const [res] = await db.executeSql(
    `
    INSERT INTO expenses (
      localId, title, category, amount, expenseDate, notes, imagePath,
      syncStatus, isDeleted, retryCount, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', 0, 0, ?, ?);
    `,
    [
      localId,
      String(title || category).trim(),
      String(category || 'Other').trim(),
      numericAmount,
      String(finalDate),
      String(notes || '').trim(),
      imagePath || null,
      now,
      now,
    ],
  );

  return getExpenseById(res.insertId || localId);
}

export async function updateExpense(idOrLocalId, updates = {}) {
  const existing = await getExpenseById(idOrLocalId);
  if (!existing) {
    throw new Error('Expense record not found.');
  }

  const db = await getDB();
  const now = new Date().toISOString();

  const nextTitle =
    updates.title !== undefined ? String(updates.title).trim() : existing.title;
  const nextCategory =
    updates.category !== undefined
      ? String(updates.category).trim()
      : existing.category;
  const nextAmount =
    updates.amount !== undefined ? Number(updates.amount) : existing.amount;
  const nextDate = updates.expenseDate || updates.date || existing.expenseDate;
  const nextNotes =
    updates.notes !== undefined ? String(updates.notes).trim() : existing.notes;
  const nextImagePath =
    updates.imagePath !== undefined ? updates.imagePath : existing.imagePath;

  await db.executeSql(
    `
    UPDATE expenses
    SET title = ?, category = ?, amount = ?, expenseDate = ?, notes = ?,
        imagePath = ?, syncStatus = 'PENDING', retryCount = 0, lastSyncError = '', updatedAt = ?
    WHERE id = ?;
    `,
    [
      nextTitle,
      nextCategory,
      nextAmount,
      String(nextDate),
      nextNotes,
      nextImagePath || null,
      now,
      existing.id,
    ],
  );

  return getExpenseById(existing.id);
}

export async function deleteExpense(idOrLocalId) {
  const existing = await getExpenseById(idOrLocalId);
  if (!existing) return false;

  const db = await getDB();

  if (!existing.serverId && existing.syncStatus !== 'SYNCED') {
    await db.executeSql('DELETE FROM expenses WHERE id = ?;', [existing.id]);
    return true;
  }

  const now = new Date().toISOString();
  await db.executeSql(
    `
    UPDATE expenses
    SET isDeleted = 1, syncStatus = 'PENDING', updatedAt = ?
    WHERE id = ?;
    `,
    [now, existing.id],
  );
  return true;
}

export async function getPendingSyncExpenses(maxRetries = 5) {
  const db = await getDB();

  const [missingRes] = await db.executeSql(
    "SELECT id FROM expenses WHERE localId IS NULL OR localId = '';",
  );
  const missingRows = rowsToArray(missingRes);
  if (missingRows.length > 0) {
    await db.transaction(tx => {
      missingRows.forEach(r => {
        tx.executeSql('UPDATE expenses SET localId = ? WHERE id = ?;', [
          generateLocalId(),
          r.id,
        ]);
      });
    });
  }

  const [res] = await db.executeSql(
    `
    SELECT * FROM expenses
    WHERE syncStatus != 'SYNCED' AND retryCount < ?
    ORDER BY updatedAt ASC, id ASC;
    `,
    [maxRetries],
  );
  return rowsToArray(res).map(mapExpenseRow);
}

export async function applySyncResults(results = []) {
  if (!results.length) return;
  const db = await getDB();
  const now = new Date().toISOString();

  await db.transaction(tx => {
    results.forEach(item => {
      if (item.deleted) {
        tx.executeSql('DELETE FROM expenses WHERE localId = ?;', [item.localId]);
      } else {
        tx.executeSql(
          `
          UPDATE expenses
          SET serverId = COALESCE(?, serverId),
              syncStatus = 'SYNCED',
              retryCount = 0,
              lastSyncError = '',
              updatedAt = ?
          WHERE localId = ?;
          `,
          [item.serverId || null, now, item.localId],
        );
      }
    });
  });
}

export async function markSyncFailed(localId, errorMessage = '') {
  const db = await getDB();
  const now = new Date().toISOString();
  await db.executeSql(
    `
    UPDATE expenses
    SET retryCount = retryCount + 1,
        lastSyncError = ?,
        updatedAt = ?
    WHERE localId = ?;
    `,
    [String(errorMessage || 'Sync failed').slice(0, 250), now, localId],
  );
}

export async function mergeServerExpenses(serverItems = []) {
  if (!Array.isArray(serverItems) || serverItems.length === 0) return;
  const db = await getDB();
  const now = new Date().toISOString();

  await db.transaction(tx => {
    serverItems.forEach(item => {
      const localId = item.localId || `srv_${item.id || item._id}`;
      const serverId = String(item.id || item._id || '');
      const expenseDate = item.expenseDate || item.date || now.slice(0, 10);

      tx.executeSql(
        `
        INSERT INTO expenses (
          localId, serverId, title, category, amount, expenseDate, notes, imagePath,
          syncStatus, isDeleted, retryCount, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SYNCED', 0, 0, ?, ?)
        ON CONFLICT(localId) DO UPDATE SET
          serverId = excluded.serverId,
          title = excluded.title,
          category = excluded.category,
          amount = excluded.amount,
          expenseDate = excluded.expenseDate,
          notes = excluded.notes,
          syncStatus = 'SYNCED',
          isDeleted = 0,
          updatedAt = excluded.updatedAt
        WHERE expenses.syncStatus = 'SYNCED';
        `,
        [
          localId,
          serverId,
          String(item.title || item.category || 'Expense'),
          String(item.category || 'Other'),
          Number(item.amount || 0),
          String(expenseDate),
          String(item.notes || ''),
          item.imagePath || null,
          item.createdAt || now,
          item.updatedAt || now,
        ],
      );
    });
  });
}

export async function saveProfile(profile) {
  const db = await getDB();
  const now = new Date().toISOString();

  await db.executeSql(
    `
    INSERT INTO user_profile (
      id, name, email, phone, dob, address, gender, imageUri, updatedAt
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      email = excluded.email,
      phone = excluded.phone,
      dob = excluded.dob,
      address = excluded.address,
      gender = excluded.gender,
      imageUri = excluded.imageUri,
      updatedAt = excluded.updatedAt;
    `,
    [
      profile.name || '',
      profile.email || '',
      profile.phone || '',
      profile.dob || '',
      profile.address || '',
      profile.gender || '',
      profile.imageUri || null,
      now,
    ],
  );
}

export async function loadProfile() {
  const db = await getDB();
  const [res] = await db.executeSql(
    'SELECT * FROM user_profile WHERE id = 1 LIMIT 1;',
  );
  if (res.rows.length === 0) return null;
  return res.rows.item(0);
}