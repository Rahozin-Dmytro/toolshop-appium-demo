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

/**
 * Fresh app for every test without UI clicks. Cart, session token and settings live on the device,
 * so clearing the app data is the only reliable reset.
 * The app is stopped first: clearing a running app removes its task asynchronously, and that removal killed the
 * process `activateApp` had just started (logcat: "Killing … remove task", then "failed to attach"), leaving no window.
 * Returns once the first screen (Products) has rendered, so the test never taps during the cold start.
 */
export async function launchCleanApp(): Promise<void> {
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
    timeoutMsg: `Sign In screen still open for ${user.email} after tapping Login: check password-error on the screenshot; a 401 right after user creation may mean the shared database was reset`,
  });
  await productsPage.productList.waitForDisplayed({ timeoutMsg: 'Products tab did not open after sign-in' });
}
