import type { ChainablePromiseElement } from 'webdriverio';
import { header } from '../components/Header';
import { byA11y, byTestId } from '../helpers/selectors';

/** Products tab: catalog with search, filter/sort and product cards. */
class ProductsPage {
  readonly header = header;

  get productList(): ChainablePromiseElement {
    return $(byTestId('product-list'));
  }

  /**
   * Card area with the product's title and price, found by visible name — never by index.
   * Every card repeats the same testIDs (`product-price`, `add-to-cart-button`), so child lookups start here.
   */
  productDetails(productName: string): ChainablePromiseElement {
    return $(byA11y(`View details for ${productName}`));
  }

  /** Visible title inside the card; the card itself is found by its content-desc, which users do not see. */
  productTitle(productName: string): ChainablePromiseElement {
    return this.productDetails(productName).$(byTestId('product-title'));
  }

  productPrice(productName: string): ChainablePromiseElement {
    return this.productDetails(productName).$(byTestId('product-price'));
  }
}

export const productsPage = new ProductsPage();
