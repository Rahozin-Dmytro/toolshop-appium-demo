import { expect } from '@wdio/globals';
import { header } from '../../components/Header';
import { formatTotal, getFirstTwoCatalogProducts, type Product } from '../../helpers/api';
import { step, testCase } from '../../helpers/report';
import { launchCleanApp, seedCart } from '../../helpers/session';
import { cartPage } from '../../pageobjects/CartPage';
import { productsPage } from '../../pageobjects/ProductsPage';

describe('Cart: removing items', () => {
  let first: Product;
  let second: Product;

  beforeEach(async () => {
    [first, second] = await getFirstTwoCatalogProducts();
  });

  it('should say the cart is empty when nothing has been added @regression', async () => {
    await testCase('CART-07');
    await launchCleanApp();

    await step('Open the cart of a fresh app', async () => {
      await cartPage.open();
    });

    await step('The empty-cart message instead of a checkout', async () => {
      await expect(cartPage.emptyCartMessage).toHaveText('Your cart is empty');
      await expect(cartPage.proceedButton).not.toBeDisplayed();
    });
  });

  it('should keep the other line and lower the total when one item is removed @regression', async () => {
    await testCase('CART-04');
    await seedCart([
      { product: first, quantity: 1 },
      { product: second, quantity: 1 },
    ]);
    await cartPage.open();

    await step(`Swipe the line of "${second.name}" left and tap Remove`, async () => {
      await cartPage.removeItem(second);
    });

    await step(`Only "${first.name}" is left, and the total is its price`, async () => {
      await expect(cartPage.lineQuantity(first.name)).toHaveText('1');
      await expect(cartPage.totalPrice).toHaveText(formatTotal({ product: first, quantity: 1 }));
      await expect(cartPage.line(second.name)).not.toBeDisplayed();
    });
  });

  it('should show the empty cart message and hide the cart badge when the last item is removed @regression', async () => {
    await testCase('CART-03');
    await seedCart([{ product: first, quantity: 1 }]);
    await cartPage.open();

    await step(`Remove "${first.name}"`, async () => {
      await cartPage.removeItem(first);
    });

    await step('The cart says it is empty', async () => {
      await expect(cartPage.emptyCartMessage).toHaveText('Your cart is empty');
    });

    await step('Back on the Products tab the cart button has no badge', async () => {
      await cartPage.close();
      await expect(productsPage.productTitle(first.name)).toBeDisplayed();
      await expect(header.cartQuantity).not.toBeDisplayed();
    });
  });
});
