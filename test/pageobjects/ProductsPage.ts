import type { ChainablePromiseArray, ChainablePromiseElement } from 'webdriverio';
import { header } from '../components/Header';
import { byA11y, byA11yInList, byTestId } from '../helpers/selectors';
import { filterSortModal } from './FilterSortModal';
import { productDetailsPage } from './ProductDetailsPage';

/** Android key code of Enter: submits the search box (RN `onSubmitEditing`); the app has no search button. */
const KEYCODE_ENTER = 66;

/** Upper bound for scrolling through one list; a filtered list fits in a few screens. */
const MAX_LIST_SCREENS = 10;

/** Arguments of UiAutomator2 `mobile: scrollGesture`; it answers whether the element can still scroll that way. */
interface ScrollGestureArgs {
  elementId: string;
  direction: 'down' | 'up';
  percent: number;
}

/** Adds the names of the next screen, skipping the cards it shares with the end of the previous one (scroll overlap). */
function appendScreen(names: string[], screen: string[]): void {
  let overlap = Math.min(names.length, screen.length);
  while (overlap > 0 && names.slice(-overlap).join('\n') !== screen.slice(0, overlap).join('\n'))
    overlap -= 1;
  names.push(...screen.slice(overlap));
}

/** Choices in Filter & Sort; labels as the modal shows them (`Price (Low-High)`, `Hammer`, `Brand name 2`). */
export interface FilterSortChoice {
  sortBy?: string;
  category?: string;
  brand?: string;
}

/** Products tab: catalog with search, filter/sort and product cards. */
class ProductsPage {
  readonly header = header;

  get productList(): ChainablePromiseElement {
    return $(byTestId('product-list'));
  }

  get searchInput(): ChainablePromiseElement {
    return $(byTestId('search-input'));
  }

  /** The `x` inside the search box; rendered only while the box has text. */
  get clearSearchButton(): ChainablePromiseElement {
    return $(byTestId('clear-search-button'));
  }

  get filterSortButton(): ChainablePromiseElement {
    return $(byTestId('filter-sort-button'));
  }

  /** `No products found :(` in place of the cards when the API returns nothing. */
  get emptyListMessage(): ChainablePromiseElement {
    return $(byTestId('empty-product-list'));
  }

