<template>
  <div style="padding: 24px">
    <n-card title="Student Registration">
      <!-- Hidden RFID input -->
      <!-- <div
        style="position: fixed; top: -1000px; left: -1000px; overflow: hidden"
      >
        <n-input
          ref="rfidInput"
          v-model:value="rfidUid"
          placeholder=""
          style="width: 1px; height: 1px; padding: 0; margin: 0; border: none"
          @input="handleRfidInput"
          @keydown.enter.prevent
          autofocus
          tabindex="-1"
        />
      </div> -->

      <!-- Registration Form -->
      <n-form
        :model="formData"
        :rules="rules"
        ref="formRef"
        label-placement="left"
        label-width="auto"
      >
        <n-form-item label="RFID UID" path="rfid_uid">
          <n-input
            v-model:value="formData.rfid_uid"
            placeholder="Scan RFID Card"
            @input="handleRfidInput"
            :disabled="isReadingCard"
            ref="rfidInput"
            style="width: 100%"
            autofocus
          >
            <template #suffix>
              <n-icon v-if="isReadingCard" :component="SyncIcon" spin />
              <n-icon v-else :component="RfidIcon" />
            </template>
          </n-input>
        </n-form-item>

        <n-form-item label="Student ID" path="student_id">
          <n-input
            v-model:value="formData.student_id"
            placeholder="Enter student ID"
          />
        </n-form-item>

        <n-form-item label="Full Name" path="name">
          <n-input
            v-model:value="formData.name"
            placeholder="Enter full name"
          />
        </n-form-item>

        <n-form-item label="Grade Level" path="grade">
          <n-select
            v-model:value="formData.grade"
            :options="gradeOptions"
            placeholder="Select grade level"
            @click.stop
          />
        </n-form-item>

        <n-form-item label="Section" path="section">
          <n-input
            v-model:value="formData.section"
            placeholder="Enter section"
          />
        </n-form-item>

        <div style="display: flex; justify-content: flex-end; gap: 12px">
          <n-button @click="resetForm">Reset</n-button>
          <n-button
            type="primary"
            @click="handleSubmit"
            :loading="isSubmitting"
            :disabled="!formData.rfid_uid"
          >
            {{ isEditing ? "Update" : "Register" }} Student
          </n-button>
        </div>
      </n-form>
    </n-card>
    <n-card>
      <!-- Student List -->
      <n-divider>Registered Students</n-divider>
      <n-data-table
        :columns="columns"
        :data="students"
        :loading="isLoading"
        :pagination="{ pageSize: 10 }"
      >
        <template #empty>
          <n-empty description="No students found" />
        </template>
      </n-data-table>
    </n-card>
  </div>
</template>

<script setup>
import { ref, h, onMounted, onBeforeUnmount } from "vue";
import {
  NCard,
  NForm,
  NFormItem,
  NInput,
  NButton,
  NSelect,
  NDataTable,
  NDivider,
  NIcon,
  useMessage,
} from "naive-ui";
import { Sync as SyncIcon, Person as RfidIcon } from "@vicons/ionicons5";
import axios from "axios";

// Create an axios instance with base URL
const api = axios.create({
  baseURL: "http://localhost:3000/api/rfid",
  timeout: 5000,
});

// Refs
const rfidUid = ref("");
const rfidInput = ref(null);
const inputTimer = ref(null);
const formRef = ref(null);
const message = useMessage();
const students = ref([]);
const isReadingCard = ref(false);
const isSubmitting = ref(false);
const isLoading = ref(false);
const isEditing = ref(false);
const currentStudentId = ref(null);

// Form data
const formData = ref({
  rfid_uid: "",
  student_id: "",
  name: "",
  grade: null,
  section: "",
});

// Form validation rules
const rules = {
  rfid_uid: {
    required: true,
    message: "Please scan an RFID card",
    trigger: "blur",
  },
  student_id: {
    required: true,
    message: "Please input student ID",
    trigger: "blur",
  },
  name: {
    required: true,
    message: "Please input student name",
    trigger: "blur",
  },
  grade: {
    required: true,
    message: "Please select grade level",
    trigger: "change",
  },
  section: {
    required: true,
    message: "Please input section",
    trigger: "blur",
  },
};

// Grade level options
const gradeOptions = Array.from({ length: 12 }, (_, i) => ({
  label: `Grade ${i + 1}`,
  value: i + 1,
}));

// Table columns
const columns = [
  {
    title: "Student ID",
    key: "student_id",
  },
  {
    title: "Name",
    key: "name",
  },
  {
    title: "Grade",
    key: "grade",
  },
  {
    title: "Section",
    key: "section",
  },
  {
    title: "RFID UID",
    key: "rfid_uid",
  },
  {
    title: "Actions",
    key: "actions",
    render(row) {
      return h("div", { style: "display: flex; gap: 8px;" }, [
        h(
          NButton,
          {
            text: true,
            type: "primary",
            onClick: () => editStudent(row),
          },
          { default: () => "Edit" },
        ),
        h(
          NButton,
          {
            text: true,
            type: "error",
            onClick: () => deleteStudent(row.id),
          },
          { default: () => "Delete" },
        ),
      ]);
    },
  },
];

