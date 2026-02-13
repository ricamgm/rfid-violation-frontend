<template>
  <div style="padding: 24px">
    <n-card title="Student Violation Records">
      <n-space vertical :size="20" style="width: 100%">
        <div
          style="display: flex; gap: 10px; margin-bottom: 10px; flex-wrap: wrap"
        >
          <n-input
            v-model:value="searchQuery"
            placeholder="Search students..."
            clearable
            @update:value="handleSearch"
            style="max-width: 400px"
          >
            <template #prefix>
              <n-icon :component="SearchOutline" />
            </template>
          </n-input>
          <GenerateReports @report-generated="loadStudents" />
        </div>

        <n-data-table
          :columns="columns"
          :data="filteredStudents"
          :loading="loading"
          :pagination="pagination"
          :bordered="false"
          style="margin-top: 10px"
        />
      </n-space>
    </n-card>

    <!-- Violation Details Modal -->
    <n-modal v-model:show="showViolationModal">
      <n-card
        style="width: 600px; max-width: 90vw"
        :title="`${selectedStudent?.name || 'Student'}'s Violations`"
        :bordered="false"
        size="huge"
        role="dialog"
        aria-modal="true"
      >
        <template #header-extra>
          <n-tag :type="violationsLoading ? 'default' : 'success'" round>
            {{ violations.length }} violation{{
              violations.length !== 1 ? "s" : ""
            }}
          </n-tag>
        </template>

        <n-spin :show="violationsLoading">
          <n-list v-if="violations.length > 0">
            <n-list-item
              v-for="(violation, index) in violations"
              :key="violation.id"
            >
              <n-thing>
                <template #header>
                  <div
                    style="
                      display: flex;
                      justify-content: space-between;
                      align-items: center;
                    "
                  >
                    <span>Violation #{{ index + 1 }}</span>
                    <n-tag
                      :type="getViolationType(violation.type)"
                      size="small"
                      round
                    >
                      {{ formatViolationType(violation.type) }}
                    </n-tag>
                  </div>
                </template>
                <template #description>
                  <div style="margin-top: 8px">
                    <n-text depth="3">
                      {{ formatDate(violation.timestamp) }}
                    </n-text>
                  </div>
                </template>
                {{ violation.description || "No additional details available" }}
              </n-thing>
            </n-list-item>
          </n-list>

          <n-empty
            v-else-if="!violationsLoading"
            description="No violations recorded"
            style="margin: 20px 0"
          >
            <template #extra>
              <n-text depth="3">
                No violation records found for this student.
              </n-text>
            </template>
          </n-empty>
        </n-spin>

        <template #footer>
          <n-space justify="end">
            <n-button @click="showViolationModal = false">Close</n-button>
          </n-space>
        </template>
      </n-card>
    </n-modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from "vue";
import {
  NButton,
  NTag,
  NModal,
  NCard,
  NDataTable,
  NList,
  NListItem,
  NThing,
  NText,
  NSpace,
  NH3,
  NEmpty,
  NInput,
  NIcon,
  NSpin,
  useMessage,
} from "naive-ui";
import { SearchOutline, EyeOutline } from "@vicons/ionicons5";
import axios from "axios";
import GenerateReports from "./GenerateReports.vue";

const message = useMessage();
const loading = ref(false);
const violationsLoading = ref(false);
const students = ref([]);
const searchQuery = ref("");
const showViolationModal = ref(false);
const selectedStudent = ref(null);
const violations = ref([]);

const pagination = {
  pageSize: 10,
  showSizePicker: true,
  pageSizes: [10, 20, 50],
  showQuickJumper: true,
};

// Filter students based on search query
const filteredStudents = computed(() => {
  if (!searchQuery.value) return students.value;

  const query = searchQuery.value.toLowerCase();
  return students.value.filter(
    (student) =>
      student.name.toLowerCase().includes(query) ||
      student.student_id.toLowerCase().includes(query) ||
      student.grade.toLowerCase().includes(query) ||
      student.section.toLowerCase().includes(query),
  );
});

const columns = [
  {
    title: "Student ID",
    key: "student_id",
    sorter: (a, b) => a.student_id.localeCompare(b.student_id),
  },
  {
    title: "Name",
    key: "name",
    sorter: (a, b) => a.name.localeCompare(b.name),
  },
  {
    title: "Grade",
    key: "grade",
    sorter: (a, b) => a.grade.localeCompare(b.grade),
  },
  {
    title: "Section",
    key: "section",
    sorter: (a, b) => a.section.localeCompare(b.section),
  },
  {
    title: "Violations",
    key: "violation_count",
    render: (row) => {
      const count = row.violation_count || 0;
      return h(
        NTag,
        {
          type: count > 0 ? "error" : "default",
          round: true,
        },
        { default: () => `${count} violation${count !== 1 ? "s" : ""}` },
      );
    },
    sorter: (a, b) => (a.violation_count || 0) - (b.violation_count || 0),
  },
  {
    title: "Actions",
    key: "actions",
    render: (row) =>
      h(
        NButton,
        {
          size: "small",
          onClick: () => viewViolations(row),
          icon: () => h(EyeOutline),
          type: "primary",
          ghost: true,
          disabled: !row.violation_count,
        },
        { default: () => "View Violations" },
      ),
  },
];

// Expose loadStudents for parent component
const loadStudents = async () => {
  try {
    loading.value = true;
    const response = await axios.get("http://localhost:3000/api/rfid/students");
    // Add violation count to each student
    const studentsWithViolations = await Promise.all(
      response.data.map(async (student) => {
        try {
          const violationsRes = await axios.get(
            `http://localhost:3000/api/rfid/student_violations/${student.student_id}`,
          );
          return {
            ...student,
            violation_count: violationsRes.data.data?.length || 0,
          };
        } catch (error) {
          console.error(
            `Error loading violations for student ${student.student_id}:`,
            error,
          );
          return { ...student, violation_count: 0 };
        }
      }),
    );
    students.value = studentsWithViolations;
  } catch (error) {
    console.error("Error loading students:", error);
    message.error("Failed to load students");
  } finally {
    loading.value = false;
  }
};

const viewViolations = async (student) => {
  try {
    violationsLoading.value = true;
    selectedStudent.value = student;
    showViolationModal.value = true;

    const response = await axios.get(
      `http://localhost:3000/api/rfid/student_violations/${student.student_id}`,
    );
    violations.value = response.data.data || [];
  } catch (error) {
    console.error("Error loading violations:", error);
    message.error("Failed to load violation details");
    violations.value = [];
  } finally {
    violationsLoading.value = false;
  }
};

const getViolationType = (type) => {
  const types = {
    tardiness: "warning",
    late: "warning",
    uniform: "error",
    absent: "error",
    cutting: "error",
    behavior: "error",
    other: "default",
  };
  return types[type.toLowerCase()] || "default";
};

const formatViolationType = (type) => {
  if (!type) return "Unknown";
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
};

const formatDate = (dateString) => {
  if (!dateString) return "Unknown date";
  const options = {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  return new Date(dateString).toLocaleDateString(undefined, options);
};

const handleSearch = (value) => {
  // Search is handled by the computed property
};

onMounted(() => {
  loadStudents();
});
</script>
