import { expect } from '@wdio/globals';
import { drawer } from '../../components/Drawer';
import { header } from '../../components/Header';
import { createUser } from '../../helpers/api';
import { step } from '../../helpers/report';
import { launchCleanApp, loginViaUi } from '../../helpers/session';

describe('Login', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  it('should greet the user by first name in the drawer when they sign in @smoke', async () => {
    const user = await createUser();

    await step('Sign in through the drawer', async () => {
      await loginViaUi(user);
    });

    await step(`Drawer greets ${user.firstName}`, async () => {
      await header.openDrawer();
      await expect(drawer.welcomeMessage).toHaveText(`Hello, ${user.firstName}!`);
    });
  });
});
