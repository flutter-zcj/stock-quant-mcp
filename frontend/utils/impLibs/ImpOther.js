// 项目实际使用到的第三方库注入（qs 供 zhpub 的 Http.postQs 序列化请求参数）
import qs from 'qs'
import uviewPlus from 'uview-plus'
import I18n from '../i18n.js'

/**
 * 注入第三方库与国际化插件到 uni 命名空间
 * @param {Object} appVue - Vue 应用实例
 * @returns {void}
 */
export function impOther(appVue)
{
  uni.qs = qs
  uni.appVue.use(uviewPlus)
  uni.appVue.use(I18n)
}
