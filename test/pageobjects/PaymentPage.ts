import type { ChainablePromiseElement } from 'webdriverio';
import { byPickerOption, byTestId } from '../helpers/selectors';

/** A payment as the user enters it. Every method shows the same two fields (TM-013). */
export interface Payment {
  method: 'Bank Transfer' | 'Cash on Delivery' | 'Credit Card' | 'Buy Now Pay Later' | 'Gift Card';
  accountName: string;
  accountNumber: string;
}

/**
 * Payment step of the checkout. Validate sends `POST /payment/check`; on success the app shows `Payment was successful`
 * and offers Confirm Checkout, which places the order and replaces the form with `Order placed!` and the invoice
 * number. Both messages use the id `confirmation-message`; network failures show `error-message`.
 */
class PaymentPage {
  /** Native Spinner; its options open in a dialog and are found by their text. */
  get methodPicker(): ChainablePromiseElement {
    return $(byTestId('payment-method-picker'));
  }

  /** The chosen method as the picker shows it: a native Spinner, so its id is Android's own, not an RN test id. */
  get chosenMethod(): ChainablePromiseElement {
    return this.methodPicker.$(byTestId('android:id/text1'));
  }

  get accountNameInput(): ChainablePromiseElement {
    return $(byTestId('account-name-input'));
  }

  get accountNumberInput(): ChainablePromiseElement {
    return $(byTestId('account-number-input'));
  }

  get validateButton(): ChainablePromiseElement {
    return $(byTestId('validate-button'));
  }

  /** `Payment was successful` after Validate; `Thanks for your order! Your invoice number is …` after the order. */
  get confirmationMessage(): ChainablePromiseElement {
    return $(byTestId('confirmation-message'));
  }

  /** `Network error during validation.`, `Network error while placing order.` */
  get errorMessage(): ChainablePromiseElement {
    return $(byTestId('error-message'));
  }

  get confirmButton(): ChainablePromiseElement {
    return $(byTestId('checkout-button'));
  }

  /** `Order placed!` with the invoice number; replaces the form. */
  get orderSuccess(): ChainablePromiseElement {
    return $(byTestId('order-success'));
  }

  get homeButton(): ChainablePromiseElement {
    return $(byTestId('home-button'));
  }

  async chooseMethod(method: Payment['method']): Promise<void> {
    await this.methodPicker.click();
    const option = $(byPickerOption(method));
    await option.waitForDisplayed({ timeoutMsg: `Payment method "${method}" is not offered` });
    await option.click();
    await option.waitForDisplayed({ reverse: true, timeoutMsg: 'Payment method list did not close' });
  }

  /** Chooses the method and types the details; the keyboard is closed so the buttons below are where they were. */
  async enterPayment(payment: Payment): Promise<void> {
    await this.methodPicker.waitForDisplayed({ timeoutMsg: 'Payment step did not open' });
    await this.chooseMethod(payment.method);
    await this.accountNameInput.setValue(payment.accountName);
    await this.accountNumberInput.setValue(payment.accountNumber);
    if (await driver.isKeyboardShown()) await driver.hideKeyboard();
  }

  /** Taps Validate and leaves the result to the caller: success, an error, or nothing. */
  async validate(): Promise<void> {
    await this.validateButton.click();
  }

  /** Enters the payment, validates it and waits until the app offers Confirm Checkout. */
  async enterValidPayment(payment: Payment): Promise<void> {
    await this.enterPayment(payment);
    await this.validate();
    await this.confirmButton.waitForDisplayed({
      timeoutMsg: `Confirm Checkout not offered after validating ${payment.method}: check the message on the screenshot`,
    });
  }

  /** Confirms the order and waits for `Order placed!`. */
  async confirmOrder(): Promise<void> {
    await this.confirmButton.click();
    await this.orderSuccess.waitForDisplayed({ timeoutMsg: 'No order confirmation after Confirm Checkout' });
  }

  /** Back to Home after the order; returns on the Products tab. */
  async backToHome(): Promise<void> {
    await this.homeButton.click();
    await this.homeButton.waitForDisplayed({ reverse: true, timeoutMsg: 'Still on the order confirmation' });
  }
}

export const paymentPage = new PaymentPage();
