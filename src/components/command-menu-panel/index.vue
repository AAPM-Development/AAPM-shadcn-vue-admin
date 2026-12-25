<script setup lang="ts">
import { MenuIcon, SearchIcon } from '@lucide/vue'
import { useEventListener } from '@vueuse/core'

import { Button } from '@/components/ui/button'
import { CommandDialog, CommandEmpty, CommandInput, CommandList, CommandSeparator } from '@/components/ui/command'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Kbd, KbdGroup } from '@/components/ui/kbd'

import CommandChangeTheme from './command-change-theme.vue'
import CommandToPage from './command-to-page.vue'

const open = shallowRef(false)

useEventListener('keydown', (event: KeyboardEvent) => {
  if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault()
    handleOpenChange()
  }
})

function handleOpenChange() {
  open.value = !open.value
}

const firstKey = computed(() => navigator?.userAgent.includes('Mac OS') ? '⌘' : 'Ctrl')
</script>

<template>
  <div>
    <button
      type="button"
      class="text-sm h-8 items-center justify-between gap-3 text-muted-foreground border px-2 py-2 rounded-md md:min-w-45 cursor-pointer hidden md:flex aapm-focus"
      @click="handleOpenChange"
    >
      <div class="flex items-center gap-1">
        <SearchIcon class="size-4" />
        <span class="text-xs">{{ $t('homePage.searchKeyWords') }}</span>
      </div>
      <KbdGroup>
        <Kbd>{{ firstKey }}</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    </button>

    <Button variant="outline" size="icon" class="md:hidden" aria-label="Cari menu" title="Cari menu" @click="handleOpenChange">
      <SearchIcon />
    </Button>

    <CommandDialog v-model:open="open" title="Cari menu" description="Cari halaman atau ganti tampilan.">
      <CommandInput :placeholder="$t('homePage.commandPlaceholder')" />
      <CommandList aria-label="Hasil pencarian">
        <CommandEmpty>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MenuIcon />
              </EmptyMedia>
              <EmptyTitle>{{ $t('homePage.noResultTitle') }}</EmptyTitle>
              <EmptyDescription>
                {{ $t('homePage.noResultBody') }}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CommandEmpty>

        <CommandToPage @click="open = false" />
        <CommandSeparator decorative />
        <CommandChangeTheme @click="open = false" />
      </CommandList>
    </CommandDialog>
  </div>
</template>
