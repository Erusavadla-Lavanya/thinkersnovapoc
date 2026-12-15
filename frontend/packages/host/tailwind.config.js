const path = require('path');

module.exports = {
  presets: [require('../../tailwind.preset')],
  // The host renders the auth remote (login, register, forgot password) inside its own page,
  // so it must also generate the Tailwind classes those screens use.
  content: [
    path.join(__dirname, 'src/**/*.{ts,tsx}'),
    path.join(__dirname, '../auth/src/**/*.{ts,tsx}'),
  ],
};
