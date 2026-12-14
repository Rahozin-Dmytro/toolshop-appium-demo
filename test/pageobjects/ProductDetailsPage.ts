import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';

/**
 * Product details: a modal over the Products tab, opened from a card (`View details for <name>`). It shows the data the
 * list already has, so opening it sends no request. While it is open the cards behind it are not in the view tree, so
 * the ids it shares with them (`product-title`, `product-price`, `add-to-cart-button`) are unique.
 */
class ProductDetailsPage {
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
}

export const productDetailsPage = new ProductDetailsPage();
