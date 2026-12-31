<script lang="ts">
  /**
   * Chargement raté : le dit et propose de réessayer.
   *
   * À afficher à la place du contenu. Une liste vide ferait croire qu'il n'y a
   * rien, et un formulaire resté sur ses valeurs d'usine écraserait les réglages
   * du serveur au premier enregistrement.
   */
  import { m } from '../i18n';
  import EmptyState from './EmptyState.svelte';

  const { onRetry, title }: { onRetry: () => void; title?: string } = $props();
</script>

<EmptyState icon="alert-triangle" title={title ?? m.d7_loading_error()} actionLabel={m.common_retry()} actionIcon="refresh" onAction={onRetry} />
