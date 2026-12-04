<script setup lang="ts">
import { ref } from "vue";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import SocialNetworkFields from "../components/social-network-fields.vue";
import { SOCIAL_NETWORK_SCHEMA } from "../constants/social-network.schema";
import socialNetworkService from "../services/social-network.service";
import type { SocialNetworkBodyDTO } from "../dto/social-network.dto";

const initialValues = ref<SocialNetworkBodyDTO>({
  name: null,
  url: null,
});
</script>

<template>
  <CrudForm
    title="Crear Red social"
    :schema="SOCIAL_NETWORK_SCHEMA"
    :initialValues="initialValues"
    redirect="socialNetworks.list"
    :service="(body) => socialNetworkService.create(body)"
  >
    <template #default="{ fields, errors }">
      <SocialNetworkFields :fields="fields" :errors="errors" />
    </template>
  </CrudForm>
</template>
