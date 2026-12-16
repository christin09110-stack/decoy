import '@fontsource-variable/archivo/standard.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '../../../bitbucket-app/ui/src/app.css';
import { mount } from 'svelte';
import HistoryPage from './HistoryPage.svelte';

mount(HistoryPage, { target: document.getElementById('app') as HTMLElement });
