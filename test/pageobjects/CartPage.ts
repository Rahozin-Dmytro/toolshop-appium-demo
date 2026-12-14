import type { ChainablePromiseArray, ChainablePromiseElement } from 'webdriverio';
import { header } from '../components/Header';
import { QuantityStepper } from '../components/QuantityStepper';
import { SwipeToRemoveRow } from '../components/SwipeToRemoveRow';
import { byA11y, byA11yPrefix, byTestId } from '../helpers/selectors';
import { signInPage } from './SignInPage';

/** Product of a cart line: the name finds the line, the API id finds its Remove button. */
interface CartProduct {
  id: number;
  name: string;
}

/**
 * Cart screen, opened from the header. The cart lives on the device: adding, changing and removing items sends no
 * request. Each line repeats the same test ids (`product-name`, `quantity`, `item-total-price`), so line elements are
 * looked up inside the line, found by its label `<name>, <quantity>, <line price>`.
 */
class CartPage {
  /** Toolbar back arrow (native `Navigate up`). */
  get backButton(): ChainablePromiseElement {
    return $(byA11y('Navigate up'));
  }

  /** `Your cart is empty`, shown instead of the lines and the total. */
  get emptyCartMessage(): ChainablePromiseElement {
    return $(byTestId('empty-cart'));
  }

  get totalPrice(): ChainablePromiseElement {
    return $(byTestId('total-price'));
  }

  get proceedButton(): ChainablePromiseElement {
    return $(byTestId('proceed-button'));
  }

  /** Every line on screen: one per product. */
  get lines(): ChainablePromiseArray {
    return $$(byTestId('cart-item'));
  }

  /** The line of a product. `Pliers, ` does not match `Long Nose Pliers, …`: the label starts with the name. */
  line(productName: string): ChainablePromiseElement {
    return $(byA11yPrefix(`${productName}, `));
  }

  lineName(productName: string): ChainablePromiseElement {
    return this.line(productName).$(byTestId('product-name'));
  }

  lineQuantity(productName: string): ChainablePromiseElement {
    return this.stepper(productName).value;
  }

  linePrice(productName: string): ChainablePromiseElement {
    return this.line(productName).$(byTestId('item-total-price'));
  }

  /** The Remove button sits under the line until the line is swiped left. */
  removeButton(product: CartProduct): ChainablePromiseElement {
    return $(byTestId(`remove-cart-item-${product.id}`));
  }

  /** Opens the cart from the header; the back arrow is on the cart screen only. */
  async open(): Promise<void> {
    await header.openCart();
    await this.backButton.waitForDisplayed({ timeoutMsg: 'Cart did not open after tapping the cart button' });
  }

  /** Back to the tab the cart was opened from. */
  async close(): Promise<void> {
    await this.backButton.click();
    await header.drawerButton.waitForDisplayed({
      timeoutMsg: 'Products tab did not come back after leaving the cart',
    });
  }

  /**
   * Proceed to Checkout. The next screen is the checkout's Sign In step: the login form for a guest, the greeting
   * `Hello <first name>, ready to checkout?` for a signed-in user. Returns once either is on screen.
   */
  async proceedToCheckout(): Promise<void> {
    await this.proceedButton.click();
    await browser.waitUntil(
      async () =>
        (await signInPage.loginButton.isDisplayed()) || (await signInPage.checkoutGreeting.isDisplayed()),
      { timeoutMsg: 'Neither the sign-in form nor the checkout greeting after Proceed to Checkout' },
    );
  }

  /** One tap on `+` of the line. The new quantity and prices are for the test to check. */
  async increaseQuantity(productName: string): Promise<void> {
    await this.stepper(productName).increase();
  }

  /** One tap on `-` of the line. At quantity 1 the app changes nothing, so there is nothing to wait for. */
  async decreaseQuantity(productName: string): Promise<void> {
    await this.stepper(productName).decrease();
  }

  /** Swipes the line left, as the hint above the lines says, and taps Remove. Returns once the line is gone. */
  async removeItem(product: CartProduct): Promise<void> {
    await new SwipeToRemoveRow(
      () => this.line(product.name),
      () => this.removeButton(product),
      product.name,
    ).remove();
  }

  private stepper(productName: string): QuantityStepper {
    return new QuantityStepper(() => this.line(productName));
  }
}

export const cartPage = new CartPage();
