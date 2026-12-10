<script>
  // Small line-icon set drawn for this app (no external icon library).
  let { name, size = 20 } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="icon">
  {#if name === 'today'}
    <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  {:else if name === 'circle-back'}
    <path d="M3 12a9 9 0 0 1 15.4-6.4L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16" /><path d="M3 21v-5h5" />
  {:else if name === 'calendar'}
    <rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" />
  {:else if name === 'perspective'}
    <path d="M12 3l2 5.6L19.6 11 14 13l-2 5.6L10 13l-5.6-2L10 8.6z" /><path d="M19 17l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  {:else if name === 'settings'}
    <path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" />
  {:else if name === 'bell'}
    <path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15.5 6 9" /><path d="M10.3 21a2 2 0 0 0 3.4 0" />
  {:else if name === 'pin'}
    <path d="M12 21s-7-6.2-7-11.2a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.8" r="2.6" />
  {:else if name === 'alert'}
    <path d="M12 3l9.5 17h-19z" /><path d="M12 10v4.5M12 17.5v.01" />
  {:else if name === 'clock'}
    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.2 2" />
  {:else if name === 'hourglass'}
    <path d="M6.5 3h11M6.5 21h11" /><path d="M7.5 3c0 5 9 5.5 9 9s-9 4-9 9M16.5 3c0 5-9 5.5-9 9s9 4 9 9" />
  {:else if name === 'ahead'}
    <path d="M4 12h14M13 6l6 6-6 6" />
  {:else if name === 'clipboard'}
    <rect x="5" y="4" width="14" height="17" rx="2.5" /><path d="M9 4h6v3H9zM9 12h6M9 16h4" />
  {:else if name === 'smile'}
    <circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />
  {:else if name === 'moon'}
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  {:else if name === 'more'}
    <circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" />
  {:else if name === 'grid'}
    <rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" />
  {:else if name === 'star'}
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" />
  {:else if name === 'shield'}
    <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z" /><path d="M9 12l2 2 4-4" />
  {:else if name === 'users'}
    <circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8M16 5.2a3 3 0 0 1 0 5.6M17.5 14.5c1.7.6 2.8 2.2 3 4.5" />
  {:else if name === 'rotate'}
    <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5" />
  {:else if name === 'door'}
    <path d="M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M4 20h16M14.5 12h.01" />
  {:else if name === 'mail'}
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="M4 7l8 6 8-6" />
  {:else if name === 'shuffle'}
    <path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M4 17h3.5c1.6 0 2.6-1.2 3.4-2.8M13.1 9.8C13.9 8.2 15 7 16.5 7H20M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5" />
  {:else if name === 'notes'}
    <path d="M7 4h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2zM9 9h6M9 13h4" />
  {:else if name === 'chart'}
    <path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" />
  {:else if name === 'jar'}
    <path d="M8 3.5h8M9 3.5v3c-2.5 1.2-4 3.2-4 6V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5c0-2.8-1.5-4.8-4-6v-3" /><path d="M9 13.5l2 .8M13 15.5l2-1" />
  {:else if name === 'play'}
    <rect x="3" y="7" width="18" height="11" rx="5" /><path d="M8 11v3M6.5 12.5h3M15 11.5h.01M17 13.5h.01" />
  {:else if name === 'chevron'}
    <path d="M6 9l6 6 6-6" />
  {:else if name === 'plus'}
    <path d="M12 5v14M5 12h14" />
  {:else if name === 'heart'}
    <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />
  {:else if name === 'quote'}
    <path d="M9.5 8H6.5a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 6.5 14H9v1.5A2.5 2.5 0 0 1 6.5 18M19 8h-3a1.5 1.5 0 0 0-1.5 1.5v3A1.5 1.5 0 0 0 16 14h2.5v1.5A2.5 2.5 0 0 1 16 18" />
  {:else if name === 'gift'}
    <rect x="3.5" y="9" width="17" height="11.5" rx="2" /><path d="M2.5 9h19M12 9v11.5" /><path d="M12 9S10.5 4 8 4a2.2 2.2 0 0 0 0 4.5M12 9s1.5-5 4-5a2.2 2.2 0 0 1 0 4.5" />
  {/if}
</svg>
