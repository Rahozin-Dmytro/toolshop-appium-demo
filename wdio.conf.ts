import { existsSync, rmSync } from 'node:fs';
import allureReporter from '@wdio/allure-reporter';
import { env } from './config/env';
import { recentDeviceLog } from './test/helpers/deviceLog';

export const config: WebdriverIO.Config = {
  runner: 'local',
  tsConfigPath: './tsconfig.json',
  specs: ['./test/specs/**/*.e2e.ts'],
  // One emulator = one session at a time.
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:avd': env.android.avd,
      'appium:isHeadless': env.headless,
      'appium:app': env.app.path,
      'appium:appPackage': env.app.package,
      'appium:autoGrantPermissions': true,
      // React Native exposes testID as a bare resource-id ("search-input"), without the "<package>:id/" prefix.
      'appium:settings': { disableIdLocatorAutocompletion: true },
      // Window and transition animations off for the session (Appium restores them after it). With them on, clearing
      // the app while its window still animated out let Android kill the freshly launched app ~1 s later
      // (docs/exploratory.md §5). Also keeps the drawer from sliding while a test taps it.
      'appium:disableWindowAnimation': true,
      // Cold start of the emulator and first install of the UiAutomator2 server happen while the session is created.
      'appium:avdLaunchTimeout': 180_000,
      'appium:avdReadyTimeout': 180_000,
      'appium:uiautomator2ServerInstallTimeout': 120_000,
    },
  ],
  services: [['appium', { args: { log: './logs/appium.log' } }]],

  logLevel: 'warn',
  outputDir: './logs',
  waitforTimeout: 10_000,
  connectionRetryTimeout: 240_000,
  connectionRetryCount: 1,

  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 90_000 },
  reporters: [
    'spec',
    [
      'allure',
      {
        outputDir: 'allure-results',
        disableWebdriverStepsReporting: true,
        disableWebdriverScreenshotsReporting: false,
      },
    ],
  ],

  onPrepare: function () {
    // A report shows one run: results left from earlier runs would count every test again.
    rmSync('allure-results', { recursive: true, force: true });
    if (!existsSync(env.app.path))
      throw new Error(`App not found at ${env.app.path}. Run: npm run app:fetch`);
  },

  afterTest: async function (_test, _context, { passed }) {
    if (passed) return;
    // The device log first: it shows what a screenshot cannot (the app's requests, its process killed or restarted, a
    // crash), and it is read through adb, so it is there even when the session died and the screenshot fails.
    await allureReporter.addAttachment('logcat', await recentDeviceLog(), 'text/plain');
    // The element tree UiAutomator2 sees: it can differ from the screen (a stale tree after a restart shows the app on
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
  },
};
