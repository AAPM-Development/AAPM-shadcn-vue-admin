<script setup lang="ts">
import { Button, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@aapm/ui-vue'
</script>

<template>
  <Sheet>
    <SheetTrigger as-child>
      <Button type="button" variant="outline">
        Lihat rincian
      </Button>
    </SheetTrigger>
    <SheetContent>
      <SheetHeader>
        <SheetTitle>FP-0048</SheetTitle>
        <SheetDescription>PT Pakan Nusantara, 21/12/2026</SheetDescription>
      </SheetHeader>
      <SheetFooter>
        <SheetClose as-child>
          <Button type="button" variant="outline">
            Tutup
          </Button>
        </SheetClose>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>
