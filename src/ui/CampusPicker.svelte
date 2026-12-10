<script>
  // Chooses which campus a *record* belongs to (not the view).
  let { value = $bindable('shared'), id = 'campus' } = $props();
</script>

<select {id} bind:value>
  <option value="cottonwood">Cottonwood</option>
  <option value="idyllwild">Idyllwild</option>
  <option value="shared">Shared (both campuses)</option>
</select>
