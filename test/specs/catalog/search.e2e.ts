import { expect } from '@wdio/globals';
import { getCatalog, type Product } from '../../helpers/api';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp } from '../../helpers/session';
import '../../matchers/productList';
import { productsPage } from '../../pageobjects/ProductsPage';

/** Cards that fit on the first screen of the default list (1080×2400 AVD). */
const FIRST_SCREEN_CARDS = 3;

/** A search by name as the app's API does it: a word of the name starts with the term, case ignored (web CAT-01, -03). */
function nameMatches(product: Product, term: string): boolean {
  const prefix = term.toLowerCase();
  return product.name
    .toLowerCase()
    .split(/\s+/)
    .some((word) => word.startsWith(prefix));
}

/** What a search should list, in name order. */
function namesMatching(products: Product[], term: string): string[] {
  return products
    .filter((product) => nameMatches(product, term))
    .map((product) => product.name)
    .sort();
}

/** One product the search finds; fails when there is none. */
function firstMatching(products: Product[], term: string): string {
  const [name] = namesMatching(products, term);
  if (!name) throw new Error(`No catalog product matches "${term}": the case needs one`);
  return name;
}

/** A product on the first screen of the default list that the search hides: it must come back after clearing. */
function firstScreenProductWithout(products: Product[], term: string): Product {
  const product = products.slice(0, FIRST_SCREEN_CARDS).find((item) => !nameMatches(item, term));
  if (!product)
    throw new Error(`Every product on the first screen matches "${term}": the case needs one that does not`);
  return product;
}

const searchCases = [
  {
    id: 'CAT-02',
    term: 'pliers',
    title:
      'should list exactly the products with a name word starting with the term when the user searches @smoke',
  },
  {
    id: 'CAT-03',
    term: 'PLIERS',
    title: 'should find the same products when the search term is typed in capitals @regression',
  },
  {
    id: 'CAT-04',
    term: 'plier',
    title: 'should find products by the beginning of a word when the user types only part of it @regression',
  },
];

describe('Search', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  for (const { id, term, title } of searchCases) {
    it(title, async () => {
      await testCase(id);
      const expected = namesMatching(await getCatalog(), term);

      await step(`Search "${term}"`, async () => {
        await productsPage.search(term);
      });

      // The list spans more than a screen and comes in relevance order: the names are compared as a set.
      await step(`List shows exactly: ${expected.join(', ')}`, async () => {
        await expect(productsPage).toListProducts(expected);
      });
    });
  }

  it('should say that nothing was found when no product name matches the term @regression', async () => {
    await testCase('CAT-05');

    await step('Search "xyz123"', async () => {
      await productsPage.search('xyz123');
    });

    await step('Empty-list message instead of cards', async () => {
      await expect(productsPage.emptyListMessage).toBeDisplayed();
      await expect(productsPage.emptyListMessage).toHaveText('No products found :(');
      await expect(productsPage.productTitles).toBeElementsArrayOfSize(0);
    });
  });

  it('should show the whole catalog again when the user clears the search @regression', async () => {
    await testCase('CAT-06');
    const catalog = await getCatalog();
    const hiddenBySearch = firstScreenProductWithout(catalog, 'pliers');
    const found = firstMatching(catalog, 'pliers');

    await step(`Search "pliers": "${hiddenBySearch.name}" disappears`, async () => {
      await productsPage.search('pliers');
      await expect(productsPage.productDetails(found)).toBeDisplayed();
      await expect(productsPage.productDetails(hiddenBySearch.name)).not.toBeDisplayed();
    });

    await step('Clear the search box', async () => {
      await productsPage.clearSearch();
    });

    await step(`"${hiddenBySearch.name}" is listed again`, async () => {
      await expect(productsPage.productDetails(hiddenBySearch.name)).toBeDisplayed();
    });
  });

  // TM-002 (docs/exploratory.md §6): the search lists rentals, which live in the Rentals tab (web TS-066).
  it.skip('should not list rentals when the user searches the Products tab for a rental name [TM-002] @regression', async () => {
    await testCase('CAT-07');
    await knownBug('TM-002');

    await step('Search "crane" (a rental)', async () => {
      await productsPage.search('crane');
    });

    await step('Empty-list message instead of the rental', async () => {
      await expect(productsPage.emptyListMessage).toBeDisplayed();
      await expect(productsPage.emptyListMessage).toHaveText('No products found :(');
    });
  });

  // TM-003 (docs/exploratory.md §6): the app sends the brand along with the search term, `/products/search` ignores it.
  // `Brand name 1` keeps the list longer than a screen: on a shorter one the keyboard closes at once (TM-008).
  it.skip('should keep the chosen brand when the user searches [TM-003] @regression', async () => {
    await testCase('CAT-08');
    await knownBug('TM-003');
    const brand = 'Brand name 1';
    const brandProducts = (await getCatalog()).filter((product) => product.brand.name === brand);
    const expected = namesMatching(brandProducts, 'pliers');

    await step(`Filter by "${brand}"`, async () => {
      await productsPage.filterAndSort({ brand });
    });

    await step('Search "pliers"', async () => {
      await productsPage.search('pliers');
    });

    await step(`List shows only the ${brand} pliers: ${expected.join(', ')}`, async () => {
      await expect(productsPage).toListProducts(expected);
    });
  });
});
