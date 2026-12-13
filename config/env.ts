import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

if (existsSync('.env')) process.loadEnvFile('.env');

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing env variable ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

/** `new URL('products', base)` keeps the base path only when the base ends with a slash. */
function withTrailingSlash(url: string): string {
  return url.endsWith('/') ? url : `${url}/`;
}

export const env = {
  ci: process.env.CI === 'true',
  headless: process.env.HEADLESS === 'true',
  apiBaseUrl: withTrailingSlash(required('API_BASE_URL')),
  app: {
    url: required('APP_URL'),
    sha256: required('APP_SHA256'),
    path: resolve(required('APP_PATH')),
    package: required('APP_PACKAGE'),
  },
  android: {
    avd: required('ANDROID_AVD'),
  },
} as const;
