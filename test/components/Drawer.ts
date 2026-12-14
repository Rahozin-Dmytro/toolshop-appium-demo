import type { ChainablePromiseElement } from 'webdriverio';
import { byA11y, byTestId } from '../helpers/selectors';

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

  get logoutButton(): ChainablePromiseElement {
    return $(byTestId('nav-logout'));
  }

  /** Signed-in items without a test id: found by their label. */
  get invoicesLink(): ChainablePromiseElement {
    return $(byA11y('Invoices'));
  }

  get favoritesLink(): ChainablePromiseElement {
    return $(byA11y('Favorites'));
  }

  async openInvoices(): Promise<void> {
    await this.invoicesLink.waitForDisplayed({ timeoutMsg: 'Invoices item did not appear in the drawer' });
    await this.invoicesLink.click();
  }

  async openFavorites(): Promise<void> {
    await this.favoritesLink.waitForDisplayed({ timeoutMsg: 'Favorites item did not appear in the drawer' });
    await this.favoritesLink.click();
  }

  /** The drawer slides in after the header tap. `waitForClickable` is browser-only, so wait for the item to show. */
  async openSignIn(): Promise<void> {
    await this.signInLink.waitForDisplayed({ timeoutMsg: 'Sign In item did not appear in the drawer' });
    await this.signInLink.click();
  }

  /** Logout has no confirmation: the app closes the drawer and stays on the current tab. */
  async logout(): Promise<void> {
    await this.logoutButton.waitForDisplayed({ timeoutMsg: 'Logout item did not appear in the drawer' });
    await this.logoutButton.click();
    await this.logoutButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Drawer still shows Logout after tapping it',
    });
  }
}

export const drawer = new Drawer();
