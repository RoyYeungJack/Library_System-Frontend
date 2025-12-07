import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// Import Oruga
import Oruga from '@oruga-ui/oruga-next'

const app = createApp(App)

app.use(router)
app.use(Oruga)

app.mount('#app')