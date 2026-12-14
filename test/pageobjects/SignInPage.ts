import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';

/** Sign In screen opened from the drawer. On success the app returns to the Products tab. */
class SignInPage {
  get emailInput(): ChainablePromiseElement {
    return $(byTestId('email-input'));
  }

  get passwordInput(): ChainablePromiseElement {
    return $(byTestId('password-input'));
  }

  get loginButton(): ChainablePromiseElement {
    return $(byTestId('login-button'));
  }

  /** Error from the server under the form, e.g. after a wrong password. Field validation uses `password-error`. */
  get errorMessage(): ChainablePromiseElement {
    return $(byTestId('error'));
  }

  get backButton(): ChainablePromiseElement {
    return $(byTestId('back-button'));
  }

  /**
   * The Sign In step of the checkout, once signed in: `Hello <first name>, ready to checkout?`. Same id as the drawer's
   * greeting (`nav-welcome`), which is not on screen at that time.
   */
  get checkoutGreeting(): ChainablePromiseElement {
    return $(byTestId('nav-welcome'));
  }

  /** Proceed to Checkout under the checkout greeting. */
  get proceedButton(): ChainablePromiseElement {
    return $(byTestId('proceed-button'));
  }

  /** From the checkout greeting to the address step. */
  async continueToAddress(): Promise<void> {
    await this.checkoutGreeting.waitForDisplayed({
      timeoutMsg: 'The checkout does not greet a signed-in user',
    });
    await this.proceedButton.click();
    await this.checkoutGreeting.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Still on the checkout greeting after tapping Proceed to Checkout',
    });
  }

  async goBack(): Promise<void> {
    await this.backButton.click();
    await this.loginButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Sign In screen still open after tapping Back',
    });
  }

  /** The form moves up when the keyboard opens: the button is looked up again at tap time, never cached. */
  async login(email: string, password: string): Promise<void> {
    await this.emailInput.waitForDisplayed({ timeoutMsg: 'Sign In screen did not open' });
    await this.emailInput.setValue(email);
    await this.passwordInput.setValue(password);
    await this.loginButton.click();
  }
}

export const signInPage = new SignInPage();
