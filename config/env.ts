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
  headless: process.env.HEADLESS === 'true',
  /** Folder of the docs on GitHub, for the case and bug links of the Allure report; optional. */
  reportDocsUrl: process.env.REPORT_DOCS_URL || undefined,
  apiBaseUrl: withTrailingSlash(required('API_BASE_URL')),
  app: {
    url: required('APP_URL'),
    sha256: required('APP_SHA256'),
    path: resolve(required('APP_PATH')),
    package: required('APP_PACKAGE'),
  },
  android: {
    avd: required('ANDROID_AVD'),
    /**
     * adb of the Android SDK, for helpers that write app data on the emulator (`seedCart`). Read on first use, so
     * commands that never touch a device (`npm run app:fetch`) do not need `ANDROID_HOME`.
     */
    get adb(): string {
      const sdk = process.env.ANDROID_HOME;
      if (!sdk)
        throw new Error('Missing env variable ANDROID_HOME: set it to the Android SDK folder (see README).');
      return resolve(sdk, 'platform-tools', 'adb');
    },
  },
} as const;
