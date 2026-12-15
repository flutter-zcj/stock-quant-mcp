import 'uno.css'
import { createSSRApp, markRaw } from 'vue'
import { impCx } from './utils/impLibs/ImpCx'
import { impOther } from './utils/impLibs/ImpOther'

import App from './App.vue'
import store from '@/store'

/**
 * 创建 Vue 3 应用实例并注入底层库与全局状态
 * @returns {Object} { app 应用实例, store 全局状态 }
 */
export function createApp()
{
  const app = createSSRApp(App)

  uni.appVue = app
  impOther(app)
  impCx(app)

  return {
    app,
    store
  }
}
