import { expect } from '@wdio/globals';
import {
  addFavorite,
  createUser,
  getFavorites,
  getFirstCatalogProduct,
  type Product,
  type TestUser,
} from '../../helpers/api';
import { step, testCase } from '../../helpers/report';
import { launchCleanApp, loginViaUi } from '../../helpers/session';
import { favoritesPage } from '../../pageobjects/FavoritesPage';
import { productDetailsPage } from '../../pageobjects/ProductDetailsPage';
import { productsPage } from '../../pageobjects/ProductsPage';

describe('Favorites', () => {
  let product: Product;
  let user: TestUser;

  beforeEach(async () => {
    product = await getFirstCatalogProduct();
    user = await createUser();
  });

  it('should list the product in Favorites when the user adds it from the product details @regression', async () => {
    await testCase('ACC-03');
    await launchCleanApp();
    await loginViaUi(user);

    await step('Add the product to favorites in its details', async () => {
      await productsPage.openDetails(product.name);
      await productDetailsPage.addToFavorites();
      await expect(productDetailsPage.favoriteButton).toHaveAttribute(
        'content-desc',
        'Remove from favorites',
      );
      await productDetailsPage.close();
    });

    await step('Favorites lists the product', async () => {
      await favoritesPage.open();
      await expect(favoritesPage.productTitle(product.name)).toHaveText(product.name);
    });
  });

  it('should remove the favorite when the user swipes it left and taps Remove @regression', async () => {
    await testCase('ACC-04');
    const favorite = await addFavorite(user, product);
    await launchCleanApp();
    await loginViaUi(user);
    await step('Swipe the favorite left and tap Remove', async () => {
      await favoritesPage.open();
      await favoritesPage.removeFavorite(favorite);
    });

    await step('The list is empty, on the screen and in the API', async () => {
      await expect(favoritesPage.emptyListMessage).toHaveText('No Favorites Found');
      const favorites = await getFavorites(user);
      expect(favorites).toHaveLength(0);
    });
  });
});
