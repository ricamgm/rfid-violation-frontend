<template>
  <n-message-provider>
    <n-layout style="min-height: 100vh">
      <n-layout-header
        style="padding: 12px 24px; border-bottom: 1px solid #eee"
      >
        <div
          style="
            display: flex;
            align-items: center;
            justify-content: space-between;
          "
        >
          <h1 style="margin: 0; font-size: 1.5rem; text-align: center">
            RFID Violation System
          </h1>
          <n-menu
            v-model:value="currentPage"
            mode="horizontal"
            :options="menuOptions"
            @update:value="handleUpdateValue"
          />
        </div>
      </n-layout-header>

      <n-layout-content style="padding: 24px">
        <div style="max-width: 1400px; margin: 0 auto">
          <RfidViolation v-if="currentPage === 'violation'" />
          <StudentRegistration v-else-if="currentPage === 'registration'" />
          <StudentRecords v-else-if="currentPage === 'records'" />
        </div>
      </n-layout-content>
    </n-layout>
  </n-message-provider>
</template>

<script setup>
import { ref, h } from "vue";
import {
  NLayout,
  NLayoutHeader,
  NLayoutContent,
  NMenu,
  NIcon,
  NMessageProvider,
} from "naive-ui";
import { BookOutline, PersonOutline, ListOutline } from "@vicons/ionicons5";
import RfidViolation from "./components/RfidViolation.vue";
import StudentRegistration from "./components/StudentRegistration.vue";
import StudentRecords from "./components/StudentRecords.vue";

// Menu items
const menuOptions = [
  {
    label: "RFID Violation",
    key: "violation",
    icon: BookOutline,
  },
  {
    label: "Student Registration",
    key: "registration",
    icon: PersonOutline,
  },
  {
    label: "Student Records",
    key: "records",
    icon: ListOutline,
  },
].map((item) => ({
  ...item,
  icon: () => h(NIcon, null, { default: () => h(item.icon) }),
}));

// Current page state
const currentPage = ref("violation");

// Handle menu selection
const handleUpdateValue = (key) => {
  currentPage.value = key;
};
</script>

<style>
body {
  margin: 0;
  padding: 0;
  font-family:
    -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue",
    Arial, sans-serif;
}
</style>
