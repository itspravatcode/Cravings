// Extends app.json with what depends on the environment.
// - Push notifications on Android need Firebase's google-services.json in the project root (see PUSH_SETUP.md).
//   Until it's added, builds still work; push just stays off.
// - Invite links (https://<server>/join/CODE) open the app directly when the build knows the server's https address.
//   Android also checks the server's /.well-known/assetlinks.json at install time (see the backend's DEPLOY.md, step 5).
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const hasFirebase = fs.existsSync(path.join(__dirname, 'google-services.json'));
  const host = /^https:\/\/([^/:]+)/.exec(process.env.EXPO_PUBLIC_API_URL ?? '')?.[1];
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}),
      ...(host
        ? {
            intentFilters: [
              {
                action: 'VIEW',
                autoVerify: true,
                data: [{ scheme: 'https', host, pathPrefix: '/join/' }],
                category: ['BROWSABLE', 'DEFAULT'],
              },
            ],
          }
        : {}),
    },
  };
};
