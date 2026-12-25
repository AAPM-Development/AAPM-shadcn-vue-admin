<script setup lang="ts">
import { ThumbsUpIcon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
</script>

<template>
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger as-child>
        <Button variant="ghost" size="icon" class="p-1" aria-label="Jawaban membantu">
          <ThumbsUpIcon class="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Jawaban membantu</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
