<script setup lang="ts">
import AapmIcon from '@/components/aapm/icon/AapmIcon.vue'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

import type { ShellUser } from './shell-state'

/** Profile menu (UI-FND-007): who is signed in, their role, and where to go. Emits intents only. */
const props = withDefaults(defineProps<{ user: ShellUser, compact?: boolean }>(), { compact: false })
const emit = defineEmits<{ intent: [name: 'profile' | 'settings' | 'sign-out'] }>()

const initials = computed(() => props.user.name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join(''))
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <button
        type="button"
        data-slot="profile-menu"
        :aria-label="`Akun ${user.name}`"
        class="flex max-w-full min-w-0 items-center gap-2.5 rounded-xl p-1.5 text-start text-sm hover:bg-sidebar-accent aapm-motion aapm-focus"
      >
        <span class="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-foreground ring-1 ring-primary/20">
          <img v-if="user.avatar" :src="user.avatar" alt="" width="32" height="32" class="size-8 rounded-full object-cover">
          <template v-else>{{ initials }}</template>
        </span>
        <span v-if="!compact" class="grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden">
          <span class="truncate font-medium">{{ user.name }}</span>
          <span class="truncate text-xs text-muted-foreground">{{ user.role ?? user.email }}</span>
        </span>
        <AapmIcon v-if="!compact" name="chevronDown" :size="14" class="shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" side="top" :side-offset="6" class="w-[min(16rem,calc(100vw-2rem))] rounded-xl">
      <DropdownMenuLabel class="grid font-normal">
        <span class="font-medium wrap-anywhere">{{ user.name }}</span>
        <span class="text-xs wrap-anywhere text-muted-foreground">{{ user.email }}</span>
        <span v-if="user.role" class="mt-1 justify-self-start rounded-full bg-muted px-2 py-0.5 text-micro text-muted-foreground">{{ user.role }}</span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem @select="emit('intent', 'profile')">
        <AapmIcon name="profile" :size="16" />Profil
      </DropdownMenuItem>
      <DropdownMenuItem @select="emit('intent', 'settings')">
        <AapmIcon name="settings" :size="16" />Pengaturan
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" @select="emit('intent', 'sign-out')">
        <AapmIcon name="logout" :size="16" />Keluar
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
