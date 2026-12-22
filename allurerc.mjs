import { defineConfig } from 'allure';

// One self-contained index.html: it opens from disk (a downloaded CI artifact) and from GitHub Pages alike. A report of
// many files loads its data with fetch(), which browsers block for file:// pages, so it would never finish loading.
export default defineConfig({
  name: 'Toolshop mobile (Appium + WebdriverIO)',
  output: './allure-report',
  // Every generated report appends its run here; the report shows the trend and each test's past results from it.
  // CI takes the file from the report published on GitHub Pages and publishes it again with the new run.
  historyPath: './allure-history/history.jsonl',
  historyLimit: 30,
  categories: [
    {
      // The tests run against the shared public API v4: its users are wiped at about :02 every hour, and it has short
      // outages (HTTP 500, an empty catalog) at other times too (docs/exploratory.md §3). Such a failure is the
      // environment's, not the app's: the report groups it here, and the run still fails.
      name: 'Shared API down or reset',
      matchers: {
        statuses: ['failed', 'broken'],
        // The API helpers' own errors only: a sign-in that fails in the app stays a test or product failure.
        message: /shared database may be resetting|failed: (?:no response|HTTP (?:5\d\d|401))/,
      },
    },
  ],
  plugins: {
    awesome: {
      options: { singleFile: true, reportLanguage: 'en' },
    },
  },
});
