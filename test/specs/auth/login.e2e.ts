import { expect } from '@wdio/globals';
import { drawer } from '../../components/Drawer';
import { header } from '../../components/Header';
import { createUser } from '../../helpers/api';
import { knownBug, step, testCase } from '../../helpers/report';
import { launchCleanApp, loginViaUi } from '../../helpers/session';
import { signInPage } from '../../pageobjects/SignInPage';

describe('Login', () => {
  beforeEach(async () => {
    await launchCleanApp();
  });

  it('should greet the user by first name in the drawer when they sign in @smoke', async () => {
    await testCase('AUTH-01');
    const user = await createUser();

    await step('Sign in through the drawer', async () => {
      await loginViaUi(user);
    });

    await step(`Drawer greets ${user.firstName}`, async () => {
      await header.openDrawer();
      await expect(drawer.welcomeMessage).toHaveText(`Hello, ${user.firstName}!`);
    });
  });

  it('should show an error and keep the user signed out when the password is wrong @regression', async () => {
    await testCase('AUTH-02');
    const user = await createUser();

    await step('Sign in with a wrong password', async () => {
      await header.openDrawer();
      await drawer.openSignIn();
      await signInPage.login(user.email, `${user.password}-wrong`);
    });

    await step('Error is shown under the form', async () => {
      await expect(signInPage.errorMessage).toBeDisplayed();
    });

    // Not "the form is still there": right after the tap it is there even when the login succeeds.
    await step('User is still a guest', async () => {
      await signInPage.goBack();
      await header.openDrawer();
      await expect(drawer.signInLink).toBeDisplayed();
      await expect(drawer.welcomeMessage).not.toBeDisplayed();
    });
  });

  // TM-001 (docs/exploratory.md §6): the app shows the raw API status "Unauthorized".
  it.skip('should explain the error in plain words when the password is wrong [TM-001] @regression', async () => {
    await testCase('AUTH-03');
    await knownBug('TM-001');
    const user = await createUser();

    await step('Sign in with a wrong password', async () => {
      await header.openDrawer();
      await drawer.openSignIn();
      await signInPage.login(user.email, `${user.password}-wrong`);
    });

    await step('Error says the email or password is invalid', async () => {
      await expect(signInPage.errorMessage).toHaveText('Invalid email or password');
    });
  });
});
