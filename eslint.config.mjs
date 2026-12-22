// @ts-check
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { configs as wdioConfigs } from 'eslint-plugin-wdio';
import prettier from 'eslint-config-prettier';

// `$()`, `$$()`, `driver.$()`, `card.$()` — with a string or a template literal argument.
const selectorCall = 'CallExpression:matches([callee.name=/^\\$\\$?$/], [callee.property.name=/^\\$\\$?$/])';
const noXpath = {
  selector: `${selectorCall} > :matches(Literal[value=/^\\(?\\//], TemplateLiteral[quasis.0.value.raw=/^\\(?\\//])`,
  message: 'XPath is a last resort. Use byTestId(), byA11y() or byText() from test/helpers/selectors.ts.',
};
const noIndexSelector = {
  // Also `…instance(${i})`: a template part that ends right after `.instance(`.
  selector:
    ':matches(Literal[value=/:nth-(child|of-type)\\(|\\.(instance|index)\\(\\s*\\d/], TemplateElement[value.raw=/:nth-(child|of-type)\\(|\\.(instance|index)\\(\\s*(\\d|$)/])',
  message:
    'Index-based selectors (UiSelector .instance()/.index()) are fragile. Find the element by content or test id.',
};
const noManualAssert = {
  selector:
    "CallExpression[callee.name='expect'] > AwaitExpression > CallExpression[callee.property.name=/^(isDisplayed|isExisting|isEnabled|isClickable|getText|getValue|getAttribute)$/]",
  message:
    'Manual assertions do not wait. Use expect-webdriverio matchers: await expect(el).toBeDisplayed().',
};
// A fixed delay hidden in a promise (`new Promise((r) => setTimeout(r, 500))`) is a pause that no WDIO rule sees.
// Only the global timer: `browser.setTimeout()` sets session timeouts and stays allowed.
const noSleep = {
  selector:
    "CallExpression:matches([callee.name='setTimeout'], [callee.object.name=/^(window|globalThis|self)$/][callee.property.name='setTimeout'])",
  message:
    'Fixed delays are forbidden. Wait for a concrete condition: browser.waitUntil or an expect-webdriverio matcher.',
};

export default defineConfig([
  globalIgnores(['node_modules/', 'allure-results/', 'allure-report/', '.claude/']),

  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    // `eslint-disable` comments do nothing and are reported themselves: a rule cannot be switched off in place.
    linterOptions: { noInlineConfig: true },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-syntax': ['error', noXpath, noIndexSelector, noManualAssert],
      'no-restricted-properties': [
        'error',
        { object: 'it', property: 'only', message: 'Never commit .only.' },
        { object: 'describe', property: 'only', message: 'Never commit .only.' },
        // Mocha's aliases of `describe` and `it`.
        { object: 'context', property: 'only', message: 'Never commit .only.' },
        { object: 'specify', property: 'only', message: 'Never commit .only.' },
        { object: 'browser', property: 'pause', message: 'Wait for a condition instead of pausing.' },
        { object: 'driver', property: 'pause', message: 'Wait for a condition instead of pausing.' },
        // `browser.debug()` is caught by `wdio/no-debug`, which does not know the `driver` alias.
        { object: 'driver', property: 'debug', message: 'For local debugging only, never commit it.' },
      ],
    },
  },

  {
    files: ['test/**/*.ts'],
    extends: [wdioConfigs['flat/recommended']],
    rules: {
      // Repeats the selectors above: a rule set here replaces the global one. Sleeps are banned in test code only.
      'no-restricted-syntax': ['error', noXpath, noIndexSelector, noManualAssert, noSleep],
    },
  },

  // Page objects / components / helpers: no assertions
  {
    files: ['test/pageobjects/**/*.ts', 'test/components/**/*.ts', 'test/helpers/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@wdio/globals',
              importNames: ['expect'],
              message:
                'Page objects and helpers do not assert. Return an element/value and assert in the spec.',
            },
          ],
        },
      ],
    },
  },

  { files: ['**/*.mjs'], extends: [tseslint.configs.disableTypeChecked] },
  prettier,
]);
