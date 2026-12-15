import allureReporter from '@wdio/allure-reporter';
import { env } from '../../config/env';

/** Named step in the Allure report. Keeps specs readable as scenarios. */
export async function step(name: string, body: () => Promise<void>): Promise<void> {
  await allureReporter.step(name, async () => {
    await body();
  });
}

/**
 * Links the test to its case in docs/test-cases.md: Allure lists the id under Links (type `tms`), as a link to the test
 * design on GitHub when `REPORT_DOCS_URL` is set. The link opens the file, not the row: GitHub renders markdown after
 * load, so a text fragment (`#:~:text=ACC-01`) does not scroll to it.
 */
export async function testCase(id: string): Promise<void> {
  if (env.reportDocsUrl) await allureReporter.addLink(`${env.reportDocsUrl}/test-cases.md`, id, 'tms');
  else await allureReporter.addTestId(id);
}

/**
 * Links a test of a verified app bug to the registry in docs/exploratory.md §6 (Allure link of type `issue`).
 * The test keeps the correct expectation and stays `it.skip` (Mocha's counterpart of Playwright's `test.fixme`) until
 * the fix. Mocha does not run the body of a skipped test, so while it is skipped the bug id lives in the test title.
 */
export async function knownBug(id: string): Promise<void> {
  if (env.reportDocsUrl)
    await allureReporter.addLink(`${env.reportDocsUrl}/exploratory.md#6-bug-registry`, id, 'issue');
  else await allureReporter.addIssue(id);
}
