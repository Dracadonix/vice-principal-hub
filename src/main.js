import './polyfills.js';
import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';

const app = mount(App, { target: document.getElementById('app') });

// Tell the start-up safety net in index.html that the app is up.
window.__apaStarted = true;
window.__apaHideBootError?.();

// Ask the browser to keep this app's data even when storage is tight.
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

export default app;
