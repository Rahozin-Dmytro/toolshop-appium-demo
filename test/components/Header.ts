import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';

/** Top bar shared by the Products and Rentals tabs. */
class Header {
  get drawerButton(): ChainablePromiseElement {
    return $(byTestId('drawer-button'));
  }

  get cartButton(): ChainablePromiseElement {
    return $(byTestId('cart-button'));
  }

  /** Badge with the number of items; rendered only when the cart is not empty. */
  get cartQuantity(): ChainablePromiseElement {
    return $(byTestId('cart-quantity'));
  }

  async openCart(): Promise<void> {
    await this.cartButton.click();
  }

  async openDrawer(): Promise<void> {
    await this.drawerButton.click();
  }
}

export const header = new Header();
