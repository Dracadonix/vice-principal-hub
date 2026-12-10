<script>
  // One alert in the daily briefing. Her choices here only record a
  // response; they never change the task, commitment or schedule itself.
  import { respondToAlert } from '../data/repo.js';
  import { formatTime, formatShortDate } from '../data/dates.js';
  import { app, toast, go } from '../app/state.svelte.js';
  import { alertPrefs } from '../app/live.svelte.js';
  import CampusBadge from '../ui/CampusBadge.svelte';

  let { alert } = $props();
  let open = $state(false);

  const ROUTES = { task: 'tasks', commitment: 'calendar', special: 'calendar', walkthrough: 'walkthroughs', reset: 'reset', settings: 'settings', absence: 'coverage', booking: 'rooms' };

  function openRecord() {
    if (!alert.ref) return;
    const route = ROUTES[alert.ref.type];
    const arg = alert.ref.type === 'special' ? `special-${alert.ref.id}` : ['reset', 'settings', 'booking'].includes(alert.ref.type) ? '' : alert.ref.id;
    go(route, arg);
  }

  async function respond(status, minutes) {
    await respondToAlert($state.snapshot(alert), status, minutes);
    open = false;
    toast(status === 'snoozed' ? `Snoozed for ${minutes >= 60 ? `${minutes / 60} hr` : `${minutes} min`}.` : status === 'dismissed' ? 'Dismissed. It comes back if anything changes.' : 'Marked as handled.');
  }

  function untilTomorrowMorning() {
    const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(7, 0, 0, 0);
    return Math.max(1, Math.round((d - Date.now()) / 60000));
  }
</script>

<li class="alert sev-{alert.severity}">
  <div class="alert-row">
    <button class="brief-item" onclick={openRecord} disabled={!alert.ref}>
      <span class="brief-text">
        {alert.title}
        {#if alert.start}<span class="muted"> · {formatTime(alert.start)}</span>{/if}
        {#if alert.date && alert.date !== app.today && alert.rule !== 'overdue'}<span class="muted"> · {formatShortDate(alert.date)}</span>{/if}
        {#if alert.due}<span class="pill">follow up now</span>{/if}
        {#if alert.detail}<span class="alert-detail">{alert.detail}</span>{/if}
      </span>
      {#if alert.campus}<CampusBadge campus={alert.campus} />{/if}
    </button>
    <button class="more" aria-label="Options for {alert.title}" aria-expanded={open} onclick={() => (open = !open)}>⋯</button>
  </div>
  {#if open}
    <div class="alert-actions" role="group" aria-label="Respond to alert">
      {#if alert.ref}<button class="chip" onclick={openRecord}>Open</button>{/if}
      <button class="chip" onclick={() => respond('snoozed', alertPrefs().snoozeMinutes)}>Snooze {alertPrefs().snoozeMinutes >= 60 ? `${alertPrefs().snoozeMinutes / 60} hr` : `${alertPrefs().snoozeMinutes} min`}</button>
      <button class="chip" onclick={() => respond('snoozed', untilTomorrowMorning())}>Until tomorrow</button>
      <button class="chip" onclick={() => respond('resolved')}>Handled</button>
      <button class="chip" onclick={() => respond('dismissed')}>Dismiss</button>
    </div>
  {/if}
</li>
