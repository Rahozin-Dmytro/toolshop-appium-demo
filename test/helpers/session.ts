import { env } from '../../config/env';

/**
 * Fresh app for every test without UI clicks. Cart, session token and settings live on the device,
 * so clearing the app data is the only reliable reset. The app has no screen deep links:
 * a logged-in state will need a UI login helper on top of an API-created user.
 */
export async function launchCleanApp(): Promise<void> {
  await driver.execute('mobile: clearApp', { appId: env.app.package });
  await driver.activateApp(env.app.package);
}
