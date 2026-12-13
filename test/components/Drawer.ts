import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';

/**
 * Navigation drawer opened from the header. Its items depend on the session:
 * a guest sees Register / Sign In / Contact, a signed-in user sees a greeting, Home / Favorites / Invoices and Logout.
 */
class Drawer {
  get signInLink(): ChainablePromiseElement {
    return $(byTestId('nav-sign-in'));
  }

  /** `Hello, <first name>!` — rendered only for a signed-in user. */
  get welcomeMessage(): ChainablePromiseElement {
    return $(byTestId('nav-welcome'));
  }

  /** The drawer slides in after the header tap. `waitForClickable` is browser-only, so wait for the item to show. */
  async openSignIn(): Promise<void> {
    await this.signInLink.waitForDisplayed({ timeoutMsg: 'Sign In item did not appear in the drawer' });
    await this.signInLink.click();
  }
}

export const drawer = new Drawer();
