import { env } from '../../config/env';
import { drawer } from '../components/Drawer';
import { header } from '../components/Header';
import { productsPage } from '../pageobjects/ProductsPage';
import { signInPage } from '../pageobjects/SignInPage';
import type { CartLine, TestUser } from './api';
import { writeAppStorage } from './appStorage';

/** AsyncStorage key of the app's cart store (a persisted zustand store, version 0); checkout data lives in it too. */
const CART_STORAGE_KEY = 'cart-storage';
const CART_STORAGE_VERSION = 0;

/** The cart badge counts the units and stops at `99+`. */
const BADGE_MAX = 99;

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
 * Sends the app to the background with Home, then stops it. The app leaves the screen before it is stopped:
 * `clearApp` (`pm clear`) force-removes an activity whose window is still animating out, and ~1 s later Android kills
 * the package's processes that are not attached yet, so a process `activateApp` started just before dies with no window
 * (logcat "Destroy timeout of remove-task", "failed to attach"). Home + stop + window animations off (`wdio.conf.ts`):
 * the force-removal showed in logcat in 0 of 30 sessions, against 16 of 30 before; it killed the app in about 1 launch
 * of 40 (docs/exploratory.md §5).
 */
async function stopApp(): Promise<void> {
  await driver.execute('mobile: pressKey', { keycode: KEYCODE_HOME });
  await browser.waitUntil(
    async () => (await driver.queryAppState(env.app.package)) <= RUNNING_IN_BACKGROUND,
    {
      timeoutMsg: 'App did not leave the foreground after the Home key',
    },
  );
  await driver.terminateApp(env.app.package);
}

/** Starts the stopped app; returns once its window and header (drawer button) are on screen. */
async function startApp(launch: string): Promise<void> {
  await driver.activateApp(env.app.package);
  await header.drawerButton.waitForDisplayed({
    timeout: APP_COLD_START_TIMEOUT,
    timeoutMsg: `App did not render its first screen within ${APP_COLD_START_TIMEOUT / 1000} s of ${launch}`,
  });
}

/**
 * Fresh app for every test without UI clicks. Cart, session token and settings live on the device,
 * so clearing the app data is the only reliable reset. Returns once the app window and its header are on screen; the
 * product list loads from the API after that, so a test that needs it waits for it itself.
 */
export async function launchCleanApp(): Promise<void> {
  await stopApp();
  await driver.execute('mobile: clearApp', { appId: env.app.package });
  await startApp('a clean launch');
}

/** Stops the app and starts it again with its data kept (cart, session token), as a user who closes and reopens it. */
export async function restartApp(): Promise<void> {
  await stopApp();
  await startApp('a restart');
}

/**
 * Fresh app whose cart already holds the given lines, without tapping through the catalog: API v4 has no cart, the app
 * keeps it in its own storage, so this writes it there, as the web suite writes its cart id into `sessionStorage`. The
 * app runs once (it creates its storage), is stopped, gets the cart written and starts again. Returns once the badge
 * counts the units; a badge that does not means the app stores its cart differently now (see docs/exploratory.md).
 */
export async function seedCart(lines: CartLine[]): Promise<void> {
  if (lines.length === 0)
    throw new Error('seedCart needs at least one line; an empty cart is launchCleanApp()');
  const cart = {
    state: {
      billingAddress: null,
      paymentDetails: null,
      cartItems: lines.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        is_rental: product.is_rental,
        price: product.price,
        quantity,
      })),
    },
    version: CART_STORAGE_VERSION,
  };
  const units = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  const badge = units > BADGE_MAX ? `${BADGE_MAX}+` : String(units);

  await launchCleanApp();
  await stopApp();
  await writeAppStorage(CART_STORAGE_KEY, JSON.stringify(cart));
  await startApp('a restart with a seeded cart');
  await browser.waitUntil(
    async () => (await header.cartQuantity.isDisplayed()) && (await header.cartQuantity.getText()) === badge,
    {
      timeoutMsg: `Cart badge does not read ${badge} after the cart was written to "${CART_STORAGE_KEY}": the app may store its cart differently now`,
    },
  );
}

/**
 * Opens Sign In from the drawer and submits the form. Returns at once: the outcome (signed in, or an error under the
 * form) is for the caller to wait for or check.
 */
export async function submitSignIn(email: string, password: string): Promise<void> {
  await header.openDrawer();
  await drawer.openSignIn();
  await signInPage.login(email, password);
}

/**
 * Signs in through the UI: the app has no screen deep links and keeps its token on the device,
 * so an API-created user still has to log in through the drawer. Ends back on the Products tab.
 */
export async function loginViaUi(user: TestUser): Promise<void> {
  await submitSignIn(user.email, user.password);
  await signInPage.loginButton.waitForDisplayed({
    reverse: true,
    timeoutMsg: `Sign In screen still open for ${user.email} after tapping Login: check the text of "error" on the screenshot; Unauthorized right after user creation may mean the shared database was reset`,
  });
  await productsPage.productList.waitForDisplayed({ timeoutMsg: 'Products tab did not open after sign-in' });
}
