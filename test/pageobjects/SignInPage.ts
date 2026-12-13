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
