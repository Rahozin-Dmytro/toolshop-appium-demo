import allureReporter from '@wdio/allure-reporter';
import { recentDeviceLog } from './deviceLog';

/**
 * Attaches to the Allure report what explains a failure: the device log, the element tree and a screenshot. Called for a
 * failed test and for a failed hook (`wdio.conf.ts`): most specs launch the app in `beforeEach`, and WDIO reports a
 * failure there through `afterHook`, never through `afterTest`.
 */
export async function attachFailureEvidence(): Promise<void> {
  // The device log first: it shows what a screenshot cannot (the app's requests, its process killed or restarted, a
  // crash), and it is read through adb, so it is there even when the session died and the screenshot fails.
  await allureReporter.addAttachment('logcat', await recentDeviceLog(), 'text/plain');
  // The element tree UiAutomator2 sees: it can differ from the screen (an element completely under the status bar is on
  // the screenshot while every lookup answers "no such element"), docs/exploratory.md §5.
  try {
    await allureReporter.addAttachment('page source', await driver.getPageSource(), 'application/xml');
  } catch (error) {
    await allureReporter.addAttachment('page source error', String(error), 'text/plain');
  }
  // A dead session cannot take a screenshot; its error must not replace the test's own failure in the report.
  try {
    await browser.takeScreenshot();
  } catch (error) {
    await allureReporter.addAttachment('screenshot error', String(error), 'text/plain');
  }
}
