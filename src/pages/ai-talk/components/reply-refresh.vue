<script setup lang="ts">
import { RefreshCcwIcon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
</script>

<template>
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger as-child>
        <Button variant="ghost" size="icon" class="p-1" aria-label="Buat ulang jawaban">
          <RefreshCcwIcon class="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Buat ulang jawaban</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
