import type { ChainablePromiseElement } from 'webdriverio';
import { QuantityStepper } from '../components/QuantityStepper';
import { byTestId } from '../helpers/selectors';

/**
 * Product details: a modal over the Products tab, opened from a card (`View details for <name>`). It shows the data the
 * list already has, so opening it sends no request. While it is open the cards behind it are not in the view tree, so
 * the ids it shares with them (`product-title`, `product-price`, `add-to-cart-button`) are unique.
 */
class ProductDetailsPage {
  /** Starts at 1; `-` is disabled at 1 here (a cart line keeps it enabled). */
  readonly quantity = new QuantityStepper();

  get closeButton(): ChainablePromiseElement {
    return $(byTestId('close-button'));
  }

  get title(): ChainablePromiseElement {
    return $(byTestId('product-title'));
  }

  get price(): ChainablePromiseElement {
    return $(byTestId('product-price'));
  }

  get description(): ChainablePromiseElement {
    return $(byTestId('product-description'));
  }

  get addToCartButton(): ChainablePromiseElement {
    return $(byTestId('add-to-cart-button'));
  }

  /**
   * The heart (signed-in users). Its label tells the state: `Add to favorites`, then `Remove from favorites` once
   * `POST /favorites` has answered; without network a tap changes nothing (TM-019).
   */
  get favoriteButton(): ChainablePromiseElement {
    return $(byTestId('favorite-button'));
  }

  /** Taps the heart of a product that is not a favorite yet. The new state is for the test to check. */
  async addToFavorites(): Promise<void> {
    await browser.waitUntil(
      async () => (await this.favoriteButton.getAttribute('content-desc')) === 'Add to favorites',
      {
        timeoutMsg:
          'The heart in the product details does not read "Add to favorites": the product is a favorite already',
      },
    );
    await this.favoriteButton.click();
  }

  /** Closes the details; returns once the Products tab is back. */
  async close(): Promise<void> {
    await this.closeButton.click();
    await this.closeButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Product details still open after tapping Close',
    });
  }

  /**
   * Sets the quantity and taps Add to Cart. The app adds the product to the cart kept on the device (no request) and
   * closes the modal, so this returns once the modal is gone.
   */
  async addToCart(quantity: number): Promise<void> {
    await this.quantity.increaseTo(quantity);
    await this.addToCartButton.click();
    await this.closeButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Product details still open after tapping Add to Cart',
    });
  }
}

export const productDetailsPage = new ProductDetailsPage();
