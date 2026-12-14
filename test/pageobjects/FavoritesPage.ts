import type { ChainablePromiseElement } from 'webdriverio';
import { drawer } from '../components/Drawer';
import { header } from '../components/Header';
import { SwipeToRemoveRow } from '../components/SwipeToRemoveRow';
import type { Favorite } from '../helpers/api';
import { byA11y, byTestId } from '../helpers/selectors';

/**
 * Favorites: the signed-in user's favorite products, opened from the drawer. The list comes from `GET /favorites` each
 * time the screen opens. A row is `favorite-item-<product id>`; its Remove button, uncovered by a left swipe, carries
 * the id of the favorite itself (`remove-favorite-<favorite id>`), and removing it sends `DELETE /favorites/<id>`.
 */
class FavoritesPage {
  get list(): ChainablePromiseElement {
    return $(byTestId('favorite-list'));
  }

  /** `No Favorites Found`, inside the list when it has no rows. */
  get emptyListMessage(): ChainablePromiseElement {
    return $(byTestId('empty-favorite-list'));
  }

  /** The product name of a row. It is a sibling of `favorite-item-<id>`, not inside it, so its label finds it. */
  productTitle(productName: string): ChainablePromiseElement {
    return $(byA11y(`Product name: ${productName}`));
  }

  /** Opens the screen from the drawer; the rows load after that, so a test waits for what it needs. */
  async open(): Promise<void> {
    await header.openDrawer();
    await drawer.openFavorites();
    await this.list.waitForDisplayed({ timeoutMsg: 'Favorites did not open from the drawer' });
  }

  /** Swipes the favorite's row left, as the hint above the list says, and taps Remove. Returns once the row is gone. */
  async removeFavorite(favorite: Favorite): Promise<void> {
    await new SwipeToRemoveRow(
      () => $(byTestId(`favorite-item-${favorite.product_id}`)),
      () => $(byTestId(`remove-favorite-${favorite.id}`)),
      `favorite of product ${favorite.product_id}`,
    ).remove();
  }
}

export const favoritesPage = new FavoritesPage();
