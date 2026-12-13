import { env } from '../../config/env';
import { drawer } from '../components/Drawer';
import { header } from '../components/Header';
import { productsPage } from '../pageobjects/ProductsPage';
import { signInPage } from '../pageobjects/SignInPage';
import type { TestUser } from './api';

/**
 * A cold start after a data wipe is slower than any screen change: on the API 34 emulator the first frame comes
 * 5–7 s after launch (logcat "Displayed +5…7s"), and UiAutomator2 sees the rendered Products screen after 10–14 s.
 * Only the launch gets this budget; every other wait keeps the global `waitforTimeout`.
 */
const APP_COLD_START_TIMEOUT = 30_000;

/** Android key code of Home; `queryAppState` answers 1 = not running, 2–3 = background, 4 = foreground. */
const KEYCODE_HOME = 3;
const RUNNING_IN_BACKGROUND = 3;

/**
 * Fresh app for every test without UI clicks. Cart, session token and settings live on the device,
 * so clearing the app data is the only reliable reset.
 * The app leaves the screen before it is stopped. `clearApp` (`pm clear`) force-removes an activity whose window is
 * still animating out, and ~1 s later Android kills the package's processes that are not attached yet: a process
 * `activateApp` started just before dies with no window (logcat "Destroy timeout of remove-task", "failed to attach").
 * Home + stop + window animations off (`wdio.conf.ts`): 0 of 30 sessions hit that state, against 16 of 30 before
 * (docs/exploratory.md §5). Returns once the app window and its header (drawer button) are on screen; the product
 * list loads from the API after that, so a test that needs it waits for it itself.
 */
export async function launchCleanApp(): Promise<void> {
  await driver.execute('mobile: pressKey', { keycode: KEYCODE_HOME });
  await browser.waitUntil(
    async () => (await driver.queryAppState(env.app.package)) <= RUNNING_IN_BACKGROUND,
    {
      timeoutMsg: 'App did not leave the foreground after the Home key',
    },
  );
  await driver.terminateApp(env.app.package);
  await driver.execute('mobile: clearApp', { appId: env.app.package });
  await driver.activateApp(env.app.package);
  await header.drawerButton.waitForDisplayed({
    timeout: APP_COLD_START_TIMEOUT,
    timeoutMsg: `App did not render its first screen within ${APP_COLD_START_TIMEOUT / 1000} s of a clean launch`,
  });
}

/**
 * Signs in through the UI: the app has no screen deep links and keeps its token on the device,
 * so an API-created user still has to log in through the drawer. Ends back on the Products tab.
 */
export async function loginViaUi(user: TestUser): Promise<void> {
  await header.openDrawer();
  await drawer.openSignIn();
  await signInPage.login(user.email, user.password);
  await signInPage.loginButton.waitForDisplayed({
    reverse: true,
    timeoutMsg: `Sign In screen still open for ${user.email} after tapping Login: check the text of "error" on the screenshot; Unauthorized right after user creation may mean the shared database was reset`,
  });
  await productsPage.productList.waitForDisplayed({ timeoutMsg: 'Products tab did not open after sign-in' });
}
