// Extends app.json. Push notifications on Android need Firebase's google-services.json in the project root
// (see PUSH_SETUP.md). Until it's added, builds still work; push just stays off.
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const hasFirebase = fs.existsSync(path.join(__dirname, 'google-services.json'));
  return {
    ...config,
    android: {
      ...config.android,
      ...(hasFirebase ? { googleServicesFile: './google-services.json' } : {}),
    },
  };
};
