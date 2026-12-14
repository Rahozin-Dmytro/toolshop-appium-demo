import { expect } from '@wdio/globals';
import { drawer } from '../../components/Drawer';
import { header } from '../../components/Header';
import { createUser, getFirstCatalogProduct, type Product } from '../../helpers/api';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp, loginViaUi, restartApp, seedCart } from '../../helpers/session';
import { cartPage } from '../../pageobjects/CartPage';
import { productsPage } from '../../pageobjects/ProductsPage';

describe('Cart across restarts and sessions', () => {
  let product: Product;

  beforeEach(async () => {
    product = await getFirstCatalogProduct();
  });

  // The product is added through the UI on purpose: the behaviour is that the app saves what the user added.
  it('should keep the cart when the app is restarted @regression', async () => {
    await testCase('CART-08');
    await launchCleanApp();

    await step(`Add "${product.name}", then stop the app and start it again`, async () => {
      await productsPage.addToCart(product.name, 1);
      await restartApp();
    });

    await step(`The cart still holds "${product.name}"`, async () => {
      await expect(header.cartQuantity).toHaveText('1');
      await cartPage.open();
      await expect(cartPage.lineQuantity(product.name)).toHaveText('1');
    });
  });

  it("should keep the guest's cart when the user signs in @regression", async () => {
    await testCase('CART-09');
    const user = await createUser();
    await seedCart([{ product, quantity: 1 }]);

    await step('Sign in', async () => {
      await loginViaUi(user);
    });

    await step(`The cart still holds "${product.name}"`, async () => {
      await expect(header.cartQuantity).toHaveText('1');
      await cartPage.open();
      await expect(cartPage.lineQuantity(product.name)).toHaveText('1');
    });
  });

  // TM-010 (docs/exploratory.md §6): the cart survives logout, and the next user who signs in on the device gets it.
  it.skip('should empty the cart when the user logs out [TM-010] @regression', async () => {
    await testCase('CART-11');
    await knownBug('TM-010');
    const user = await createUser();
    await seedCart([{ product, quantity: 1 }]);
    await loginViaUi(user);
    // The signed-in user has the item: an empty cart below can then come only from the logout.
    await expect(header.cartQuantity).toHaveText('1');

    await step('Log out from the drawer', async () => {
      await header.openDrawer();
      await drawer.logout();
    });

    await step('The cart is empty', async () => {
      await expect(productsPage.productTitle(product.name)).toBeDisplayed();
      await expect(header.cartQuantity).not.toBeDisplayed();
      await cartPage.open();
      await expect(cartPage.emptyCartMessage).toHaveText('Your cart is empty');
    });
  });
});
