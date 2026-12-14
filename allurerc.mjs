import { defineConfig } from 'allure';

// One self-contained index.html: it opens from disk (a downloaded CI artifact) and from GitHub Pages alike. A report of
// many files loads its data with fetch(), which browsers block for file:// pages, so it would never finish loading.
export default defineConfig({
  name: 'Toolshop mobile (Appium + WebdriverIO)',
  output: './allure-report',
  plugins: {
    awesome: {
      options: { singleFile: true, reportLanguage: 'en' },
    },
  },
});
