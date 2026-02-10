import { createApp } from "vue";
import App from "./App.vue";
import {
  create,
  NMessageProvider,
  NConfigProvider,
  NLayout,
  NLayoutHeader,
  NLayoutContent,
  NMenu,
  NIcon,
  NButton,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NSelect,
  NDataTable,
  NDivider,
} from "naive-ui";

const naive = create({
  components: [
    NMessageProvider,
    NConfigProvider,
    NLayout,
    NLayoutHeader,
    NLayoutContent,
    NMenu,
    NIcon,
    NButton,
    NCard,
    NForm,
    NFormItem,
    NInput,
    NSelect,
    NDataTable,
    NDivider,
  ],
});

const app = createApp(App);
app.use(naive);
app.mount("#app");
