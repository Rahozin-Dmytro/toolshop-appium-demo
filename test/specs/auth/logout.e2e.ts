import { expect } from '@wdio/globals';
import { drawer } from '../../components/Drawer';
import { header } from '../../components/Header';
import { createUser } from '../../helpers/api';
import { step, testCase } from '../../helpers/report';
import { launchCleanApp, loginViaUi } from '../../helpers/session';

describe('Logout', () => {
  beforeEach(async () => {
    await launchCleanApp();
    await loginViaUi(await createUser());
  });

  it('should show the guest drawer when a signed-in user logs out @regression', async () => {
    await testCase('AUTH-04');

    await step('Log out from the drawer', async () => {
      await header.openDrawer();
      await drawer.logout();
    });

    await step('Drawer offers Sign In and no longer greets the user', async () => {
      await header.openDrawer();
      await expect(drawer.signInLink).toBeDisplayed();
      await expect(drawer.welcomeMessage).not.toBeDisplayed();
    });
  });
});
