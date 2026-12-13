import { randomUUID } from 'node:crypto';
import { env } from '../../config/env';

/**
 * Toolshop API v4 (the backend the APK uses). Tests read expected data from it instead of hardcoding it:
 * the public database is shared and wiped about once an hour, so ids and stock can change between runs.
 */
export interface Product {
  id: string;
  name: string;
  price: number;
}

interface ProductPage {
  data: Product[];
}

/** Account created through the API for one test. The password is generated, so it is not a secret worth hiding. */
export interface TestUser {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

interface LoginResponse {
  access_token: string;
}

async function getJson<T>(path: string): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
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
      address: '1 Test Street',
      city: 'Testville',
      state: 'Test State',
      country: 'NL',
      postcode: '1234AB',
    },
    201,
  );
  return user;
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

/** Price as the app renders it: `$14.15`. */
export function formatPrice(price: number): string {
  return `$${price.toFixed(2)}`;
}
