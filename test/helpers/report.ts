import allureReporter from '@wdio/allure-reporter';

/** Named step in the Allure report. Keeps specs readable as scenarios. */
export async function step(name: string, body: () => Promise<void>): Promise<void> {
  await allureReporter.step(name, async () => {
    await body();
  });
}
