<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";

import CrudForm from "@/modules/admin/components/Section/crud-form.vue";
import SocialNetworkFields from "../components/social-network-fields.vue";
import { SOCIAL_NETWORK_SCHEMA } from "../constants/social-network.schema";
import socialNetworkService from "../services/social-network.service";
import type { SocialNetworkBodyDTO } from "../dto/social-network.dto";

const route = useRoute();
const identifier = ref<string>(String(route.params.id));

const initialValues = ref<SocialNetworkBodyDTO>({
  name: null,
  url: null,
});

const loadingData = ref<boolean>(true);

onMounted(async () => {
  const resp = await socialNetworkService.edit(identifier.value);
  loadingData.value = false;
  if (!resp) return;

  initialValues.value = {
    name: resp.name,
    url: resp.url,
  };
});
</script>

<template>
  <CrudForm
    title="Actualizar Red social"
    :schema="SOCIAL_NETWORK_SCHEMA"
    :initialValues="initialValues"
    redirect="socialNetworks.list"
    :service="(body) => socialNetworkService.update(identifier, body)"
    :loading-data="loadingData"
    :skeleton-fields="2"
    submit-label="Actualizar"
  >
    <template #default="{ fields, errors }">
      <SocialNetworkFields :fields="fields" :errors="errors" />
    </template>
  </CrudForm>
</template>
