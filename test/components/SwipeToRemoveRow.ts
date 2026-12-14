import type { ChainablePromiseElement } from 'webdriverio';

/** Share of the row's width the swipe covers; the Remove button takes the right quarter of the row. */
const SWIPE_PERCENT = 0.75;

/**
 * A list row that a left swipe slides away to uncover its Remove button (cart lines, favorites). Before the swipe the
 * row covers the button, and a tap on the button's centre lands on the row, so `remove()` waits until the row's right
 * edge is left of that centre. A swipe of any length stops at the same open position: swiping alone never removes.
 */
export class SwipeToRemoveRow {
  /**
   * @param row the row the user swipes
   * @param removeButton the button under it
   * @param name what the row shows, for the wait messages
   */
  constructor(
    private readonly row: () => ChainablePromiseElement,
    private readonly removeButton: () => ChainablePromiseElement,
    private readonly name: string,
  ) {}

  /** Swipes the row left and taps the Remove button it uncovers. Returns once the row is gone. */
  async remove(): Promise<void> {
    await this.row().waitForDisplayed({ timeoutMsg: `No row for "${this.name}"` });
    await driver.execute('mobile: swipeGesture', {
      elementId: await this.row().elementId,
      direction: 'left',
      percent: SWIPE_PERCENT,
    });
    // Both elements are looked up again on every check: the swipe may re-render them.
    await browser.waitUntil(
      async () => {
        const [rowAt, rowSize, buttonAt, buttonSize] = await Promise.all([
          this.row().getLocation(),
          this.row().getSize(),
          this.removeButton().getLocation(),
          this.removeButton().getSize(),
        ]);
        return rowAt.x + rowSize.width < buttonAt.x + buttonSize.width / 2;
      },
      { timeoutMsg: `Row of "${this.name}" did not slide left to uncover its Remove button` },
    );
    await this.removeButton().click();
    await this.row().waitForDisplayed({
      reverse: true,
      timeoutMsg: `Row of "${this.name}" still listed after tapping Remove`,
    });
  }
}
