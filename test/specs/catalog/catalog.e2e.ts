import { expect } from '@wdio/globals';
import { formatPrice, getFirstCatalogProduct } from '../../helpers/api';
import { step, testCase } from '../../helpers/report';
import { launchCleanApp } from '../../helpers/session';
import { productsPage } from '../../pageobjects/ProductsPage';

describe('Catalog', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  it('should show a catalog product from the API with its name and price when the app starts @smoke', async () => {
    await testCase('CAT-01');
    const product = await getFirstCatalogProduct();

    await step('Catalog is rendered', async () => {
      await expect(productsPage.productList).toBeDisplayed();
    });

    await step(`Card of "${product.name}" shows the API name and price`, async () => {
      await expect(productsPage.productTitle(product.name)).toHaveText(product.name);
      await expect(productsPage.productPrice(product.name)).toHaveText(formatPrice(product.price));
    });
  });
});
