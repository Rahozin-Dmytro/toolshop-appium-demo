import { expect } from '@wdio/globals';
import { getCatalog, getProductsInCategory, getProductsOfBrand, type Product } from '../../helpers/api';
import { step, testCase } from '../../helpers/report';
import { launchCleanApp } from '../../helpers/session';
import '../../matchers/productList';
import { productsPage } from '../../pageobjects/ProductsPage';

/**
 * Card titles UiAutomator reports at the top of the list (1080×2400 AVD): 3 whole cards and the top of the 4th. Cards are
 * 464 px high whatever the name, so the count does not change between lists. A sort is checked on them.
 */
const FIRST_SCREEN_TITLES = 4;

/** `toHaveText` with an array then compares title by title, in order, and fails on a different count of titles. */
const IN_ORDER = { featureFlags: { useToHaveTextStrictMultiElementsCompareStrategy: true } };

type Compare = (a: Product, b: Product) => number;

const byPriceAscending: Compare = (a, b) => a.price - b.price;
const byNameAscending: Compare = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });

function names(products: Product[]): string[] {
  return products.map((product) => product.name);
}

/**
 * Names of the first `count` products in sort order. Fails when two of the first `count + 1` sort equal (the app may show
 * either first) or when the API order already is this order (the case could not tell a sort from none).
 */
function sortedNames(products: Product[], compare: Compare, count = products.length): string[] {
  const sorted = [...products].sort(compare);
  for (let index = 1; index <= count && index < sorted.length; index += 1) {
    const [before, after] = [sorted[index - 1], sorted[index]];
    if (before && after && compare(before, after) === 0)
      throw new Error(
        `"${before.name}" and "${after.name}" sort equal: their order on screen is up to the app`,
      );
  }
  const expected = names(sorted.slice(0, count));
  if (expected.join('\n') === names(products.slice(0, count)).join('\n'))
    throw new Error(
      `The API order already starts ${expected.join(', ')}: the case cannot tell a sort from none`,
    );
  return expected;
}

const sortCases = [
  {
    id: 'CAT-12',
    option: 'Price (Low-High)',
    compare: byPriceAscending,
    title: 'should list the cheapest products first when the user sorts by Price (Low-High) @regression',
  },
  {
    id: 'CAT-13',
    option: 'Price (High-Low)',
    compare: ((a, b) => byPriceAscending(b, a)) satisfies Compare,
    title:
      'should list the most expensive products first when the user sorts by Price (High-Low) @regression',
  },
  {
    id: 'CAT-14',
    option: 'Name (A-Z)',
    compare: byNameAscending,
    title: 'should list products alphabetically when the user sorts by Name (A-Z) @regression',
  },
  {
    id: 'CAT-15',
    option: 'Name (Z-A)',
    compare: ((a, b) => byNameAscending(b, a)) satisfies Compare,
    title: 'should list products in reverse alphabetical order when the user sorts by Name (Z-A) @regression',
  },
];

describe('Filter and sort', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  for (const { id, option, compare, title } of sortCases) {
    it(title, async () => {
      await testCase(id);
      const expected = sortedNames(await getCatalog(), compare, FIRST_SCREEN_TITLES);

      await step(`Sort by ${option}`, async () => {
        await productsPage.filterAndSort({ sortBy: option });
      });

      await step(`First cards: ${expected.join(', ')}`, async () => {
        await expect(productsPage.productTitles).toHaveText(expected, IN_ORDER);
      });
    });
  }

  it('should list exactly the products of a category when the user filters by it @smoke', async () => {
    await testCase('CAT-17');
    const category = 'Hammer';
    const expected = names(await getProductsInCategory(category)).sort();

    await step(`Filter by category "${category}"`, async () => {
      await productsPage.filterAndSort({ category });
    });

    await step(`List shows exactly: ${expected.join(', ')}`, async () => {
      await expect(productsPage).toListProducts(expected);
    });
  });

  it('should list exactly the products of a brand when the user filters by it @regression', async () => {
    await testCase('CAT-18');
    const brand = 'Brand name 2';
    const expected = names(await getProductsOfBrand(brand)).sort();

    await step(`Filter by brand "${brand}"`, async () => {
      await productsPage.filterAndSort({ brand });
    });

    await step(`List shows exactly: ${expected.join(', ')}`, async () => {
      await expect(productsPage).toListProducts(expected);
    });
  });

  it('should list the products of a category from the cheapest when the user filters and sorts at once @regression', async () => {
    await testCase('CAT-19');
    const category = 'Hammer';
    const expected = sortedNames(await getProductsInCategory(category), byPriceAscending);

    await step(`Filter by category "${category}" and sort by Price (Low-High)`, async () => {
      await productsPage.filterAndSort({ sortBy: 'Price (Low-High)', category });
    });

    await step(`List shows, in this order: ${expected.join(', ')}`, async () => {
      await expect(productsPage).toListProducts(expected, { inOrder: true });
    });
  });
});
