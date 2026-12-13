<script setup lang="ts">
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@aapm/ui-vue'
</script>

<template>
  <TooltipProvider :delay-duration="150">
    <Tooltip>
      <TooltipTrigger as-child>
        <Button type="button" variant="outline">
          Jadwal pemutakhiran
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        Setiap Senin pukul 08.00 WIB.
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
</template>
