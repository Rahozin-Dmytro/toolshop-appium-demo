import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { env } from '../../config/env';
import { deviceSerial } from './appStorage';

const run = promisify(execFile);

/** Lines kept for a failed test: about the last minute of the emulator's log, every tag. */
const LOGCAT_LINES = 3000;

/**
 * The end of the device log with times, for the report of a failed test. The screenshot shows where the app ended up;
 * the log shows how: the app's requests (`ReactNativeJS`), its process killed or started again (`ActivityManager`,
 * `ActivityTaskManager`), a crash (`AndroidRuntime`). A log that cannot be read says why, so the report still has it.
 */
export async function recentDeviceLog(): Promise<string> {
  try {
    const { stdout } = await run(
      env.android.adb,
      ['-s', deviceSerial(), 'logcat', '-d', '-v', 'time', '-t', String(LOGCAT_LINES)],
      { maxBuffer: 32 * 1024 * 1024 },
    );
    return stdout;
  } catch (error) {
    return `The device log could not be read: ${String(error)}`;
  }
}
