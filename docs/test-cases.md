# Test cases

Lightweight test management: every automated test carries its case id (`testCase('AUTH-01')`, a `tms` link in
Allure), and every test of a known app bug carries its bug id from the registry in
[exploratory.md §6](exploratory.md#6-bug-registry) in its title (`[TM-001]`).

Toolshop mobile has no written requirements. The **requirement** column names the source each expected result comes
from: the app's own texts, the API v4 rules, or the
[web suite](https://github.com/Rahozin-Dmytro/toolshop-playwright-demo/blob/main/docs/test-cases.md) of the same
product. Anything else is marked as an assumption.

Status: **auto** — automated; **skip** — automated, kept in `it.skip` until the bug is fixed (Mocha's counterpart of
Playwright's `test.fixme`); **later** — designed, not automated yet.

## Sign-in and sign-out (drawer → Sign In)

Goal: valid credentials sign the user in and the drawer greets them; a wrong password is refused with a readable message
and the form stays open; logout returns the drawer to the guest state. Parts: React Native form, `POST /users/login`,
the token kept on the device. Specs: `test/specs/auth/login.e2e.ts`, `test/specs/auth/logout.e2e.ts`.

**Risks:** the shared database is wiped about once an hour, so every case registers its own user through the API right
before it signs in; a session kept on the device leaks into the next test unless the app data is cleared.

| ID      | Pri | Preconditions                    | Steps / input                                   | Expected result                                                                           | Requirement                                                             | Status | Test title                                                                   | Tag           |
| ------- | --- | -------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------- | ------------- |
| AUTH-01 | P1  | Guest; new user via API          | Sign in with valid credentials, open the drawer | The drawer shows `Hello, <first name>!`                                                   | App text for a signed-in user                                           | auto   | should greet the user by first name in the drawer when they sign in          | `@smoke`      |
| AUTH-02 | P1  | Guest; new user via API          | Correct email, wrong password                   | An error under the form; after going back the drawer still offers Sign In and no greeting | Login is refused (API 401): no session is created                       | auto   | should show an error and keep the user signed out when the password is wrong | `@regression` |
| AUTH-03 | P2  | Guest; new user via API          | Correct email, wrong password                   | The error reads `Invalid email or password`                                               | Same message as the web app (web AUTH-06); TM-001: today `Unauthorized` | skip   | should explain the error in plain words when the password is wrong [TM-001]  | `@regression` |
| AUTH-04 | P1  | Signed in (new user via API, UI) | Open the drawer, tap Logout, open the drawer    | Guest items (Sign In) are shown, the greeting is gone                                     | Logout ends the session on the device                                   | auto   | should show the guest drawer when a signed-in user logs out                  | `@regression` |
| AUTH-05 | P2  | Guest                            | Submit the empty form                           | `This field is required` under each empty field                                           | App text (seen under the empty password field)                          | later  |                                                                              |               |
| AUTH-06 | P2  | Guest                            | Unregistered email, any password                | The same message as for a wrong password                                                  | No hint which part was wrong (web AUTH-05)                              | later  |                                                                              |               |

## Catalog (Products tab)

Goal: the catalog shows products with the names and prices the API returns. Spec: `test/specs/catalog/catalog.e2e.ts`.

| ID     | Pri | Preconditions    | Steps / input | Expected result                                                | Requirement                                       | Status | Test title                                                                             | Tag      |
| ------ | --- | ---------------- | ------------- | -------------------------------------------------------------- | ------------------------------------------------- | ------ | -------------------------------------------------------------------------------------- | -------- |
| CAT-01 | P1  | Clean app, guest | Start the app | The card of the first API product shows its name and `$` price | `GET /products?page=1`, the request the app sends | auto   | should show a catalog product from the API with its name and price when the app starts | `@smoke` |

## Not covered yet

- Registration through the UI: the first walkthrough saw a success message while the user was not created in API v4;
  to be re-checked and registered as a bug before it is automated.
- Cart, checkout, favorites, invoices, Rentals: planned for the next branches.
