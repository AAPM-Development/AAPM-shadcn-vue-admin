<script setup lang="ts">
import { BadgeCheckIcon } from '@lucide/vue'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { formatRupiah } from '@/lib/format-id'

interface Props {
  title: string
  description: string

  billingCycle?: string
  billingPeriod?: string

  price: number
  discount?: number

  features: string[]
  buttonLabel: string

  active?: boolean
}
defineProps<Props>()
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>{{ title }}</h2>
      </CardTitle>
      <CardDescription>
        {{ description }}
      </CardDescription>
    </CardHeader>

    <CardContent>
      <div class="mb-3">
        <div class="numeric min-h-5 text-sm text-muted-foreground line-through">
          {{ discount ? formatRupiah(discount) : '' }}
        </div>
        <span class="numeric font-display text-2xl font-semibold whitespace-nowrap">{{ formatRupiah(price) }}</span>
        <span class="text-xs whitespace-nowrap text-muted-foreground"> / {{ billingCycle }}</span>
      </div>
      <div
        v-for="(feature, index) in features" :key="feature + index"
        class="flex items-center gap-3 mb-2 text-muted-foreground"
      >
        <BadgeCheckIcon class="size-5 text-primary" />
        {{ feature }}
      </div>
    </CardContent>

    <CardFooter>
      <Button class="w-full" :variant="!active ? 'default' : 'secondary'">
        {{ buttonLabel }}
      </Button>
    </CardFooter>
  </Card>
</template>
