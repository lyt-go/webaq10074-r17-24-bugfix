import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { ensureSeed } from './data/local-store'
import './styles/global.css'

// 首次打开时按需写入示例数据；之后各窗口直接读取 localStorage。
void ensureSeed().finally(() => {
  const app = createApp(App)
  app.use(router)
  app.mount('#app')
})
