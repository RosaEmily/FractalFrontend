<script setup lang="ts">
import { Skeleton } from "primevue";
import type { SkeletonCoreProps } from "./type";

const props = withDefaults(defineProps<SkeletonCoreProps>(), {});
</script>
<template>
  <Skeleton v-bind="props" />
</template>
