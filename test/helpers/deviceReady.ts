import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { env } from '../../config/env';
import { deviceSerial } from './appStorage';

const run = promisify(execFile);

/** In CI the queue was still busy 35 s after the app was installed; an idle device answers in under a second. */
const BROADCAST_IDLE_TIMEOUT = 120_000;

/**
 * Returns once Android has delivered every pending broadcast. `sys.boot_completed` comes earlier than that: for up to a
 * minute the system still hands out `BOOT_COMPLETED`, and the `PACKAGE_ADDED` of the app Appium has just installed waits
 * in the same queue. When it is handled at last, Android restarts the app's activity, and the app is back on its first
 * screen in the middle of a test (docs/exploratory.md §5).
 */
export async function waitForBroadcastIdle(): Promise<void> {
  try {
    await run(env.android.adb, ['-s', deviceSerial(), 'shell', 'am', 'wait-for-broadcast-idle'], {
      timeout: BROADCAST_IDLE_TIMEOUT,
    });
  } catch (error) {
    throw new Error(
      `Could not wait for Android to deliver its pending broadcasts (limit ${BROADCAST_IDLE_TIMEOUT / 1000} s), so the app may restart in the middle of a test: ${String(error)}`,
      { cause: error },
    );
  }
}
