import * as Keychain from 'react-native-keychain';

// Same service name rakha hai taaki existing users logout na hon
const SERVICE = 'com.example.smartexpensetracker.session';
const OFFLINE_PREFIX = 'OFFLINE_SESSION:';

const KEYCHAIN_OPTIONS = {
  service: SERVICE,
  accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

async function writeSession(payload) {
  await Keychain.setGenericPassword('auth', JSON.stringify(payload), KEYCHAIN_OPTIONS);
}

/**
 * Returns normalized session object:
 * { mode: 'online' | 'offline' | 'none', accessToken: '', refreshToken: '', email: '' }
 */
export async function getSession() {
  try {
    const item = await Keychain.getGenericPassword({ service: SERVICE });
    if (!item || !item.password) {
      return { mode: 'none', accessToken: '', refreshToken: '', email: '' };
    }

    const raw = item.password.trim();

    // New JSON format
    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      return {
        mode: parsed.mode || 'none',
        accessToken: parsed.accessToken || '',
        refreshToken: parsed.refreshToken || '',
        email: parsed.email || '',
      };
    }

    // Legacy offline string format ("OFFLINE_SESSION:email")
    if (raw.startsWith(OFFLINE_PREFIX)) {
      return {
        mode: 'offline',
        accessToken: '',
        refreshToken: '',
        email: raw.slice(OFFLINE_PREFIX.length),
      };
    }

    // Legacy online plain JWT format
    return {
      mode: 'online',
      accessToken: raw,
      refreshToken: '',
      email: '',
    };
  } catch {
    return { mode: 'none', accessToken: '', refreshToken: '', email: '' };
  }
}

export async function saveToken(token, refreshToken = '') {
  const clean = String(token || '').trim();
  if (!clean) {
    await clearToken();
    return;
  }

  // Safety guard agar koi legacy caller direct OFFLINE_PREFIX pass kar de
  if (clean.startsWith(OFFLINE_PREFIX)) {
    await saveOfflineSession(clean.slice(OFFLINE_PREFIX.length));
    return;
  }

  await writeSession({
    mode: 'online',
    accessToken: clean,
    refreshToken: String(refreshToken || '').trim(),
    email: '',
  });
}

export async function saveOfflineSession(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  await writeSession({
    mode: 'offline',
    accessToken: '',
    refreshToken: '',
    email: normalizedEmail,
  });
}

// Legacy-compatible: returns JWT for online, "OFFLINE_SESSION:email" for offline, or ""
export async function getToken() {
  const session = await getSession();
  if (session.mode === 'online') return session.accessToken;
  if (session.mode === 'offline') return OFFLINE_PREFIX + session.email;
  return '';
}

// Sirf real API calls ke liye — offline mode mein empty string deta hai
export async function getAuthAccessToken() {
  const session = await getSession();
  return session.mode === 'online' ? session.accessToken : '';
}

export async function getRefreshToken() {
  const session = await getSession();
  return session.mode === 'online' ? session.refreshToken : '';
}

export async function isOfflineSession() {
  const session = await getSession();
  return session.mode === 'offline';
}

export async function getOfflineSessionEmail() {
  const session = await getSession();
  return session.mode === 'offline' ? session.email : '';
}

export async function clearToken() {
  try {
    await Keychain.resetGenericPassword({ service: SERVICE });
  } catch {
    // Already cleared or keystore reset
  }
}