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
  /** The API user id; v4 orders take it from the request body (`user_id`). */
  id: number;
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
  /** Server time in UTC without a zone: `2026-12-14 17:07:55`. */
  invoice_date: string;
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

/** A favorite as v4 stores it: its own id (the Favorites screen puts it into the Remove button's test id). */
export interface Favorite {
  id: number;
  product_id: number;
}

interface LoginResponse {
  access_token: string;
}

/**
 * `fetch` that names the request when no answer came at all (connection refused or reset, DNS): its own error is only
 * `fetch failed`. The Allure category `Shared API down or reset` (allurerc.mjs) matches this message.
 */
async function send(url: URL, init: RequestInit & { method: 'GET' | 'POST' }): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    throw new Error(`${init.method} ${url.href} failed: no response (${String(error)})`, { cause: error });
  }
}

async function getJson<T>(path: string, token?: string): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await send(url, { method: 'GET', headers });
  if (!response.ok) throw new Error(`GET ${url.href} failed: HTTP ${response.status}`);
  return (await response.json()) as T;
}

/** The response body is kept in the error: v4 explains a 422 field by field. */
async function postJson<T>(path: string, body: unknown, expectedStatus: number, token?: string): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await send(url, { method: 'POST', headers, body: JSON.stringify(body) });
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
  const uuid = randomUUID();
  const profile: Omit<TestUser, 'id'> = {
    firstName: `Qa${uuid.slice(0, 8)}`,
    lastName: 'Tester',
    email: `qa-${uuid}@example.com`,
    password: `Qa1!${uuid.slice(0, 12)}`,
    address: {
      street: '1 Test Street',
      city: 'Testville',
      state: 'Test State',
      country: 'NL',
      postcode: '1234AB',
    },
  };
  const { id } = await postJson<{ id: number }>(
    'users/register',
    {
      first_name: profile.firstName,
      last_name: profile.lastName,
      email: profile.email,
      password: profile.password,
      dob: '1990-01-15',
      phone: '0612345678',
      address: profile.address.street,
      city: profile.address.city,
      state: profile.address.state,
      country: profile.address.country,
      postcode: profile.address.postcode,
    },
    201,
  );
  return { id, ...profile };
}

/** The user's orders, newest first as the API returns them (first page: a test user has only its own few). */
export async function getInvoices(user: TestUser): Promise<Invoice[]> {
  const { data } = await getJson<{ data: Invoice[] }>('invoices', await getAuthToken(user));
  return data;
}

/** The payment the tests enter or send: a bank transfer with synthetic account details. */
export const bankTransfer = {
  method: 'Bank Transfer',
  accountName: 'Auto Tester',
  accountNumber: '123456789',
} as const;

/** One of the user's orders, by its number. Fails when the user has no such order. */
export async function getInvoice(user: TestUser, invoiceNumber: string): Promise<Invoice> {
  const invoice = (await getInvoices(user)).find((item) => item.invoice_number === invoiceNumber);
  if (!invoice) throw new Error(`GET /invoices has no order ${invoiceNumber} for ${user.email}`);
  return invoice;
}

/**
 * Places an order for the user with the request the app's Confirm Checkout sends, `POST /invoices` (CHK-01 places one
 * through the UI): the lines with their catalog prices, their total, the profile address and a bank transfer. v4 takes
 * `user_id` and the total from the body (TM-014, TM-015), so they are sent as the app sends them. Returns the number
 * and total the API stored.
 */
export async function placeOrder(
  user: TestUser,
  lines: CartLine[],
): Promise<Pick<Invoice, 'invoice_number' | 'total'>> {
  return postJson<Pick<Invoice, 'invoice_number' | 'total'>>(
    'invoices',
    {
      user_id: user.id,
      billing_address: user.address.street,
      billing_city: user.address.city,
      billing_state: user.address.state,
      billing_country: user.address.country,
      billing_postcode: user.address.postcode,
      payment_method: bankTransfer.method,
      payment_account_name: bankTransfer.accountName,
      payment_account_number: bankTransfer.accountNumber,
      total: totalCents(lines) / 100,
      invoicelines: lines.map(({ product, quantity }) => ({
        product_id: product.id,
        unit_price: product.price,
        quantity,
      })),
    },
    201,
    await getAuthToken(user),
  );
}

/** Marks the product as the user's favorite, as the heart of the product details does (`POST /favorites`). */
export async function addFavorite(user: TestUser, product: Product): Promise<Favorite> {
  return postJson<Favorite>('favorites', { product_id: product.id }, 201, await getAuthToken(user));
}

/** The user's favorites, the list the Favorites screen loads when it opens. */
export async function getFavorites(user: TestUser): Promise<Favorite[]> {
  return getJson<Favorite[]>('favorites', await getAuthToken(user));
}

/** A token lives 300 s; one older than this is not reused, so a request never goes out with an expiring token. */
const TOKEN_REUSE_MS = 240_000;
const tokens = new WeakMap<TestUser, { token: string; issuedAt: number }>();

/**
 * Bearer token for requests on behalf of the user (orders, favorites): one sign-in per user, reused for 4 minutes.
 * A 401 for a user created minutes ago means the shared database was reset: report it, do not retry.
 */
async function getAuthToken(user: TestUser): Promise<string> {
  const cached = tokens.get(user);
  if (cached && Date.now() - cached.issuedAt < TOKEN_REUSE_MS) return cached.token;
  const { access_token } = await postJson<LoginResponse>(
    'users/login',
    { email: user.email, password: user.password },
    200,
  );
  tokens.set(user, { token: access_token, issuedAt: Date.now() });
  return access_token;
}

/** The first two products of the default catalog page (the request the app sends on start): two different products. */
export async function getFirstTwoCatalogProducts(): Promise<[Product, Product]> {
  const { data } = await getJson<ProductPage>('products?page=1');
  const [first, second] = data;
  if (!first || !second)
    throw new Error('API returned fewer than 2 products: the shared database may be resetting');
  return [first, second];
}

/** First product of the default catalog page. */
export async function getFirstCatalogProduct(): Promise<Product> {
  const [first] = await getFirstTwoCatalogProducts();
  return first;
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
  return formatPrice(totalCents(lines) / 100);
}

function totalCents(lines: CartLine[]): number {
  return lines.reduce((sum, { product, quantity }) => sum + Math.round(product.price * 100) * quantity, 0);
}
