import { expect } from '@wdio/globals';
import { header } from '../../components/Header';
import {
  createUser,
  getFirstCatalogProduct,
  getInvoices,
  type Product,
  type TestUser,
} from '../../helpers/api';
import { setAirplaneMode } from '../../helpers/network';
import { knownBug, step, testCase } from '../../helpers/report';
import { loginViaUi, seedCart } from '../../helpers/session';
import { addressPage } from '../../pageobjects/AddressPage';
import { cartPage } from '../../pageobjects/CartPage';
import { type Payment, paymentPage } from '../../pageobjects/PaymentPage';
import { productsPage } from '../../pageobjects/ProductsPage';
import { signInPage } from '../../pageobjects/SignInPage';

const bankTransfer: Payment = {
  method: 'Bank Transfer',
  accountName: 'Auto Tester',
  accountNumber: '123456789',
};

describe('Checkout', () => {
  let product: Product;
  let user: TestUser;

  /** Signed in with a cart of one product, at the payment step (the address comes from the profile). */
  async function openPaymentStep(): Promise<void> {
    await loginViaUi(user);
    await cartPage.open();
    await cartPage.proceedToCheckout();
    await signInPage.continueToAddress();
    await addressPage.continueToPayment();
  }

  beforeEach(async () => {
    product = await getFirstCatalogProduct();
    user = await createUser();
    await seedCart([{ product, quantity: 1 }]);
  });

  it('should place the order with the chosen payment when a signed-in user checks out @smoke', async () => {
    await testCase('CHK-01');
    await openPaymentStep();

    await step('Pay by bank transfer and confirm', async () => {
      await paymentPage.enterValidPayment(bankTransfer);
      await paymentPage.confirmOrder();
    });

    await step(
      'One order is stored with the cart, the address and the payment; the app shows its number',
      async () => {
        const invoices = await getInvoices(user);
        expect(invoices).toHaveLength(1);
        const [invoice] = invoices;
        expect(invoice).toMatchObject({
          total: product.price,
          payment_method: bankTransfer.method,
          payment_account_name: bankTransfer.accountName,
          payment_account_number: bankTransfer.accountNumber,
          billing_address: user.address.street,
          billing_city: user.address.city,
          billing_state: user.address.state,
          billing_country: user.address.country,
          billing_postcode: user.address.postcode,
          invoicelines: [{ product_id: product.id, unit_price: product.price, quantity: 1 }],
        });
        await expect(paymentPage.confirmationMessage).toHaveText(
          `Thanks for your order! Your invoice number is ${invoice?.invoice_number ?? ''}`,
        );
      },
    );
  });

  it('should empty the cart when the order is placed @regression', async () => {
    await testCase('CHK-02');
    await openPaymentStep();
    await paymentPage.enterValidPayment(bankTransfer);

    await step('Confirm the order and go back home', async () => {
      await paymentPage.confirmOrder();
      await paymentPage.backToHome();
    });

    await step('No badge, and the cart is empty', async () => {
      await expect(productsPage.productTitle(product.name)).toBeDisplayed();
      await expect(header.cartQuantity).not.toBeDisplayed();
      await cartPage.open();
      await expect(cartPage.emptyCartMessage).toHaveText('Your cart is empty');
    });
  });

  it('should ask a guest to sign in and then greet them when they proceed to checkout @regression', async () => {
    await testCase('CHK-03');

    await step('As a guest, open the cart and proceed to checkout', async () => {
      await cartPage.open();
      await cartPage.proceedToCheckout();
    });

    await step('Sign in on the checkout form', async () => {
      await expect(signInPage.loginButton).toBeDisplayed();
      await signInPage.login(user.email, user.password);
    });

    await step('The checkout greets the user by first name', async () => {
      await expect(signInPage.checkoutGreeting).toHaveText(`Hello ${user.firstName}, ready to checkout?`);
    });
  });

  // TM-011 (docs/exploratory.md §6): empty payment details pass the check (`Payment was successful`).
  it.skip('should not let the user validate a bank transfer without account details [TM-011] @regression', async () => {
    await testCase('CHK-05');
    await knownBug('TM-011');
    await openPaymentStep();

    await step('Choose bank transfer and leave its fields empty', async () => {
      await paymentPage.chooseMethod('Bank Transfer');
    });

    await step('Validate is disabled', async () => {
      await expect(paymentPage.chosenMethod).toHaveText('Bank Transfer');
      await expect(paymentPage.validateButton).toBeDisabled();
    });
  });

  // TM-012 (docs/exploratory.md §6): after a successful check, other details can be confirmed without a new check.
  it.skip('should ask for a new check when the payment method is changed after a successful one [TM-012] @regression', async () => {
    await testCase('CHK-06');
    await knownBug('TM-012');
    await openPaymentStep();
    await paymentPage.enterValidPayment(bankTransfer);

    await step('Switch to cash on delivery', async () => {
      await paymentPage.chooseMethod('Cash on Delivery');
    });

    await step('Confirm Checkout is no longer offered', async () => {
      await expect(paymentPage.chosenMethod).toHaveText('Cash on Delivery');
      await expect(paymentPage.confirmButton).not.toBeDisplayed();
    });
  });

  describe('without network', () => {
    afterEach(async () => {
      await setAirplaneMode(false);
    });

    it('should explain the network error and not offer Confirm when the payment is validated offline @regression', async () => {
      await testCase('CHK-04');
      await openPaymentStep();
      await paymentPage.enterPayment(bankTransfer);

      await step('Turn on airplane mode and validate', async () => {
        await setAirplaneMode(true);
        await paymentPage.validate();
      });

      await step('A network error, and no Confirm Checkout', async () => {
        await expect(paymentPage.errorMessage).toHaveText('Network error during validation.');
        await expect(paymentPage.confirmButton).not.toBeDisplayed();
      });
    });
  });
});
