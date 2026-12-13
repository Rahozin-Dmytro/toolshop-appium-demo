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

/** Visible text, exact match. Last resort for native widgets without testID or label (dialogs, pickers). */
export function byText(text: string): string {
  return `android=new UiSelector().text(${JSON.stringify(text)})`;
}
