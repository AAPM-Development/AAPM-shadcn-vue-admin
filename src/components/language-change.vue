<script setup lang="ts">
import type { AcceptableValue } from 'reka-ui'

import { LanguagesIcon } from '@lucide/vue'
import { useI18n } from 'vue-i18n'

import type { Language } from '@/plugins/i18n'

import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { appLocale, DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/plugins/i18n'

const { locale } = useI18n()

function setDefaultLanguage() {
  locale.value = DEFAULT_LOCALE
  appLocale.value = DEFAULT_LOCALE
}

function handleLocaleChange(val: AcceptableValue) {
  if (typeof val !== 'string' || !SUPPORTED_LOCALES.has(val as Language)) {
    setDefaultLanguage()
    return
  }

  locale.value = val as Language
  appLocale.value = val as Language
}
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Ganti bahasa / Change language"
        title="Ganti bahasa / Change language"
      >
        <LanguagesIcon />
        <span class="sr-only">Ganti bahasa / Change language</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup
        v-model="locale"
        @update:model-value="handleLocaleChange"
      >
        <DropdownMenuRadioItem value="id">
          <span aria-hidden="true" class="w-6 text-xs font-semibold text-muted-foreground">ID</span>
          <span>Bahasa Indonesia</span>
        </DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="en">
          <span aria-hidden="true" class="w-6 text-xs font-semibold text-muted-foreground">EN</span>
          <span>English</span>
        </DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
