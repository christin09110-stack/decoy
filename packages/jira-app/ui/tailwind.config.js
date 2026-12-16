// Same console tokens as the Bitbucket app: one product, one identity.
import base from '../../bitbucket-app/ui/tailwind.config.js';
export default { ...base, content: ['./index.html', './src/**/*.{svelte,ts}'] };
