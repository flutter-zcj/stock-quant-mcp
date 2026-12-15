 /* 国际化 */
/**
 * 使用方法：1、this.$t('tabbar.b')  2、uni.vm.$t('tabbar.b')
 */
/**
 * 修改记录:
 * 2024-07-11  毛健康      修改代码规范
 */
import Chinese from '@/locales/zh.js'
import English from '@/locales/en.js'
import { createI18n } from 'vue-i18n'
import { setupZhpubI18n } from 'zhpub_com/src/i18n/index.js'
import { setupZhpubApI18n } from 'zhpub_ap/i18n/index.js'

const i18n = createI18n({
  locale: 'cn',
  messages: {
   'cn': Chinese,
   'en': English,
  }
})

// 合并 zhpub_com 组件库的 cx.* 语言包（缺失时表单、上传组件等会直接显示 cx.form.fld.* 原始 key）
// 注意：locale 必须是 cn / en，组件库只提供并合并这两套文案
setupZhpubI18n(i18n)

// 合并 zhpub_ap 页面级组件的 cx.ap.* 语言包（登录、个人中心、管线地图等页面组件文案）
setupZhpubApI18n(i18n)

export default i18n
