import * as Keychain from 'react-native-keychain';

const SERVICE = 'com.example.smartexpensetracker.session';
const OFFLINE_PREFIX = 'OFFLINE_SESSION:';
export async function saveToken(token) {
  await Keychain.setGenericPassword('auth', token, {service: SERVICE});
}
export async function saveOfflineSession(email) {
  await saveToken(OFFLINE_PREFIX + email.trim().toLowerCase());
}
export async function getToken() {
  const item = await Keychain.getGenericPassword({service: SERVICE});
  return item ? item.password : '';
}
export async function isOfflineSession() {
  const token = await getToken();
  return token.startsWith(OFFLINE_PREFIX);
}
export async function getOfflineSessionEmail() {
  const token = await getToken();
  return token.startsWith(OFFLINE_PREFIX) ? token.slice(OFFLINE_PREFIX.length) : '';
}
export async function clearToken() {
  await Keychain.resetGenericPassword({service: SERVICE});
}
