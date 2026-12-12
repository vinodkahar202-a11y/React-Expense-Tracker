import api from './api';
import {
  pendingExpenses,
  getExpense,
  saveServerId,
  markSyncedIfUnchanged,
  removeExpense,
} from '../db/expenseStore';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function retryable(error) {
  const status = error?.response?.status;
  return !status || status === 408 || status === 429 || status >= 500;
}
export async function syncExpenses() {
  const queue = await pendingExpenses();
  for (const snapshot of queue) {
    let item = await getExpense(snapshot.localId);
    if (!item) continue;
    try {
      if (item.pendingAction === 'DELETE') {
        try {
          await api.delete(
            `api/Expense/client/${encodeURIComponent(item.clientId)}`,
          );
        } catch (e) {
          if (e?.response?.status !== 404) throw e;
        }
        await removeExpense(item.localId);
        continue;
      }
      if (item.pendingAction === 'CREATE' || item.serverId === 0) {
        const { data } = await api.post('api/Expense', {
          clientId: item.clientId,
          title: item.title,
          amount: item.amount,
          category: item.category,
          expenseDate: item.expenseDate,
          notes: item.notes || '',
        });
        if (!data?.id || data.id <= 0)
          throw new Error('Create response did not contain a valid id');
        await saveServerId(item.localId, data.id);
      }
      let stable = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        const before = await getExpense(item.localId);
        if (!before) {
          stable = true;
          break;
        }
        if (before.pendingAction === 'DELETE') {
          try {
            await api.delete(
              `api/Expense/client/${encodeURIComponent(before.clientId)}`,
            );
          } catch (e) {
            if (e?.response?.status !== 404) throw e;
          }
          await removeExpense(before.localId);
          stable = true;
          break;
        }
        await api.put(
          `api/Expense/client/${encodeURIComponent(before.clientId)}`,
          {
            title: before.title,
            amount: before.amount,
            category: before.category,
            expenseDate: before.expenseDate,
            notes: before.notes || '',
          },
        );
        stable = await markSyncedIfUnchanged(before);
        if (stable) break;
      }
      if (!stable)
        throw new Error('Expense changed while syncing; retry later');
    } catch (error) {
      if (retryable(error)) throw error;
      throw new Error(
        error?.response?.data?.message ||
          `Sync failed (${error?.response?.status || 'network'})`,
      );
    }
    await wait(50);
  }
  return queue.length;
}
