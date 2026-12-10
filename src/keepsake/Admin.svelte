<script>
  // Owner-only entry: create or enter the PIN. Not linked from her navigation.
  import { onMount, onDestroy } from 'svelte';
  import { hasPin, createPin, unlock, lock, isUnlocked, eraseAndReset } from './owner.js';
  import AdminPanel from './AdminPanel.svelte';

  let pinSet = $state(null);
  let unlocked = $state(isUnlocked());
  let pin = $state('');
  let pin2 = $state('');
  let error = $state('');
  let busy = $state(false);
  let forgot = $state(false);
  let eraseWord = $state('');

  onMount(async () => { pinSet = await hasPin(); });
  onDestroy(lock); // leaving this page locks it again

  async function submit(e) {
    e.preventDefault();
    error = ''; busy = true;
    try {
      if (pinSet) await unlock(pin);
      else {
        if (pin !== pin2) throw new Error('The two PINs do not match.');
        await createPin(pin);
      }
      unlocked = true; pin = ''; pin2 = '';
    } catch (err) { error = err.message; }
    busy = false;
  }
  async function erase() {
    error = '';
    try { await eraseAndReset(eraseWord); forgot = false; eraseWord = ''; pinSet = false; }
    catch (err) { error = err.message; }
  }
  function doLock() { lock(); unlocked = false; }
</script>

{#if unlocked}
  <AdminPanel onlock={doLock} />
{:else if pinSet !== null}
  <div class="card ks-lock">
    <h1>Private</h1>
    {#if !forgot}
      <form class="form" onsubmit={submit}>
        <p class="muted">{pinSet ? 'Enter the owner PIN.' : 'Choose an owner PIN for this device (at least 6 characters).'}</p>
        <label>PIN<input type="password" autocomplete="off" bind:value={pin} /></label>
        {#if !pinSet}
          <label>Type it again<input type="password" autocomplete="off" bind:value={pin2} /></label>
          <p class="small muted">This PIN keeps the page out of casual sight on a shared device. It is not strong security: it lives only in this browser, and someone with the device and technical know-how could get around it.</p>
        {/if}
        {#if error}<p class="form-error" role="alert">{error}</p>{/if}
        <div class="row"><button class="btn primary" disabled={busy}>{pinSet ? 'Unlock' : 'Set PIN'}</button>
        {#if pinSet}<button type="button" class="link small" onclick={() => { forgot = true; error = ''; }}>Forgot the PIN?</button>{/if}</div>
      </form>
    {:else}
      <div class="form">
        <p>The PIN can't be recovered. The only way back in is to <strong>erase everything here on this device</strong> (messages, photos and the PIN) and start over. If you saved a private file, you can import it again afterwards.</p>
        <label>Type ERASE to confirm<input bind:value={eraseWord} autocomplete="off" /></label>
        {#if error}<p class="form-error" role="alert">{error}</p>{/if}
        <div class="row"><button class="btn danger" onclick={erase}>Erase and start over</button><button class="link" onclick={() => (forgot = false)}>Cancel</button></div>
      </div>
    {/if}
  </div>
{/if}

<style>
  .ks-lock { max-width: 460px; margin: 2rem auto; }
</style>
