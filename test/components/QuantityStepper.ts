import type { ChainablePromiseElement } from 'webdriverio';
import { byTestId } from '../helpers/selectors';

/**
 * The `-` / quantity / `+` control. The product details modal and every cart line use the same test ids
 * (`decrease-button`, `quantity`, `increase-button`), so a stepper of a cart line looks only inside that line.
 */
export class QuantityStepper {
  /** @param scope the element that holds this stepper; without it the ids must be unique on screen (details modal). */
  constructor(private readonly scope?: () => ChainablePromiseElement) {}

  get value(): ChainablePromiseElement {
    return this.find('quantity');
  }

  get increaseButton(): ChainablePromiseElement {
    return this.find('increase-button');
  }

  get decreaseButton(): ChainablePromiseElement {
    return this.find('decrease-button');
  }

  /** One tap on `+`. Returns at once: the caller checks what the tap changed. */
  async increase(): Promise<void> {
    await this.increaseButton.click();
  }

  /** One tap on `-`. Returns at once: at quantity 1 there is no change to wait for. */
  async decrease(): Promise<void> {
    await this.decreaseButton.click();
  }

  /**
   * Taps `+` until the quantity reads `target`, waiting for each tap to show, so no tap is lost to a re-render. For a
   * few taps (the quantity to add); a cart with many units is written directly (`seedCart`).
   */
  async increaseTo(target: number): Promise<void> {
    const start = Number(await this.value.getText());
    if (start > target) {
      throw new Error(`Quantity is already ${start}, above the requested ${target}: + cannot lower it`);
    }
    for (let current = start; current < target; current += 1) {
      const next = current + 1;
      await this.increaseButton.click();
      await browser.waitUntil(async () => Number(await this.value.getText()) === next, {
        timeoutMsg: `Quantity did not go from ${current} to ${next} after tapping +`,
      });
    }
  }

  private find(testId: string): ChainablePromiseElement {
    return this.scope ? this.scope().$(byTestId(testId)) : $(byTestId(testId));
  }
}
