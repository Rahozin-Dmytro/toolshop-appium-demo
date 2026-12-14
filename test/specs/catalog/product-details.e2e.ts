import { expect } from '@wdio/globals';
import { formatPrice, getFirstCatalogProduct, getOutOfStockProduct } from '../../helpers/api';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp } from '../../helpers/session';
import { productDetailsPage } from '../../pageobjects/ProductDetailsPage';
import { productsPage } from '../../pageobjects/ProductsPage';

describe('Product details', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  it('should show the name, price and description from the API when the user opens a product @smoke', async () => {
    await testCase('CAT-25');
    const product = await getFirstCatalogProduct();

    await step(`Open the details of "${product.name}"`, async () => {
      await productsPage.openDetails(product.name);
    });

    await step('Details show the API name, price and description', async () => {
      await expect(productDetailsPage.title).toHaveText(product.name);
      await expect(productDetailsPage.price).toHaveText(formatPrice(product.price));
      await expect(productDetailsPage.description).toHaveText(product.description);
    });
  });

  // TM-004 (docs/exploratory.md §6): a product with `stock: 0` can be added to the cart (the web app disables it).
  it.skip('should not let the user add a product that is out of stock [TM-004] @regression', async () => {
    await testCase('CAT-27');
    await knownBug('TM-004');
    const product = await getOutOfStockProduct();

    await step(`Open the details of "${product.name}" (stock 0 in the API)`, async () => {
      await productsPage.openDetails(product.name);
    });

    await step('Add to Cart is disabled', async () => {
      await expect(productDetailsPage.title).toHaveText(product.name);
      await expect(productDetailsPage.addToCartButton).toBeDisabled();
    });
  });
});