// Handle RFID input
const handleRfidInput = (e) => {
  // Handle both direct value and event object
  const value = typeof e === "object" && e?.target ? e.target.value : e;

  if (!value) return; // Exit if no value

  formData.value.rfid_uid = value;

  // Clear any existing timer
  if (inputTimer.value) {
    clearTimeout(inputTimer.value);
  }

  // Set a new timer to check the input after a short delay
  inputTimer.value = window.setTimeout(async () => {
    if (value && value.length >= 10) {
      isReadingCard.value = true;

      try {
        const existingStudent = await checkRfidExists(value);

        if (existingStudent) {
          // If student exists, populate the form
          formData.value = {
            ...formData.value, // Keep the rfid_uid
            student_id: existingStudent.student_id || "",
            name: existingStudent.name || "",
            grade: existingStudent.grade ? String(existingStudent.grade) : "",
            section: existingStudent.section || "",
          };
          isEditing.value = true;
          message.info(`Loaded existing student: ${existingStudent.name}`);
        } else {
          // If new student, just keep the RFID and clear other fields
          formData.value = {
            rfid_uid: value,
            student_id: "",
            name: "",
            grade: "",
            section: "",
          };
          isEditing.value = false;
          message.info("New RFID detected. Please enter student details.");
        }
      } catch (error) {
        console.error("Error in handleRfidInput:", error);
        message.error("Error processing RFID input");
      } finally {
        isReadingCard.value = false;
      }
    }
  }, 150);
};

// Check if RFID already exists
const checkRfidExists = async (rfid) => {
  try {
    const response = await api.get(`/students/rfid/${rfid}`);
    return response.data; // Return the student data if found
  } catch (error) {
    if (error.response?.status === 404) {
      console.log("RFID not found, available for registration");
      return null; // Return null if RFID doesn't exist
    }
    console.error("Error checking RFID:", error);
    throw error; // Re-throw other errors
  }
};

// Load students
const loadStudents = async () => {
  try {
    isLoading.value = true;
    const response = await api.get("/students");

    // Ensure response.data is an array
    if (Array.isArray(response.data)) {
      students.value = response.data;
    } else {
      students.value = [];
    }
  } catch (error) {
    console.error("Error loading students:", error);
    if (error.response) {
      console.error("Error response:", error.response.data);
      console.error("Status:", error.response.status);
    }
    message.error("Failed to load students");
  } finally {
    isLoading.value = false;
  }
};

// Handle form submission
const handleSubmit = async (e) => {
  try {
    const url = isEditing.value
      ? `update_students/${currentStudentId.value}`
      : "create_students";
    const method = isEditing.value ? "put" : "post";
    const payload = {
      ...formData.value,
      grade: String(formData.value.grade),
    };
    const response = await api[method](url, payload);

    message.success(
      isEditing.value
        ? "Student updated successfully"
        : "Student registered successfully",
    );

    resetForm();
    await loadStudents();
  } catch (error) {
    console.error("Error details:", {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      config: {
        url: error.config?.url,
        method: error.config?.method,
        data: error.config?.data,
      },
    });
    message.error(
      error.response?.data?.message || "Failed to save student information",
    );
  } finally {
    isSubmitting.value = false;
  }
};

// Edit student
const editStudent = (student) => {
  formData.value = {
    rfid_uid: student.rfid_uid,
    student_id: student.student_id,
    name: student.name,
    grade: student.grade,
    section: student.section,
  };
  currentStudentId.value = student.id;
  isEditing.value = true;

  // Scroll to form
  window.scrollTo({ top: 0, behavior: "smooth" });
};

// Delete student
const deleteStudent = async (id) => {
  try {
    await api.delete(`delete_student/${id}`);
    message.success("Student deleted successfully");
    loadStudents();
  } catch (error) {
    console.error("Error deleting student:", error);
    message.error("Failed to delete student");
  }
};

// Reset form
const resetForm = () => {
  formData.value = {
    rfid_uid: "",
    student_id: "",
    name: "",
    grade: null,
    section: "",
  };
  isEditing.value = false;
  currentStudentId.value = null;
  rfidUid.value = "";
  if (rfidInput.value) {
    rfidInput.value.focus();
  }
};

const handleClick = (e) => {
  const formElements = ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "DIV", "SPAN"];
  const isFormElement =
    formElements.includes(e.target.tagName) ||
    e.target.closest(".n-select-menu") ||
    e.target.closest(".n-base-select-option");

  if (rfidInput.value && !isFormElement) {
    rfidInput.value.focus();
  }
};

// Focus input on mount
onMounted(() => {
  const focusInput = () => {
    if (rfidInput.value) {
      try {
        rfidInput.value.focus({ preventScroll: true });
      } catch (err) {
        setTimeout(focusInput, 100);
      }
    }
  };

  focusInput();
  loadStudents();

  // Re-focus on click outside of form elements

  document.addEventListener("click", handleClick);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClick);
  if (inputTimer.value) {
    clearTimeout(inputTimer.value);
  }
});
</script>
