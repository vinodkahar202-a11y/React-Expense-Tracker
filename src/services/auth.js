import api from './api';
import {saveToken, clearToken, saveOfflineSession} from './session';
import {getLocalUserByEmail, saveLocalUser} from '../db/userStore';
import {saveOfflineCredential, verifyOfflineCredential} from './offlineCredentialStore';

const isNetworkError = error => !error?.response || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT';

export async function login(email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const {data} = await api.post('api/Auth/Login', {email: normalizedEmail, password});
    if (!data?.token) throw new Error(data?.message || 'Login response did not contain token');
    // Save local verifier after successful server authentication for future offline login.
    await saveOfflineCredential(normalizedEmail, password);
    await saveLocalUser({name: data.name || data.user?.name || normalizedEmail, email: normalizedEmail,
      serverId: data.userId || data.id || data.user?.id || 0, syncStatus: 'SYNCED'});
    await saveToken(data.token);
    return {...data, offline: false};
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    const localUser = await getLocalUserByEmail(normalizedEmail);
    if (!localUser || !localUser.isActive) throw new Error('Server unavailable. This account has not been saved on this device for offline login.');
    const valid = await verifyOfflineCredential(normalizedEmail, password);
    if (!valid) throw new Error('Incorrect email or password.');
    await saveOfflineSession(normalizedEmail);
    return {offline: true, user: localUser, message: 'Logged in offline. Sync will happen when server is available.'};
  }
}

export async function register(name, email, password) {
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const {data} = await api.post('api/Auth/Register', {name, email: normalizedEmail, password});
    await saveOfflineCredential(normalizedEmail, password);
    await saveLocalUser({name, email: normalizedEmail, serverId: data?.userId || data?.id || 0, syncStatus: 'SYNCED'});
    return {...data, offline: false};
  } catch (error) {
    if (!isNetworkError(error)) throw error;
    const existing = await getLocalUserByEmail(normalizedEmail);
    if (existing) throw new Error('This email is already registered on this device. Please login instead.');
    await saveOfflineCredential(normalizedEmail, password);
    await saveLocalUser({name, email: normalizedEmail, syncStatus: 'PENDING_SYNC'});
    return {offline: true, pendingSync: true, message: 'Account saved on this device. It will be registered when server is available.'};
  }
}

export async function logout() {
  await clearToken();
}
