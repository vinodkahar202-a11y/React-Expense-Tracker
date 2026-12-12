import * as Keychain from 'react-native-keychain';

const SERVICE_PREFIX = 'com.example.smartexpensetracker.offline-credential.';
const serviceFor = email => SERVICE_PREFIX + email.trim().toLowerCase();

// Password is stored only in OS-backed secure storage (Keychain/Android Keystore-backed storage), never SQLite.
export async function saveOfflineCredential(email, password) {
  return Keychain.setGenericPassword(email.trim().toLowerCase(), password, {
    service: serviceFor(email),
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function verifyOfflineCredential(email, password) {
  const result = await Keychain.getGenericPassword({service: serviceFor(email)});
  return Boolean(result && result.password === password);
}

export async function getOfflineCredential(email) {
  const result = await Keychain.getGenericPassword({service: serviceFor(email)});
  return result ? result.password : null;
}

export async function clearOfflineCredential(email) {
  return Keychain.resetGenericPassword({service: serviceFor(email)});
}
