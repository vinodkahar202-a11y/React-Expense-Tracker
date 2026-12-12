import api from './api';
import {pendingLocalUsers, markLocalUserSynced, updateLocalUserSyncStatus} from '../db/userStore';
import {getOfflineCredential} from './offlineCredentialStore';
import {saveToken, getOfflineSessionEmail, isOfflineSession} from './session';

let running = false;

export async function upgradeOfflineSession() {
  if (!(await isOfflineSession())) return false;
  const email = await getOfflineSessionEmail();
  if (!email) return false;
  const password = await getOfflineCredential(email);
  if (!password) return false;
  try {
    const {data} = await api.post('api/Auth/Login', {email, password});
    if (!data?.token) return false;
    await saveToken(data.token);
    return true;
  } catch (error) {
    return false;
  }
}

export async function syncPendingUsers() {
  if (running) return {processed: 0, skipped: true};
  running = true;
  let processed = 0;
  try {
    const users = await pendingLocalUsers();
    for (const user of users) {
      const password = await getOfflineCredential(user.email);
      if (!password) {
        await updateLocalUserSyncStatus(user.email, 'SYNC_FAILED', 'Pending credential unavailable');
        continue;
      }
      try {
        const {data} = await api.post('api/Auth/Register', {
          name: user.name,
          email: user.email,
          password,
        });
        const serverId = data?.userId || data?.id || data?.user?.id || 0;
        await markLocalUserSynced(user.email, serverId);
        // Upgrade an offline session to a real server session when credentials are accepted.
        try {
          const loginResult = await api.post('api/Auth/Login', {email: user.email, password});
          if (loginResult?.data?.token) await saveToken(loginResult.data.token);
        } catch (loginError) {
          // Account sync remains successful; user can perform an online login later.
        }
        processed += 1;
      } catch (error) {
        // A server-side validation/conflict error is not treated as a successful sync.
        const message = error?.response?.data?.message || error?.response?.data?.title || error?.message || 'Registration sync failed';
        await updateLocalUserSyncStatus(user.email, 'PENDING_SYNC', message);
      }
    }
    return {processed};
  } finally {
    running = false;
  }
}
