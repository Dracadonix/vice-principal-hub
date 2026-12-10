// Loaded only after the reveal. Adds the page to her navigation.
import KindWords from './KindWords.svelte';
import Featured from './Featured.svelte';

export const route = { path: 'kind-words', label: 'Kind Words', icon: 'heart', component: KindWords };
export { Featured };
