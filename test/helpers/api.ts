import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';

/**
 * Toolshop API v4 (the backend the APK uses). Tests read expected data from it instead of hardcoding it:
 * the public database is shared and wiped about once an hour, so ids and stock can change between runs.
 */
export interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
  stock: number;
  is_rental: boolean;
  category: { id: number; name: string };
  brand: { id: number; name: string };
}

interface ProductPage {
  data: Product[];
  last_page: number;
}

/** Account created through the API for one test. The password is generated, so it is not a secret worth hiding. */
export interface TestUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  /** The profile address; checkout fills its address step from it. */
  address: Address;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postcode: string;
}

/** An order as `GET /invoices` returns it (v4 field names). */
export interface Invoice {
  invoice_number: string;
  total: number;
  payment_method: string;
  payment_account_name: string | null;
  payment_account_number: string | null;
  billing_address: string;
  billing_city: string;
  billing_state: string;
  billing_country: string;
  billing_postcode: string;
  invoicelines: { product_id: number; unit_price: number; quantity: number }[];
}

interface LoginResponse {
  access_token: string;
}

async function getJson<T>(path: string, token?: string): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GET ${url.href} failed: HTTP ${response.status}`);
  return (await response.json()) as T;
}

/** The response body is kept in the error: v4 explains a 422 field by field. */
async function postJson<T>(path: string, body: unknown, expectedStatus: number): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const response = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status !== expectedStatus) {
    throw new Error(`POST ${url.href} failed: HTTP ${response.status} ${await response.text()}`);
  }
  return (await response.json()) as T;
}

/**
 * Registers a fresh user. v4 answers 422 unless the profile is complete (dob, address, city, state, country, postcode).
 * The first name is unique per run, so a greeting with it proves the app shows this user's data.
 */
export async function createUser(): Promise<TestUser> {
  const id = randomUUID();
  const user: TestUser = {
    firstName: `Qa${id.slice(0, 8)}`,
    lastName: 'Tester',
    email: `qa-${id}@example.com`,
    password: `Qa1!${id.slice(0, 12)}`,
    address: {
      street: '1 Test Street',
      city: 'Testville',
      state: 'Test State',
      country: 'NL',
      postcode: '1234AB',
    },
  };
  await postJson(
    'users/register',
    {
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      password: user.password,
      dob: '1990-01-15',
      phone: '0612345678',
      address: user.address.street,
      city: user.address.city,
      state: user.address.state,
      country: user.address.country,
      postcode: user.address.postcode,
    },
    201,
  );
  return user;
}

/** The user's orders, newest first as the API returns them (first page: a test user has only its own few). */
export async function getInvoices(user: TestUser): Promise<Invoice[]> {
  const { data } = await getJson<{ data: Invoice[] }>('invoices', await getAuthToken(user));
  return data;
}

/**
 * Bearer token for API setup on behalf of the user (cart, favorites, orders). It lives 5 minutes.
 * A 401 for a user created minutes ago means the shared database was reset: report it, do not retry.
 */
export async function getAuthToken(user: TestUser): Promise<string> {
  const { access_token } = await postJson<LoginResponse>(
    'users/login',
    { email: user.email, password: user.password },
    200,
  );
  return access_token;
}

/** First product of the default catalog page, the same request the app sends on start. */
export async function getFirstCatalogProduct(): Promise<Product> {
  const { data } = await getJson<ProductPage>('products?page=1');
  const [first] = data;
  if (!first) throw new Error('API returned an empty catalog: the shared database may be resetting');
  return first;
}

/** The first two products of the default catalog page: different products for a cart of two lines. */
export async function getFirstTwoCatalogProducts(): Promise<[Product, Product]> {
  const { data } = await getJson<ProductPage>('products?page=1');
  const [first, second] = data;
  if (!first || !second)
    throw new Error('API returned fewer than 2 products: the shared database may be resetting');
  return [first, second];
}

/**
 * Every product of the Products tab: all pages of `GET /products`, the list the app pages through (rentals are not in
 * it). Tests derive expected search, filter and sort results from it locally, so they do not trust the endpoint the
 * app itself calls (`/products/search` ignores filters and sort, TM-003).
 */
export async function getCatalog(): Promise<Product[]> {
  const first = await getJson<ProductPage>('products?page=1');
  const pageNumbers = Array.from({ length: first.last_page - 1 }, (_, index) => index + 2);
  const rest = await Promise.all(pageNumbers.map((page) => getJson<ProductPage>(`products?page=${page}`)));
  const products = [first, ...rest].flatMap((page) => page.data);
  if (products.length === 0)
    throw new Error('API returned an empty catalog: the shared database may be resetting');
  return products;
}

/** Catalog products of one category, e.g. `Hammer`. Fails when there are none: the test would prove nothing. */
export async function getProductsInCategory(categoryName: string): Promise<Product[]> {
  const products = (await getCatalog()).filter((product) => product.category.name === categoryName);
  if (products.length === 0) throw new Error(`API has no products in category "${categoryName}"`);
  return products;
}

/** Catalog products of one brand, e.g. `Brand name 2`. Fails when there are none. */
export async function getProductsOfBrand(brandName: string): Promise<Product[]> {
  const products = (await getCatalog()).filter((product) => product.brand.name === brandName);
  if (products.length === 0) throw new Error(`API has no products of brand "${brandName}"`);
  return products;
}

/** A catalog product with `stock: 0` (in the seed: Long Nose Pliers). Fails when every product is in stock. */
export async function getOutOfStockProduct(): Promise<Product> {
  const product = (await getCatalog()).find((item) => item.stock === 0);
  if (!product) throw new Error('API has no out-of-stock product: the case needs one');
  return product;
}

/** Price as the app renders it: `$14.15`. */
export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}

/** A product and how many of it are in the cart. */
export interface CartLine {
  product: Product;
  quantity: number;
}

/**
 * What the lines cost together, as the app renders it: unit price × quantity, summed in whole cents so that float
 * arithmetic cannot shift a cent. One line gives the line price (`$28.30` for 2 × $14.15), all lines the cart total.
 */
export function formatTotal(...lines: CartLine[]): string {
  const cents = lines.reduce(
    (sum, { product, quantity }) => sum + Math.round(product.price * 100) * quantity,
    0,
  );
  return formatPrice(cents / 100);
}
