<template>
  <n-button type="primary" @click="showModal = true">
    <template #icon>
      <n-icon :component="DocumentTextOutline" />
    </template>
    Generate Monthly Report
  </n-button>

  <n-modal v-model:show="showModal" :mask-closable="false">
    <n-card
      style="width: 500px; max-width: 90vw"
      title="Generate Monthly Report"
      :bordered="false"
      size="huge"
      role="dialog"
      aria-modal="true"
    >
      <n-spin :show="loading">
        <n-form :model="formData" :rules="rules" ref="formRef">
          <n-form-item label="Month" path="month">
            <n-date-picker
              v-model:formatted-value="formData.month"
              value-format="yyyy-MM"
              type="month"
              style="width: 100%"
              :is-date-disabled="disableFutureMonths"
              clearable
              placeholder="Select a month"
            />
          </n-form-item>

          <n-form-item label="Report Type" path="reportType">
            <n-radio-group
              v-model:value="formData.reportType"
              name="reportType"
            >
              <n-space>
                <n-radio value="summary">Summary Report</n-radio>
                <n-radio value="detailed">Detailed Report</n-radio>
              </n-space>
            </n-radio-group>
          </n-form-item>
        </n-form>
      </n-spin>

      <template #footer>
        <n-space justify="end">
          <n-button @click="showModal = false" :disabled="loading">
            Cancel
          </n-button>
          <n-button
            type="primary"
            @click="generateReport"
            :loading="loading"
            :disabled="!formData.month"
          >
            Generate Report
          </n-button>
        </n-space>
      </template>
    </n-card>
  </n-modal>
</template>

<script setup>
import { ref } from "vue";
import {
  NButton,
  NModal,
  NCard,
  NForm,
  NFormItem,
  NDatePicker,
  NRadioGroup,
  NRadio,
  NSpace,
  NSpin,
  useMessage,
} from "naive-ui";
import { DocumentTextOutline } from "@vicons/ionicons5";
import { saveAs } from "file-saver";
import axios from "axios";

const emit = defineEmits(["report-generated"]);
const message = useMessage();

const showModal = ref(false);
const loading = ref(false);
const formRef = ref(null);

const formData = ref({
  month: new Date().toISOString().slice(0, 7), // Default to current month in YYYY-MM format
  reportType: "summary",
});

const rules = {
  month: [
    { required: true, message: "Please select a month", trigger: "blur" },
  ],
};

const disableFutureMonths = (timestamp) => {
  if (!timestamp) return false;
  const selectedDate = new Date(timestamp);
  const currentDate = new Date();
  // Disable if the selected month is in the future
  return (
    selectedDate.getFullYear() > currentDate.getFullYear() ||
    (selectedDate.getFullYear() === currentDate.getFullYear() &&
      selectedDate.getMonth() > currentDate.getMonth())
  );
};

const generateReport = async () => {
  let response;

  try {
    await formRef.value?.validate();
    loading.value = true;

    // Get the selected month in YYYY-MM format
    const monthYear = formData.value.month;

    // Validate the month format (YYYY-MM)
    if (!/^\d{4}-\d{2}$/.test(monthYear)) {
      throw new Error("Invalid month format. Please select a valid month.");
    }

    try {
      // Call the backend API to generate the report
      response = await axios({
        url: `http://localhost:3000/api/rfid/generate-report/${monthYear}`,
        method: "GET",
        responseType: "blob",
        params: {
          type: formData.value.reportType,
        },
        validateStatus: function (status) {
          console.log("Response status code:", status);
          return true; // Always resolve the promise to handle all status codes
        },
      });
      

      // Check if the response is an error (not a blob)
      if (response.headers["content-type"]?.includes("application/json")) {
        // Try to parse the error response
        const errorText = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsText(response.data);
        });

        let errorMessage = "Failed to generate report";
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          console.error("Error parsing error response:", e);
        }

        throw new Error(errorMessage);
      }

      // Create a blob from the response
      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      // Get current date for filename
      const now = new Date();
      const monthName = now.toLocaleString("default", { month: "long" });
      const year = now.getFullYear();
      const filename = `Violation_Report_${monthYear}_${monthName}_${year}.xlsx`;

      // Save the file
      saveAs(blob, filename);

      message.success("Report generated successfully!");
      showModal.value = false;
      emit("report-generated");
    } catch (error) {
      
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        response: error.response
          ? {
              status: error.response.status,
              statusText: error.response.statusText,
              data: error.response.data,
              headers: error.response.headers,
            }
          : "No response",
        request: error.request
          ? "Request was made but no response received"
          : "No request was made",
        config: error.config || {},
        stack: error.stack,
      });

      // Try to get a meaningful error message
      let errorMessage = "Failed to generate report";

      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        errorMessage =
          error.response.data?.message ||
          error.response.statusText ||
          `Server responded with status ${error.response.status}`;
      } else if (error.request) {
        // The request was made but no response was received
        errorMessage =
          "No response received from server. Please check your connection.";
      } else {
        // Something happened in setting up the request that triggered an Error
        errorMessage = error.message || "Unknown error occurred";
      }

      message.error(`Error: ${errorMessage}`);
    } finally {
      loading.value = false;
    }
  } catch (error) {
    console.error("Full error object:", error);
    console.error("Error details:", {
      name: error.name,
      message: error.message,
      response: error.response
        ? {
            status: error.response.status,
            statusText: error.response.statusText,
            data: error.response.data,
            headers: error.response.headers,
          }
        : "No response",
      request: error.request
        ? "Request was made but no response received"
        : "No request was made",
      config: error.config || {},
      stack: error.stack,
    });

    // Try to get a meaningful error message
    let errorMessage = "Failed to generate report";

    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      errorMessage =
        error.response.data?.message ||
        error.response.statusText ||
        `Server responded with status ${error.response.status}`;
    } else if (error.request) {
      // The request was made but no response was received
      errorMessage =
        "No response received from server. Please check your connection.";
    } else {
      // Something happened in setting up the request that triggered an Error
      errorMessage = error.message || "Unknown error occurred";
    }

    message.error(`Error: ${errorMessage}`);
  } finally {
    loading.value = false;
  }
};

defineExpose({
  show: () => {
    showModal.value = true;
  },
});
</script>
