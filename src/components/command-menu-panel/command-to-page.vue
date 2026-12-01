<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { useShell } from '@/components/aapm/shell/shell-state'
import { CommandGroup, CommandItem } from '@/components/ui/command'
import { flattenNav } from '@/lib/navigation'

/**
 * Pages in the command menu (⌘K). Same permission-filtered links as the sidebar, so the palette
 * never offers a page the user cannot open; external links stay in the sidebar.
 */
const emit = defineEmits<{ click: [] }>()

const shell = useShell()
const pages = computed(() => flattenNav(shell.nav.value).filter(l => !l.external))

function go(to: string) {
  emit('click')
  if (shell.path.value !== to)
    shell.navigate(to)
}
</script>

<template>
  <CommandGroup heading="Halaman">
    <CommandItem v-for="page in pages" :key="page.to" :value="page.label" @click="go(page.to)">
      <AapmIcon :name="page.icon ?? 'view'" :size="16" />
      {{ page.label }}
    </CommandItem>
  </CommandGroup>
</template>
