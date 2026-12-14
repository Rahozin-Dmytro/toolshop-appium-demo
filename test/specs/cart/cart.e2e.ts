import { expect } from '@wdio/globals';
import { header } from '../../components/Header';
import { formatTotal, getFirstTwoCatalogProducts, type Product } from '../../helpers/api';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp, seedCart } from '../../helpers/session';
import { cartPage } from '../../pageobjects/CartPage';
import { productsPage } from '../../pageobjects/ProductsPage';

/** The quantity limit of the web app (`You can order at most 99 of this product.`). */
const MAX_QUANTITY = 99;

describe('Cart', () => {
  let first: Product;
  let second: Product;

  beforeEach(async () => {
    [first, second] = await getFirstTwoCatalogProducts();
  });

  it('should show the line price and the cart total when a product is added with quantity 2 @smoke', async () => {
    await testCase('CART-01');
    await launchCleanApp();

    await step(`Add 2 × "${first.name}" from its details`, async () => {
      await productsPage.addToCart(first.name, 2);
    });

    await step('The line costs 2 × the API price, and so does the cart', async () => {
      await cartPage.open();
      await expect(cartPage.lineName(first.name)).toHaveText(first.name);
      await expect(cartPage.lineQuantity(first.name)).toHaveText('2');
      await expect(cartPage.linePrice(first.name)).toHaveText(formatTotal({ product: first, quantity: 2 }));
      await expect(cartPage.totalPrice).toHaveText(formatTotal({ product: first, quantity: 2 }));
    });
  });

  it('should update the line price and the cart total when the quantity is changed @regression', async () => {
    await testCase('CART-02');
    await seedCart([
      { product: first, quantity: 2 },
      { product: second, quantity: 1 },
    ]);
    await cartPage.open();

    await step(`Tap + on the line of "${first.name}"`, async () => {
      await cartPage.increaseQuantity(first.name);
    });

    await step('Only that line changes; the total is the sum of the lines', async () => {
      await expect(cartPage.lineQuantity(first.name)).toHaveText('3');
      await expect(cartPage.linePrice(first.name)).toHaveText(formatTotal({ product: first, quantity: 3 }));
      await expect(cartPage.lineQuantity(second.name)).toHaveText('1');
      await expect(cartPage.linePrice(second.name)).toHaveText(formatTotal({ product: second, quantity: 1 }));
      await expect(cartPage.totalPrice).toHaveText(
        formatTotal({ product: first, quantity: 3 }, { product: second, quantity: 1 }),
      );
    });
  });

  it('should add up the quantity in one line when the same product is added again @regression', async () => {
    await testCase('CART-05');
    await seedCart([{ product: first, quantity: 1 }]);

    await step(`Add "${first.name}" again`, async () => {
      await productsPage.addToCart(first.name, 1);
    });

    await step('One line with quantity 2', async () => {
      await expect(header.cartQuantity).toHaveText('2');
      await cartPage.open();
      await expect(cartPage.lineQuantity(first.name)).toHaveText('2');
      await expect(cartPage.linePrice(first.name)).toHaveText(formatTotal({ product: first, quantity: 2 }));
      await expect(cartPage.lines).toBeElementsArrayOfSize(1);
    });
  });

  it('should keep the quantity at 1 when the user taps - on a line of 1 @regression', async () => {
    await testCase('CART-06');
    await seedCart([{ product: first, quantity: 1 }]);
    await cartPage.open();

    // A tap that changes nothing leaves nothing to wait for. The app handles taps in order, so the + after it shows
    // what the - did: 2 if the line stayed at 1, 1 if it dropped to 0.
    await step('Tap - on the line, then +', async () => {
      await cartPage.decreaseQuantity(first.name);
      await cartPage.increaseQuantity(first.name);
    });

    await step('The line has 2: the - did not go below 1', async () => {
      await expect(cartPage.lineQuantity(first.name)).toHaveText('2');
      await expect(cartPage.linePrice(first.name)).toHaveText(formatTotal({ product: first, quantity: 2 }));
    });
  });

  // TM-009 (docs/exploratory.md §6): the quantity has no upper limit (the web app stops at 99).
  it.skip('should not let the quantity go above 99 when the user taps + at 99 [TM-009] @regression', async () => {
    await testCase('CART-10');
    await knownBug('TM-009');
    await seedCart([{ product: first, quantity: MAX_QUANTITY }]);
    await cartPage.open();

    // As in CART-06: the - after the + shows what the + did. 98 if it stopped at 99, 99 if it went to 100.
    await step(`Tap + at ${MAX_QUANTITY}, then -`, async () => {
      await cartPage.increaseQuantity(first.name);
      await cartPage.decreaseQuantity(first.name);
    });

    await step(`The line has ${MAX_QUANTITY - 1}: the + did not go above ${MAX_QUANTITY}`, async () => {
      await expect(cartPage.lineQuantity(first.name)).toHaveText(String(MAX_QUANTITY - 1));
    });
  });
});
