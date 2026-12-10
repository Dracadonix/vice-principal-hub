<script>
  // Photos of a handwritten original, if any were added.
  import { revealedPhotos } from './store.js';
  import { photoUrls } from './photos.js';

  let { messageId, preview = false } = $props();
  let urls = $state([]);
  let open = $state(null);

  $effect(() => {
    let revoke = () => {};
    let gone = false;
    revealedPhotos(messageId, { preview }).then((ps) => {
      if (gone) return;
      const r = photoUrls(ps);
      urls = r.urls; revoke = r.revoke;
    }).catch(() => {});
    return () => { gone = true; revoke(); };
  });
</script>

{#if urls.length}
  <div class="kw-photos">
    {#each urls as u (u.id)}
      <button class="kw-thumb" onclick={() => (open = u)} aria-label="See the handwritten original"><img src={u.url} alt="Handwritten original" /></button>
    {/each}
  </div>
{/if}
{#if open}
  <div class="kw-zoom" role="dialog" aria-modal="true" aria-label="Handwritten original">
    <button class="kw-zoom-bg" aria-label="Close" onclick={() => (open = null)}></button>
    <img src={open.url} alt="Handwritten original" />
    <button class="btn" onclick={() => (open = null)}>Close</button>
  </div>
{/if}

<style>
  .kw-photos { display: flex; gap: 0.5rem; flex-wrap: wrap; }
  .kw-thumb { padding: 0; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: none; cursor: zoom-in; }
  .kw-thumb img { display: block; width: 84px; height: 84px; object-fit: cover; }
  .kw-zoom { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; padding: 1rem; }
  .kw-zoom-bg { position: absolute; inset: 0; background: rgba(30, 26, 22, 0.75); border: 0; }
  .kw-zoom img { position: relative; max-width: 100%; max-height: 80vh; border-radius: 8px; background: #fff; }
  .kw-zoom .btn { position: relative; }
</style>
