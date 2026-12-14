import type { ChainablePromiseArray, ChainablePromiseElement } from 'webdriverio';
import { drawer } from '../components/Drawer';
import { header } from '../components/Header';
import { byA11yPrefix, byTestId } from '../helpers/selectors';

/**
 * Invoices: the signed-in user's orders, opened from the drawer. The list comes from `GET /invoices` each time the
 * screen opens, newest first. Every row repeats the same test ids (`invoice-number`, `invoice-total`, `invoice-date`),
 * so they are looked up inside the row, whose own id carries the invoice number (`invoice-item-INV-2026000004`).
 */
class InvoicesPage {
  get list(): ChainablePromiseElement {
    return $(byTestId('invoice-list'));
  }

  /** Every row: their labels read `Invoice <number>, <date>, total <total>`. */
  get invoices(): ChainablePromiseArray {
    return $$(byA11yPrefix('Invoice INV-'));
  }

  invoice(invoiceNumber: string): ChainablePromiseElement {
    return $(byTestId(`invoice-item-${invoiceNumber}`));
  }

  /** `#INV-2026000004` */
  invoiceNumber(invoiceNumber: string): ChainablePromiseElement {
    return this.invoice(invoiceNumber).$(byTestId('invoice-number'));
  }

  /** `$40.31` */
  invoiceTotal(invoiceNumber: string): ChainablePromiseElement {
    return this.invoice(invoiceNumber).$(byTestId('invoice-total'));
  }

  /** `2026-12-14 17:07:55`: the API's UTC time as it is (TM-016). */
  invoiceDate(invoiceNumber: string): ChainablePromiseElement {
    return this.invoice(invoiceNumber).$(byTestId('invoice-date'));
  }

  /** Opens the screen from the drawer; the rows load after that, so a test waits for the row it needs. */
  async open(): Promise<void> {
    await header.openDrawer();
    await drawer.openInvoices();
    await this.list.waitForDisplayed({ timeoutMsg: 'Invoices did not open from the drawer' });
  }
}

export const invoicesPage = new InvoicesPage();
