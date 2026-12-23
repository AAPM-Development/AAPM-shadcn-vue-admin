<script setup lang="ts">
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@aapm/ui-vue'
</script>

<template>
  <Breadcrumb aria-label="Contoh remah roti">
    <BreadcrumbList>
      <BreadcrumbItem>
        <BreadcrumbLink href="#pembelian">
          Pembelian
        </BreadcrumbLink>
      </BreadcrumbItem>
      <BreadcrumbSeparator />
      <BreadcrumbItem>
        <BreadcrumbPage>Faktur pakan</BreadcrumbPage>
      </BreadcrumbItem>
    </BreadcrumbList>
  </Breadcrumb>
</template>
