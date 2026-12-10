<script>
  import { liveQuery } from 'dexie';
  import { db } from '../../data/db.js';
  import { filterByView } from '../../data/campus.js';
  import { saveIn, removeFrom } from '../../data/repo.js';
  import { app, toast } from '../../app/state.svelte.js';
  import { parseNames, parsePairs, makeGroups, makeBuddies, makeSeating } from './random.js';

  const rosterQ = liveQuery(() => db.rosters.toArray());
  const rosters = $derived(filterByView(app.view || 'both', $rosterQ || []).sort((a, b) => a.name.localeCompare(b.name)));

  let mode = $state('groups');
  let text = $state('');
  let apartText = $state('');
  let rosterId = $state('');
  let groupBy = $state('size');
  let n = $state(4);
  let rows = $state(4);
  let cols = $state(6);
  let result = $state(null);

  const names = $derived(parseNames(text));
  const apart = $derived(parsePairs(apartText));
  const roster = $derived(rosters.find((r) => r.id === rosterId));

  function loadRoster() {
    if (!roster) return;
    text = roster.names.join('\n');
    apartText = (roster.apart || []).map((p) => p.join(' & ')).join('\n');
    result = null;
  }
  function run() {
    if (names.length < 2) { toast('Add at least two names.'); return; }
    if (mode === 'groups') result = { mode, groups: makeGroups(names, groupBy === 'size' ? { size: n } : { count: n }, apart) };
    else if (mode === 'buddies') result = { mode, groups: makeBuddies(names, apart, roster?.lastBuddies || []) };
    else result = { mode, grid: makeSeating(names, rows, cols, apart) };
  }
  async function saveList() {
    const name = prompt('Name this list (for example "Room 12" or "Grade 3 PE")', roster?.name || '');
    if (!name) return;
    const campus = app.view === 'cottonwood' || app.view === 'idyllwild' ? app.view : 'shared';
    const rec = await saveIn('rosters', { ...(roster || {}), name, campus: roster?.campus || campus, names, apart }, { required: ['names'], labels: { names: 'some names' } });
    rosterId = rec.id;
    toast('List saved on this device.');
  }
  async function rememberBuddies() {
    if (!roster || result?.mode !== 'buddies') return;
    await saveIn('rosters', { ...$state.snapshot(roster), lastBuddies: $state.snapshot(result.groups) });
    toast('Saved. Next time, buddies will be mixed up.');
  }
  async function deleteList() {
    if (!roster || !confirm(`Delete the saved list "${roster.name}"?`)) return;
    await removeFrom('rosters', roster.id); rosterId = ''; text = ''; apartText = '';
  }
</script>

<div class="page-head">
  <div>
    <h1>Groups, seating and buddies</h1>
    <p class="muted">Paste a list, pick what you need, and shuffle. Lists are only saved if you choose to.</p>
  </div>
</div>

<section class="card form">
  <div class="row wrap" role="group" aria-label="What to make">
    {#each [['groups', 'Groups'], ['seating', 'Seating chart'], ['buddies', 'Peer buddies']] as [k, l]}
      <button class="chip" class:active={mode === k} aria-pressed={mode === k} onclick={() => { mode = k; result = null; }}>{l}</button>
    {/each}
  </div>
  {#if rosters.length}
    <div class="row wrap">
      <label>Saved list<select bind:value={rosterId} onchange={loadRoster}><option value="">Choose…</option>{#each rosters as r}<option value={r.id}>{r.name} ({r.names.length})</option>{/each}</select></label>
      {#if roster}<button class="link small" onclick={deleteList}>Delete this list</button>{/if}
    </div>
  {/if}
  <div class="form-row">
    <label>Names, one per line ({names.length})<textarea rows="7" bind:value={text} placeholder="First names or initials only"></textarea></label>
    <label>Keep apart (optional, one pair per line)<textarea rows="7" bind:value={apartText} placeholder="Sam & Alex"></textarea></label>
  </div>
  {#if mode === 'groups'}
    <div class="row wrap">
      <label>Make<select bind:value={groupBy}><option value="size">groups of</option><option value="count">this many groups</option></select></label>
      <label>Number<input type="number" min="1" max="40" bind:value={n} /></label>
    </div>
  {:else if mode === 'seating'}
    <div class="row wrap">
      <label>Rows<input type="number" min="1" max="12" bind:value={rows} /></label>
      <label>Seats per row<input type="number" min="1" max="12" bind:value={cols} /></label>
      {#if names.length > rows * cols}<p class="small form-error">{names.length - rows * cols} name(s) won't fit. Add seats.</p>{/if}
    </div>
  {/if}
  <div class="row wrap">
    <button class="btn primary" onclick={run}>{result ? 'Shuffle again' : 'Shuffle'}</button>
    <button class="btn" onclick={saveList} disabled={names.length < 2}>{roster ? 'Update saved list' : 'Save this list'}</button>
    {#if result}<button class="btn" onclick={() => window.print()}>Print</button>{/if}
  </div>
  <p class="small muted">Use first names or initials. Saved lists stay on this device only.</p>
</section>

{#if result}
  <section class="card print-area" aria-label="Result">
    {#if result.mode === 'seating'}
      <p class="small muted center">Front of the room</p>
      <div class="seat-grid" style="grid-template-columns: repeat({result.grid[0].length}, 1fr)">
        {#each result.grid as row}{#each row as seat}<div class="seat" class:empty={!seat}>{seat || ''}</div>{/each}{/each}
      </div>
    {:else}
      <div class="group-grid">
        {#each result.groups as g, i}
          <div class="group-box"><p class="group-n">{result.mode === 'buddies' ? 'Buddies' : 'Group'} {i + 1}</p>{#each g as nm}<p>{nm}</p>{/each}</div>
        {/each}
      </div>
      {#if result.mode === 'buddies' && roster}<button class="link small no-print" onclick={rememberBuddies}>Remember these buddies so next time mixes it up</button>{/if}
    {/if}
  </section>
{/if}
