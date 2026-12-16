// Same Atlassian-token setup as the Bitbucket app: one product, one look inside Jira and Bitbucket.
import base from '../../bitbucket-app/ui/tailwind.config.js';
export default { ...base, content: ['./index.html', './src/**/*.{svelte,ts}'] };
