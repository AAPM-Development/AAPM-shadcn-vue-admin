<script setup lang="ts">
import Autoplay from 'embla-carousel-autoplay'

import { Button } from '@/components/ui/button'
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel'

const images = [
  'https://picsum.photos/640/640?random=1',
  'https://picsum.photos/640/640?random=2',
  'https://picsum.photos/640/640?random=3',
  'https://picsum.photos/640/640?random=4',
  'https://picsum.photos/640/640?random=5',
  'https://picsum.photos/640/640?random=6',
]
</script>

<template>
  <section class="flex gap-8 justify-between flex-col lg:flex-row">
    <aside class="w-full lg:w-1/3">
      <h1 class="text-4xl font-black relative">
        {{ $t('marketing.hero.title') }}
      </h1>

      <div class="font-bold mt-2 relative">
        {{ $t('marketing.hero.subtitle') }}
      </div>

      <div class="flex gap-4 my-12 relative">
        <Button>
          {{ $t('marketing.hero.getMore') }}
        </Button>

        <img
          src="@/assets/icons/arrow-dark.svg"
          alt=""
          class="dark:hidden block w-12 h-12 absolute top-[110%] left-8 -rotate-90"
        >
        <img
          src="@/assets/icons/arrow-light.svg"
          alt=""
          class="dark:block hidden w-12 h-12 absolute top-[110%] left-8 -rotate-90"
        >
      </div>
    </aside>

    <aside class="w-full lg:w-2/3 lg:px-2">
      <Carousel
        :opts="{
          align: 'start',
          loop: true,
        }"
        :plugins="[Autoplay({
          delay: 2000,
        })]"
      >
        <CarouselContent>
          <CarouselItem v-for="image in images" :key="image" class="basis-1/3">
            <img :src="image" alt="" width="320" height="320" class="rounded-lg">
          </CarouselItem>
        </CarouselContent>
        <CarouselPrevious class="hidden lg:flex" />
        <CarouselNext class="hidden lg:flex" />
      </Carousel>
    </aside>
  </section>
</template>
