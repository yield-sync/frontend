import "@mdi/font/css/materialdesignicons.css";
import "@fontsource/chakra-petch/500.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";

import { createApp } from "vue";
import { createPinia } from "pinia";

import App from "./App.vue";
import router from "./router";
import vuetify from "./plugins/vuetify";
import "./plugins/chart-theme";


// eslint-disable-next-line
export const app = createApp(App).use(createPinia()).use(router).use(vuetify).mount("#app");
