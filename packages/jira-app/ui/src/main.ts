import '../../../bitbucket-app/ui/src/app.css';
import { mount } from 'svelte';
import HistoryPage from './HistoryPage.svelte';

mount(HistoryPage, { target: document.getElementById('app') as HTMLElement });
