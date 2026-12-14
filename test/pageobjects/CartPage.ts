import type { ChainablePromiseArray, ChainablePromiseElement } from 'webdriverio';
import { header } from '../components/Header';
import { QuantityStepper } from '../components/QuantityStepper';
import { byA11y, byA11yPrefix, byTestId } from '../helpers/selectors';
import { signInPage } from './SignInPage';

/** Product of a cart line: the name finds the line, the API id finds its Remove button. */
interface CartProduct {
  id: number;
  name: string;
}

/** Share of the line's width the swipe covers; the Remove button takes the right quarter of the row. */
const SWIPE_PERCENT = 0.75;

/**
 * Cart screen, opened from the header. The cart lives on the device: adding, changing and removing items sends no
 * request. Each line repeats the same test ids (`product-name`, `quantity`, `item-total-price`), so line elements are
 * looked up inside the line, found by its label `<name>, <quantity>, <line price>`.
 */
class CartPage {
  readonly header = header;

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
    await this.header.openCart();
    await this.backButton.waitForDisplayed({ timeoutMsg: 'Cart did not open after tapping the cart button' });
  }

  /** Back to the tab the cart was opened from. */
  async close(): Promise<void> {
    await this.backButton.click();
    await this.header.drawerButton.waitForDisplayed({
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

  /**
   * Swipes the line left, as the hint above the lines says, and taps the Remove button it uncovers. Before the swipe
   * the line covers the button, and a tap on the button's centre lands on the line, so this waits until the line's
   * right edge is left of that centre. Returns once the line is gone.
   */
  async removeItem(product: CartProduct): Promise<void> {
    await this.line(product.name).waitForDisplayed({ timeoutMsg: `No cart line for "${product.name}"` });
    await driver.execute('mobile: swipeGesture', {
      elementId: await this.line(product.name).elementId,
      direction: 'left',
      percent: SWIPE_PERCENT,
    });
    // Both elements are looked up again on every check: the swipe may re-render them.
    await browser.waitUntil(
      async () => {
        const line = this.line(product.name);
        const button = this.removeButton(product);
        const [lineAt, lineSize, buttonAt, buttonSize] = await Promise.all([
          line.getLocation(),
          line.getSize(),
          button.getLocation(),
          button.getSize(),
        ]);
        return lineAt.x + lineSize.width < buttonAt.x + buttonSize.width / 2;
      },
      { timeoutMsg: `Line of "${product.name}" did not slide left to uncover its Remove button` },
    );
    await this.removeButton(product).click();
    await this.line(product.name).waitForDisplayed({
      reverse: true,
      timeoutMsg: `Line of "${product.name}" still in the cart after tapping Remove`,
    });
  }

  private stepper(productName: string): QuantityStepper {
    return new QuantityStepper(() => this.line(productName));
  }
}

export const cartPage = new CartPage();
