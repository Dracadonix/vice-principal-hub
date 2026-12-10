<script>
  import { CAMPUSES } from '../data/campus.js';
  let { campus } = $props();
</script>

<span class="badge badge-{campus}">{CAMPUSES[campus]?.name || campus}</span>
