<template>
  <div class="page">
    <n-card
      title="RFID Student Violation System"
      style="max-width: 400px; align-items: center"
    >
      <div
        style="position: fixed; top: -1000px; left: -1000px; overflow: hidden"
      >
        <n-input
          ref="rfidInput"
          v-model:value="rfidUid"
          placeholder=""
          style="width: 1px; height: 1px; padding: 0; margin: 0; border: none"
          @input="handleRfidInput"
          @keydown.stop
          @keyup.stop
          autofocus
        />
      </div>
      <div
        style="
          margin-top: 10px;
          padding: 10px;
          background: #f0f0f0;
          border-radius: 4px;
        "
      >
        <div>RFID Value: {{ rfidUid || "Empty" }}</div>
        <div>
          Last Processed: {{ new Date(lastProcessed).toLocaleTimeString() }}
        </div>
      </div>

      <div v-if="student" style="margin-top: 16px">
        <n-text strong>{{ student.name }}</n-text>
        <div>{{ student.grade }} - {{ student.section }}</div>

        <n-divider />

        <n-checkbox-group v-model:value="selectedViolations">
          <n-space vertical>
            <n-checkbox
              v-for="v in violationOptions"
              :key="v.value"
              :value="v.value"
            >
              {{ v.label }}
            </n-checkbox>
          </n-space>
        </n-checkbox-group>

        <n-button
          type="primary"
          style="margin-top: 12px"
          :disabled="selectedViolations.length === 0"
          @click="submitViolations"
        >
          Confirm Violations
        </n-button>
      </div>
    </n-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import {
  NCard,
  NText,
  NInput,
  NCheckbox,
  NCheckboxGroup,
  NButton,
  NSpace,
  NDivider,
  useMessage,
} from "naive-ui";

import axios from "axios";

const rfidUid = ref("");
const student = ref(null);
const message = useMessage();

// Track the last time we processed an RFID
const lastProcessed = ref(0);
const rfidInput = ref(null);

const isProcessing = ref(false);

const violationOptions = [
  { label: "Late", value: "late" },
  { label: "Absent", value: "absent" },
  { label: "Improper Uniform", value: "uniform" },
  { label: "Cutting Class", value: "cutting" },
  { label: "Other", value: "other" },
];

const selectedViolations = ref([]);

const processRfid = async () => {
  if (isProcessing.value) return;
  isProcessing.value = true;
  console.log("Processing RFID: ", rfidUid.value);

  try {
    const res = await axios.post("http://localhost:3000/api/rfid/tap", {
      rfid_uid: rfidUid.value.trim(),
    });

    student.value = res.data.student;
    lastProcessed.value = Date.now();
  } catch (err) {
    message.error("Invalid RFID");
  } finally {
    rfidUid.value = "";
    isProcessing.value = false;
    rfidInput.value?.focus({ preventScroll: true });
  }
};

const submitViolations = async () => {
  if (!student.value || selectedViolations.value.length === 0) {
    message.error("Please select at least one violation");
    return;
  }

  try {
    const response = await axios.post(
      "http://localhost:3000/api/rfid/record_violation",
      {
        student_id: student.value.student_id,
        violations: selectedViolations.value.map((v) => ({
          type: v,
          timestamp: new Date().toISOString(),
        })),
      },
    );

    message.success("Violations recorded successfully");

    // Reset for next scan
    student.value = null;
    selectedViolations.value = [];
    rfidInput.value?.focus({ preventScroll: true });
  } catch (error) {
    console.error("Error recording violations:", error);
    message.error(
      "Failed to record violations: " +
        (error.response?.data?.message || error.message),
    );
  }
};

// Focus the input when component mounts
onMounted(() => {
  console.log("Component mounted");
  const focusInput = () => {
    if (rfidInput.value) {
      console.log("Focusing input...");
      try {
        rfidInput.value.focus({ preventScroll: true });
        console.log("Input focused successfully");
      } catch (err) {
        console.error("Error focusing input:", err);
        // Retry focusing after a short delay
        setTimeout(focusInput, 400);
      }
    } else {
      console.error("Input element not found!");
    }
  };

  // Initial focus
  focusInput();

  // Also set up a click handler to re-focus if needed
  const handleClick = () => {
    console.log("Page clicked, re-focusing input");
    focusInput();
  };

  // Add click handler to the document
  document.addEventListener("click", handleClick);

  // Cleanup
  return () => {
    document.removeEventListener("click", handleClick);
    if (inputTimer) {
      clearTimeout(inputTimer);
    }
  };
});

let inputTimer = null;

const handleRfidInput = () => {
  // Clear any existing timer
  if (inputTimer) {
    clearTimeout(inputTimer);
  }

  // Set a new timer to process the input after a 300ms pause
  inputTimer = setTimeout(() => {
    if (rfidUid.value.length > 0) {
      console.log("Processing RFID:", rfidUid.value);
      processRfid();
    }
  }, 300);
};
</script>

<style scoped>
.page {
  min-height: 50vh;
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
