import { existsSync, rmSync } from 'node:fs';
import { env } from './config/env';
import { waitForBroadcastIdle } from './test/helpers/deviceReady';
import { attachFailureEvidence } from './test/helpers/failureEvidence';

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
  // forbidOnly: a forgotten `.only` fails the run instead of silently skipping the other tests of its file.
  mochaOpts: { ui: 'bdd', timeout: 90_000, forbidOnly: true },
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

  // The session has installed the app: no test starts until Android has finished with that and with its own boot, or it
  // restarts the app's screen under the test (docs/exploratory.md §5). WDIO only logs an error thrown here
  // (`logs/wdio.log`) and runs the tests anyway.
  before: async function () {
    await waitForBroadcastIdle();
  },

  afterTest: async function (_test, _context, { passed }) {
    if (!passed) await attachFailureEvidence();
  },

  // A failed `beforeEach` (most specs launch the app there) ends here: `afterTest` does not run for it.
  afterHook: async function (_test, _context, { passed }) {
    if (!passed) await attachFailureEvidence();
  },
};
