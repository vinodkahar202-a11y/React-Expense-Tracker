import * as Sentry from '@sentry/react-native';
import { APP_ENV, IS_PROD, SENTRY_DSN } from '../../config';

let initialized = false;

export function initMonitoring() {
  if (initialized || !SENTRY_DSN) return;

  Sentry.init({
    dsn: SENTRY_DSN,
    environment: APP_ENV,
    enabled: IS_PROD, // Dev mode mein noise avoid karne ke liye
    tracesSampleRate: IS_PROD ? 0.2 : 1.0,
    enableAutoSessionTracking: true,
    attachStacktrace: true,
    beforeSend(event) {
      // Sensitive headers ya tokens kabhi Sentry par na bhejein
      if (event.request?.headers) {
        delete event.request.headers.Authorization;
        delete event.request.headers.authorization;
      }
      return event;
    },
  });

  initialized = true;
}

export function captureError(error, context = {}) {
  if (!error) return;
  if (__DEV__) {
    console.error('[Monitoring]', error, context);
  }
  if (!initialized) return;

  Sentry.withScope(scope => {
    if (context && typeof context === 'object') {
      Object.entries(context).forEach(([key, value]) => {
        scope.setExtra(key, value);
      });
    }
    Sentry.captureException(error);
  });
}

export function setMonitoringUser(user) {
  if (!initialized) return;
  if (!user) {
    Sentry.setUser(null);
    return;
  }
  Sentry.setUser({
    id: String(user.id || user.serverId || ''),
    email: user.email || undefined,
  });
}

export function wrapRootApp(AppComponent) {
  return SENTRY_DSN ? Sentry.wrap(AppComponent) : AppComponent;
}