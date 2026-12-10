<script>
  // Three short steps after first setup. Skip, Back and Next. Replay from Settings.
  import { live } from '../../app/live.svelte.js';
  import { setMeta } from '../../data/repo.js';
  import { dayTimes, halfHours } from './daytimes.js';
  let { onclose } = $props();
  let step = $state(0);
  let heading = $state();
  const times = $derived(dayTimes(live.meta));
  $effect(() => { step; heading?.focus(); });
  function finish() { try { localStorage.setItem('apa.tour', 'done'); } catch {} onclose(); }
  const setTimes = (patch) => setMeta('dayTimes', { ...times, ...patch });
</script>

<div class="disclaimer-backdrop">
  <div class="disclaimer tour" role="dialog" aria-modal="true" aria-labelledby="tour-h">
    <p class="small muted">Step {step + 1} of 3</p>
    {#if step === 0}
      <h2 id="tour-h" tabindex="-1" bind:this={heading}>Welcome! Two quick questions</h2>
      <p>The greeting and evening mode follow your day. You can change these later in Settings.</p>
      <div class="form-row">
        <label>When does your morning start?
          <select value={times.morning} onchange={(e) => setTimes({ morning: e.target.value })}>{#each halfHours(240, 660) as [v, l]}<option value={v}>{l}</option>{/each}</select>
        </label>
        <label>When does your evening start?
          <select value={times.evening} onchange={(e) => setTimes({ evening: e.target.value })}>
            <option value="">I'd rather not have evening mode</option>
            {#each halfHours(840, 1260) as [v, l]}<option value={v}>{l}</option>{/each}
          </select>
        </label>
      </div>
    {:else if step === 1}
      <h2 id="tour-h" tabindex="-1" bind:this={heading}>Your day at a glance</h2>
      <ul>
        <li><strong>Today</strong> shows where you are, what's next and what needs you.</li>
        <li><strong>Circle Back</strong> keeps tasks until you close them. Repeating ones roll forward.</li>
        <li><strong>Calendar</strong> holds meetings, duties and special days, and can import your school calendar.</li>
        <li><strong>Day Reset</strong> helps you set work down before you go home.</li>
      </ul>
    {:else}
      <h2 id="tour-h" tabindex="-1" bind:this={heading}>It all stays on this device</h2>
      <p>Nothing is sent anywhere. Make a backup now and then from Settings, and please don't enter confidential student information.</p>
      <p class="small muted">You can replay this tour from Settings.</p>
    {/if}
    <div class="row">
      <button class="btn" onclick={finish}>Skip</button>
      {#if step > 0}<button class="btn push" onclick={() => step--}>Back</button>{/if}
      {#if step < 2}<button class="btn primary" class:push={step === 0} onclick={() => step++}>Next</button>
      {:else}<button class="btn primary" onclick={finish}>Let's go</button>{/if}
    </div>
  </div>
</div>
