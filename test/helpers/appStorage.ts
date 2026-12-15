import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { env } from '../../config/env';

const run = promisify(execFile);

/** React Native AsyncStorage of the app: an SQLite database with one key/value table. */
const STORAGE_DB = `/data/data/${env.app.package}/databases/RKStorage`;
const STORAGE_TABLE = 'catalystLocalStorage';

/** Serial of the session's device (`emulator-5554`), so adb talks to the device the test drives. */
export function deviceSerial(): string {
  const { deviceUDID } = driver.capabilities as { deviceUDID?: unknown };
  if (typeof deviceUDID !== 'string') {
    throw new Error('The Appium session did not report deviceUDID: adb cannot tell which device to use');
  }
  return deviceUDID;
}

/** SQL string literal: single quotes doubled. */
function sqlText(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * Writes one AsyncStorage entry of the app. The app must be stopped (it reads its storage on start) and must have run
 * once since its data was cleared, so that the database exists and belongs to the app. The app is a release build
 * (no `run-as`), so the write goes through `su`: an emulator image with Google APIs has it, a Google Play image does
 * not. The SQL goes in on stdin, so the JSON value passes no shell quoting.
 */
export async function writeAppStorage(key: string, value: string): Promise<void> {
  const sql = `INSERT OR REPLACE INTO ${STORAGE_TABLE} (key, value) VALUES (${sqlText(key)}, ${sqlText(value)});\n`;
  const pending = run(env.android.adb, ['-s', deviceSerial(), 'shell', 'su', '0', 'sqlite3', STORAGE_DB]);
  pending.child.stdin?.end(sql);
  try {
    await pending;
  } catch (error) {
    throw new Error(
      `Could not write "${key}" into the app storage (${STORAGE_DB}); it needs an emulator image with su (Google APIs, not Google Play): ${String(error)}`,
      { cause: error },
    );
  }
}
