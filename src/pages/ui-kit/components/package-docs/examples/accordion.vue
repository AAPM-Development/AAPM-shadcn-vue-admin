<script setup lang="ts">
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@aapm/ui-vue'
</script>

<template>
  <Accordion type="single" collapsible default-value="pengiriman" class="example">
    <AccordionItem value="pengiriman">
      <AccordionTrigger>Kapan laporan dikirim?</AccordionTrigger>
      <AccordionContent>Setiap Senin pukul 08.00 WIB.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="penerima">
      <AccordionTrigger>Siapa yang menerima laporan?</AccordionTrigger>
      <AccordionContent>Manajer farm dan tim operasional.</AccordionContent>
    </AccordionItem>
  </Accordion>
</template>

<style scoped>
.example {
  width: min(100%, 26rem);
}
</style>