  /** Titles of the cards on screen, top to bottom. UiAutomator reports only the cards inside the visible part of the list. */
  get productTitles(): ChainablePromiseArray {
    return $$(byTestId('product-title'));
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

  /** Any card title: used to wait until the list has rendered at least one card. */
  get anyProductTitle(): ChainablePromiseElement {
    return $(byTestId('product-title'));
  }

  /**
   * Names on the cards currently on screen, top to bottom. The text is read by element id: a card that disappears while
   * the list reloads then fails at once (stale element), instead of WDIO looking it up again by selector, which waits
   * the whole `waitforTimeout` for a card that is gone and stalls any `waitUntil` around this read.
   */
  private async visibleProductNames(): Promise<string[]> {
    const titles = await this.productTitles.getElements();
    return Promise.all(Array.from(titles, (title) => driver.getElementText(title.elementId)));
  }

  /**
   * Names of every card in the list, top to bottom: scrolls back to the top, then reads the screen and scrolls until the
   * list cannot scroll further. Only the cards two neighbouring screens share are counted once, so a card the app shows
   * twice stays twice. Complete for a list of one API page (up to 9 products); longer lists load the next page while
   * scrolling. A gesture up at the top of the list does not reload it (no pull-to-refresh: logcat shows no request).
   */
  async productNames(): Promise<string[]> {
    await this.scrollListToTop();
    const names: string[] = [];
    appendScreen(names, await this.visibleProductNames());
    for (let screen = 1; await this.scrollList('down'); screen += 1) {
      if (screen >= MAX_LIST_SCREENS) {
        throw new Error(
          `Product list still scrolls after ${MAX_LIST_SCREENS} screens: it is longer than one page`,
        );
      }
      appendScreen(names, await this.visibleProductNames());
    }
    // The gesture that reports the end of the list has moved it too.
    appendScreen(names, await this.visibleProductNames());
    return names;
  }

  /**
   * Types the term and submits it with Enter; returns once the cards on screen have changed. A search keeps the old
   * cards until `GET /products/search` answers, then shows the found cards or `No products found :(`. On a filtered list
   * that fits on one screen the app closes the keyboard right after it opens (TM-008) and Enter is lost.
   */
  async search(term: string): Promise<void> {
    await this.anyProductTitle.waitForDisplayed({ timeoutMsg: 'Product list has not loaded' });
    await this.untilCardsChange(async () => {
      await this.searchInput.click();
      // Enter reaches the box only once it has focus: pressed earlier (right after a list reload) it is lost.
      await browser.waitUntil(() => driver.isKeyboardShown(), {
        timeoutMsg: 'Keyboard did not come up after tapping the search box',
      });
      await this.searchInput.setValue(term);
      await driver.execute('mobile: pressKey', { keycode: KEYCODE_ENTER });
      await browser.waitUntil(async () => !(await driver.isKeyboardShown()), {
        timeoutMsg: 'Keyboard still open after submitting the search',
      });
    });
  }

  /** Taps the `x` in the search box; returns once the cards on screen have changed (the unfiltered list is back). */
  async clearSearch(): Promise<void> {
    await this.untilCardsChange(async () => {
      await this.clearSearchButton.click();
      await this.clearSearchButton.waitForDisplayed({
        reverse: true,
        timeoutMsg: 'Search box still has text after tapping its clear button',
      });
    });
  }

  /**
   * Chooses in Filter & Sort (sort first, as a user reads the modal) and taps APPLY. APPLY empties the list and shows
   * `No products found :(` until `GET /products` answers (TM-006), so this returns once cards other than the ones before
   * are on screen. A choice that leaves the first cards as they were, or finds nothing, cannot be told from loading.
   */
  async filterAndSort(choice: FilterSortChoice): Promise<void> {
    await this.anyProductTitle.waitForDisplayed({ timeoutMsg: 'Product list has not loaded' });
    const before = (await this.visibleProductNames()).join(', ');
    await this.filterSortButton.click();
    await filterSortModal.applyButton.waitForDisplayed({ timeoutMsg: 'Filter & Sort did not open' });
    if (choice.sortBy) await filterSortModal.sortBy(choice.sortBy);
    if (choice.category) await filterSortModal.selectCategory(choice.category);
    if (choice.brand) await filterSortModal.selectBrand(choice.brand);
    await filterSortModal.apply();
    await browser.waitUntil(
      async () => {
        const names = await this.visibleProductNames();
        return names.length > 0 && names.join(', ') !== before;
      },
      { timeoutMsg: `No new cards after APPLY: the list still shows ${before || 'nothing'}` },
    );
  }

  /** Scrolls the list until the card is on screen, opens its details and waits for them. */
  async openDetails(productName: string): Promise<void> {
    await $(byA11yInList('product-list', `View details for ${productName}`)).click();
    await productDetailsPage.closeButton.waitForDisplayed({
      timeoutMsg: `Details of "${productName}" did not open`,
    });
  }

  /**
   * Adds the product through its details: the UI tree of a card is flat (`product-item-<id>` has no children, the
   * buttons of all cards are siblings), so a card's own Add to Cart cannot be told from the others' by content.
   * Returns on the Products tab once the details have closed.
   */
  async addToCart(productName: string, quantity = 1): Promise<void> {
    await this.openDetails(productName);
    await productDetailsPage.addToCart(quantity);
  }

  /**
   * Runs the action and waits until the list has its height from before again and shows other names: the answer of the
   * new request. The height matters because the keyboard shrinks the list and UiAutomator reports only the cards on
   * screen, so fewer names while the keyboard is up are not an answer.
   */
  private async untilCardsChange(action: () => Promise<void>): Promise<void> {
    const { height } = await this.productList.getSize();
    const before = (await this.visibleProductNames()).join(', ');
    await action();
    await browser.waitUntil(
      async () =>
        (await this.productList.getSize()).height === height &&
        (await this.visibleProductNames()).join(', ') !== before,
      {
        timeoutMsg: `Expected the list back at ${height} px high with names other than: ${before || 'none'}; check the keyboard and the cards on the screenshot`,
      },
    );
  }

  /** Scrolls up until the list cannot scroll further; at the top already, one gesture answers `false`. */
  private async scrollListToTop(): Promise<void> {
    for (let screen = 1; await this.scrollList('up'); screen += 1) {
      if (screen >= MAX_LIST_SCREENS) {
        throw new Error(`Product list still scrolls up after ${MAX_LIST_SCREENS} screens`);
      }
    }
  }

  /** One scroll gesture along the list; `false` once the list has reached its end in that direction. */
  private async scrollList(direction: ScrollGestureArgs['direction']): Promise<boolean> {
    const elementId = await this.productList.elementId;
    return driver.execute<boolean, [ScrollGestureArgs]>('mobile: scrollGesture', {
      elementId,
      direction,
      percent: 0.6,
    });
  }
}

export const productsPage = new ProductsPage();
