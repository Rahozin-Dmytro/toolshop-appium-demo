import allureReporter from '@wdio/allure-reporter';

/** Named step in the Allure report. Keeps specs readable as scenarios. */
export async function step(name: string, body: () => Promise<void>): Promise<void> {
  await allureReporter.step(name, async () => {
    await body();
  });
}

/** Links the test to its case in docs/test-cases.md: Allure lists the id under Links (type `tms`). */
export async function testCase(id: string): Promise<void> {
  await allureReporter.addTestId(id);
}

/**
 * Links a test of a verified app bug to the registry in docs/exploratory.md §6 (Allure link of type `issue`).
 * The test keeps the correct expectation and stays `it.skip` (Mocha's counterpart of Playwright's `test.fixme`) until
 * the fix. Mocha does not run the body of a skipped test, so while it is skipped the bug id lives in the test title.
 */
export async function knownBug(id: string): Promise<void> {
  await allureReporter.addIssue(id);
}
