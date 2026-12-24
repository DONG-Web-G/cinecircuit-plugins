<script setup>
import { useMobileViewport } from '../mobile/useMobileViewport'

defineProps({ modelValue: { type: Array, required: true } })
defineEmits(['update:modelValue'])
const mobile = useMobileViewport()
</script>

<template>
  <VSelect
    v-if="!mobile"
    :model-value="modelValue"
    :mobile-layout="false"
    multiple
    chips
    @update:model-value="$emit('update:modelValue', $event)"
  />
  <VSelect
    v-else
    :model-value="modelValue"
    :mobile-layout="false"
    multiple
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template #selection="{ item, index }">
      <span v-if="index === 0" class="text-truncate" :title="modelValue.length === 1 ? item.title : undefined">
        {{ modelValue.length === 1 ? item.title : `已选 ${modelValue.length} 项` }}
      </span>
    </template>
  </VSelect>
</template>
