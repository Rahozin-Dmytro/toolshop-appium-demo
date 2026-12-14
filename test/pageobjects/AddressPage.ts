import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';
import { paymentPage } from './PaymentPage';

/**
 * Address step of the checkout (`Shipping address`), filled from the signed-in user's profile (street, city, state,
 * country, postcode). Continue to Payment checks that no field is empty.
 */
class AddressPage {
  get streetInput(): ChainablePromiseElement {
    return $(byTestId('address-input'));
  }

  /** Continue to Payment (the same id as the earlier Proceed buttons, on another screen). */
  get continueButton(): ChainablePromiseElement {
    return $(byTestId('proceed-button'));
  }

  async continueToPayment(): Promise<void> {
    await this.streetInput.waitForDisplayed({ timeoutMsg: 'Address step did not open' });
    await this.continueButton.click();
    await paymentPage.methodPicker.waitForDisplayed({
      timeoutMsg: 'Payment step did not open after the address',
    });
  }
}

export const addressPage = new AddressPage();
