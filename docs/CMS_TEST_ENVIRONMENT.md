# Isolated CMS test environment

## Safety model

- The production CMS remains on `main`.
- The isolated CMS is enabled only when Vercel reports `VERCEL_ENV=preview` and `VERCEL_GIT_COMMIT_REF=cms-test`.
- CMS writes from the test deployment are directed to the `cms-test` Git branch by the runtime CMS config.
- The content API and product detail API read `cms-test` only on that exact preview branch. Production and every other deployment continue to read `main`.
- Vercel Preview Deployment Protection should remain enabled. Do not add a production domain or production alias to this test deployment.
- Never merge test product records or uploaded test media into `main`.

## Required one-time Vercel and GitHub setup

The existing production GitHub OAuth App has a callback URL for `https://aizgz.com/api/callback`. Do not reuse it for the preview CMS: GitHub OAuth Apps support one callback URL, and the test CMS must complete OAuth on its own origin.

1. Create a separate GitHub OAuth App named `AIZGZ CMS Test`.
2. Set its Authorization callback URL to:
   `https://aizgz-mixer-git-cms-test-aimr2.vercel.app/api/callback`
3. Add the new app's Client ID and Client Secret to the Vercel `aizgz-mixer` project as Preview environment variables scoped only to Git branch `cms-test`, using the existing keys `OAUTH_CLIENT_ID` and `OAUTH_CLIENT_SECRET`. Do not overwrite the Production values.
4. Keep SSO protection enabled for Preview deployments.

The branch URL above follows the existing Vercel project branch-alias convention. Verify the actual `cms-test` branch URL in Vercel before registering the OAuth callback or sharing the preview URL.

## Test procedure

1. Open the protected `cms-test` preview deployment and sign in using the separate test OAuth App.
2. Confirm the CMS shows an explicit isolated-test notice.
3. Create one clearly named test-only product with a unique slug, complete all required language fields, and use no production product name or image.
4. Save it and confirm the commit appears on `cms-test`, not `main`.
5. Confirm the test preview homepage API lists the test record and its four language detail routes load.
6. Confirm the production homepage/API still lists only production products and that `main` has not changed.
7. Delete the test record from `cms-test` after the test. Do not merge this branch or its test data.

## Deployment and merge boundary

This branch is intended for a Vercel Preview deployment only. It does not authorize merging, changing Production environment variables, changing production domains, or deploying to Production. Those actions require separate approval.
