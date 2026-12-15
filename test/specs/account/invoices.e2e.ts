import { expect } from '@wdio/globals';
import {
  createUser,
  formatPrice,
  getFirstCatalogProduct,
  getFirstTwoCatalogProducts,
  getInvoice,
  placeOrder,
  type TestUser,
} from '../../helpers/api';
import { toDeviceTime } from '../../helpers/deviceTime';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp, loginViaUi } from '../../helpers/session';
import { invoicesPage } from '../../pageobjects/InvoicesPage';

describe('Invoices', () => {
  let user: TestUser;

  beforeEach(async () => {
    user = await createUser();
    await launchCleanApp();
    await loginViaUi(user);
  });

  it('should list each order with its number and total when the user opens Invoices @smoke', async () => {
    await testCase('ACC-01');
    const [first, second] = await getFirstTwoCatalogProducts();
    const small = await placeOrder(user, [{ product: first, quantity: 1 }]);
    const large = await placeOrder(user, [
      { product: first, quantity: 2 },
      { product: second, quantity: 1 },
    ]);

    await invoicesPage.open();

    await step('Each order shows its number and the total the API stored', async () => {
      await expect(invoicesPage.invoiceNumber(small.invoice_number)).toHaveText(`#${small.invoice_number}`);
      await expect(invoicesPage.invoiceTotal(small.invoice_number)).toHaveText(formatPrice(small.total));
      await expect(invoicesPage.invoiceNumber(large.invoice_number)).toHaveText(`#${large.invoice_number}`);
      await expect(invoicesPage.invoiceTotal(large.invoice_number)).toHaveText(formatPrice(large.total));
    });

    await step('The list holds only these two orders', async () => {
      await expect(invoicesPage.invoices).toBeElementsArrayOfSize(2);
    });
  });

  // TM-016 (docs/exploratory.md §6): the app shows the API's UTC time as local time, without a zone.
  it.skip('should show the order time in the device time zone when the user opens Invoices [TM-016] @regression', async () => {
    await testCase('ACC-02');
    await knownBug('TM-016');
    const product = await getFirstCatalogProduct();
    const order = await placeOrder(user, [{ product, quantity: 1 }]);
    const { invoice_date } = await getInvoice(user, order.invoice_number);

    await invoicesPage.open();

    await expect(invoicesPage.invoiceDate(order.invoice_number)).toHaveText(await toDeviceTime(invoice_date));
  });
});
