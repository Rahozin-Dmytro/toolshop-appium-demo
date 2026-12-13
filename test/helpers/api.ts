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

async function getJson<T>(path: string): Promise<T> {
  const url = new URL(path, env.apiBaseUrl);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`GET ${url.href} failed: HTTP ${response.status}`);
  return (await response.json()) as T;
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
