import apiClient from '../core/api/apiClient';
import { getSession } from './session';
import { isNetworkAvailable, subscribeNetwork } from './networkService';
import { syncPendingUsers, upgradeOfflineSession } from './authSyncService';
import {
  getPendingSyncExpenses,
  applySyncResults,
  markSyncFailed,
  mergeServerExpenses,
} from '../db/expenseStore';

// Aapke ASP.NET Core backend ke hisaab se:
const USE_BATCH_ENDPOINT = false; // Batch endpoint add karne par true karein
const BATCH_SYNC_ENDPOINT = 'api/Expense/Sync';
const EXPENSE_BASE_ENDPOINT = 'api/Expense';

let activeSyncPromise = null;

async function runSyncInternal({ silent = false, pullRemote = false } = {}) {
  // 1. Network check (via unified networkService)
  const online = await isNetworkAvailable();
  if (!online) {
    if (silent) return 0;
    throw new Error(
      'No internet connection. Your expenses are safely stored on this device.',
    );
  }

  // 2. Offline-registered users ko pehle server par register karein,
  //    aur offline session ko real JWT session mein upgrade karein
  await syncPendingUsers().catch(() => {});
  await upgradeOfflineSession().catch(() => {});

  // 3. Ab updated session check karein
  const session = await getSession();
  if (session.mode !== 'online' || !session.accessToken) {
    if (silent) return 0;
    throw new Error(
      'Unable to authenticate with server. Please sign in again to sync.',
    );
  }

  // 4. Pending local expenses upload karein
  const pending = await getPendingSyncExpenses();
  let processedCount = 0;

  if (pending.length > 0) {
    if (USE_BATCH_ENDPOINT) {
      const payload = pending.map(item => ({
        localId: item.localId,
        serverId: item.serverId,
        title: item.title,
        category: item.category,
        amount: item.amount,
        expenseDate: item.expenseDate,
        notes: item.notes,
        isDeleted: item.isDeleted,
        updatedAt: item.updatedAt,
      }));

      const res = await apiClient.post(BATCH_SYNC_ENDPOINT, {
        expenses: payload,
      });

      const serverMap = new Map();
      const syncedList = res.data?.synced || res.data?.data || [];
      if (Array.isArray(syncedList)) {
        syncedList.forEach(s => {
          if (s.localId) {
            serverMap.set(s.localId, s.serverId || s.id || s._id || null);
          }
        });
      }

      const results = pending.map(item => ({
        localId: item.localId,
        serverId: serverMap.get(item.localId) || item.serverId,
        deleted: item.isDeleted,
      }));

      await applySyncResults(results);
      processedCount = results.length;
    } else {
      const succeeded = [];

      for (const item of pending) {
        try {
          if (item.isDeleted) {
            if (item.serverId) {
              await apiClient.delete(`${EXPENSE_BASE_ENDPOINT}/${item.serverId}`);
            }
            succeeded.push({ localId: item.localId, deleted: true });
          } else if (item.serverId) {
            await apiClient.put(`${EXPENSE_BASE_ENDPOINT}/${item.serverId}`, {
              id: Number(item.serverId) || item.serverId,
              localId: item.localId,
              title: item.title,
              category: item.category,
              amount: item.amount,
              expenseDate: item.expenseDate,
              notes: item.notes,
            });
            succeeded.push({
              localId: item.localId,
              serverId: item.serverId,
              deleted: false,
            });
          } else {
            const res = await apiClient.post(EXPENSE_BASE_ENDPOINT, {
              localId: item.localId,
              title: item.title,
              category: item.category,
              amount: item.amount,
              expenseDate: item.expenseDate,
              notes: item.notes,
            });
            const newServerId =
              res.data?.id || res.data?._id || res.data?.data?.id || null;
            succeeded.push({
              localId: item.localId,
              serverId: newServerId ? String(newServerId) : null,
              deleted: false,
            });
          }
        } catch (itemError) {
          await markSyncFailed(item.localId, itemError?.message);
        }
      }

      await applySyncResults(succeeded);
      processedCount = succeeded.length;
    }
  }

  // 5. Optional remote pull
  if (pullRemote) {
    const res = await apiClient.get(EXPENSE_BASE_ENDPOINT);
    const remoteItems = Array.isArray(res.data)
      ? res.data
      : res.data?.data || res.data?.expenses || [];
    await mergeServerExpenses(remoteItems);
  }

  return processedCount;
}

export function syncExpenses(options = {}) {
  if (!activeSyncPromise) {
    activeSyncPromise = runSyncInternal(options).finally(() => {
      activeSyncPromise = null;
    });
  }
  return activeSyncPromise;
}

export function startAutoSyncListener(onSynced) {
  let wasOffline = false;

  return subscribeNetwork(online => {
    if (!online) {
      wasOffline = true;
      return;
    }

    if (wasOffline && online) {
      wasOffline = false;
      syncExpenses({ silent: true })
        .then(count => {
          if (count > 0 && onSynced) {
            onSynced(count);
          }
        })
        .catch(() => {});
    }
  });
}