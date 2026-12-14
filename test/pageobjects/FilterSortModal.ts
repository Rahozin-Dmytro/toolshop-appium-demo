import type { ChainablePromiseElement } from 'webdriverio';
import { byA11y, byText } from '../helpers/selectors';

/** Android key code of Back. */
const KEYCODE_BACK = 4;

/** Labels of the three dropdowns before anything is chosen; a chosen category or brand turns them into `… (1 selected)`. */
const SORT_DROPDOWN = 'Select Sorting Option';
const CATEGORY_DROPDOWN = 'Select Categories';
const BRAND_DROPDOWN = 'Select Brands';

/**
 * Filter & Sort: a modal over the Products tab with three dropdowns and APPLY. Nothing has a testID: the dropdowns are
 * found by their text, options, Submit and APPLY by content-desc. Sorting takes one option and closes; categories and
 * brands are multi-select lists that close with Submit. Nothing changes the product list until APPLY.
 */
class FilterSortModal {
  get applyButton(): ChainablePromiseElement {
    return $(byA11y('APPLY'));
  }

  get submitButton(): ChainablePromiseElement {
    return $(byA11y('Submit'));
  }

  /** Content-desc of an option equals its label until it is chosen (then the label gets a check mark glyph). */
  option(label: string): ChainablePromiseElement {
    return $(byA11y(label));
  }

  /** Sorting options: `Name (A-Z)`, `Name (Z-A)`, `Price (Low-High)`, `Price (High-Low)`. */
  async sortBy(optionLabel: string): Promise<void> {
    await this.openDropdown(SORT_DROPDOWN);
    await this.option(optionLabel).click();
    await this.option(optionLabel).waitForDisplayed({
      reverse: true,
      timeoutMsg: `Sorting list still open after choosing "${optionLabel}"`,
    });
  }

  /** Category names as the API has them (`GET /categories/tree` sub-categories): `Hammer`, `Pliers`, … */
  async selectCategory(name: string): Promise<void> {
    await this.chooseInMultiSelect(CATEGORY_DROPDOWN, name);
  }

  /** Brand names as the API has them: `Brand name 1`, `Brand name 2`. */
  async selectBrand(name: string): Promise<void> {
    await this.chooseInMultiSelect(BRAND_DROPDOWN, name);
  }

  /** Closes the modal; the Products tab then reloads its list with the chosen sort and filters. */
  async apply(): Promise<void> {
    await this.applyButton.click();
    await this.applyButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: 'Filter & Sort still open after APPLY',
    });
  }

  private async chooseInMultiSelect(dropdownLabel: string, optionLabel: string): Promise<void> {
    await this.openDropdown(dropdownLabel);
    await this.option(optionLabel).click();
    await this.submitButton.click();
    await this.submitButton.waitForDisplayed({
      reverse: true,
      timeoutMsg: `"${dropdownLabel}" list still open after Submit`,
    });
  }

  /**
   * A dropdown opens with its own search box focused, so the keyboard comes up and the modal moves. A tap on an option
   * while the keyboard is up only closes the keyboard (React Native `keyboardShouldPersistTaps`), so it is closed first
   * with one Back, which the shown keyboard takes for itself; the option is looked up again at tap time (getter), after
   * the modal has moved back. Not `driver.hideKeyboard()`: it presses Esc first, and the whole modal closed with it.
   * Not the editor action Done: it sometimes lands in the search box as the text `/done` and empties the list.
   */
  private async openDropdown(label: string): Promise<void> {
    await $(byText(label)).click();
    await browser.waitUntil(() => driver.isKeyboardShown(), {
      timeoutMsg: `Keyboard did not come up for the search box of "${label}"`,
    });
    await driver.execute('mobile: pressKey', { keycode: KEYCODE_BACK });
    await browser.waitUntil(async () => !(await driver.isKeyboardShown()), {
      timeoutMsg: `Keyboard still shown over the "${label}" list`,
    });
  }
}

export const filterSortModal = new FilterSortModal();
