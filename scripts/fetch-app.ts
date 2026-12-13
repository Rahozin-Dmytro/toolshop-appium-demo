// Downloads the app under test to APP_PATH and refuses any file whose SHA-256 differs from APP_SHA256.
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { env } from '../config/env';

async function sha256Of(path: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer);
  return hash.digest('hex');
}

const { url, sha256, path } = env.app;

if (existsSync(path) && (await sha256Of(path)) === sha256) {
  process.stdout.write(`App is up to date: ${path}\n`);
} else {
  process.stdout.write(`Downloading ${url}\n`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Download failed: HTTP ${response.status} for ${url}`);

  const partial = `${path}.download`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(partial, Buffer.from(await response.arrayBuffer()));

  const actual = await sha256Of(partial);
  if (actual !== sha256) {
    await rm(partial);
    throw new Error(`Checksum mismatch for ${url}: expected ${sha256}, got ${actual}. File discarded.`);
  }
  await rename(partial, path);
  process.stdout.write(`App saved and verified: ${path}\n`);
}
