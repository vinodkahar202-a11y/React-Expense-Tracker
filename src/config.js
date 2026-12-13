import Config from 'react-native-config';

export const APP_ENV = Config.APP_ENV || (__DEV__ ? 'development' : 'production');

export const API_BASE_URL = (
  Config.API_BASE_URL ||
  (__DEV__ ? 'http://10.247.203.1:5237' : 'https://api.yourdomain.com')
).replace(/\/+$/, '');

export const SENTRY_DSN = Config.SENTRY_DSN || '';

export const IS_PROD = APP_ENV === 'production' && !__DEV__;