/**
 * Single place that knows how the app exposes locators.
 * React Native testID → Android resource-id without package prefix (needs the `disableIdLocatorAutocompletion` setting in wdio.conf.ts).
 */
export function byTestId(id: string): string {
  return `id=${id}`;
}

/** Accessibility id = Android content-desc (RN `accessibilityLabel`). For elements without a testID. */
export function byA11y(label: string): string {
  return `~${label}`;
}

/**
 * Content-desc that starts with the given text. For an element whose label carries changing values after a fixed part,
 * e.g. a cart line `Combination Pliers, 2, $28.30` found by `Combination Pliers, `.
 */
export function byA11yPrefix(prefix: string): string {
  return `android=new UiSelector().descriptionStartsWith(${JSON.stringify(prefix)})`;
}

/**
 * Content-desc inside a scrollable list (by its testID), scrolled into view by UiAutomator itself (`UiScrollable`):
 * for list items below the fold, without swipes and fixed pauses in the test code.
 */
export function byA11yInList(listTestId: string, label: string): string {
  return `android=new UiScrollable(new UiSelector().resourceId(${JSON.stringify(listTestId)})).scrollIntoView(new UiSelector().description(${JSON.stringify(label)}))`;
}

/**
 * Option of a native picker dialog (Spinner) by its text. The options are `CheckedTextView`s; the Spinner shows the
 * chosen value as a plain `TextView` with the same text, which `byText()` would match too.
 */
export function byPickerOption(text: string): string {
  return `android=new UiSelector().className("android.widget.CheckedTextView").text(${JSON.stringify(text)})`;
}

/** Visible text, exact match. Last resort for native widgets without testID or label (dialogs, pickers). */
export function byText(text: string): string {
  return `android=new UiSelector().text(${JSON.stringify(text)})`;
}
