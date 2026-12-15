<style lang="scss">
@import 'uview-plus/index.scss';
@import 'style/index.scss';

/*
 * 小程序端：AI 对话子组件的「组件宿主节点」高度修正
 *
 * 微信小程序里每个自定义组件都会多出一层宿主节点，组件内部根节点写的 flex:1 拉不动宿主，
 * 宿主在父级 flex 容器里仍是内容高度，父容器再高也会留在底部空白（典型现象：AI 面板里
 * 输入框不贴底、抽屉下方一大片空白）。宿主节点不属于任何组件的样式作用域，只有全局样式
 * 能命中，因此在根组件统一声明；H5 / App 端没有宿主节点这一层，无需处理。
 */
/* #ifdef MP */
ai-chat-messages { display: flex; flex-direction: column; flex: 1 1 0; height: 0; min-height: 0; }
ai-chat-input { flex-shrink: 0; }
/* #endif */
</style>

<template>

</template>

<script>
import axios from 'axios'
// #ifdef APP-PLUS || MP-WEIXIN
import { createUniAppAxiosAdapter } from '@uni-helper/axios-adapter'
// #endif
import { setupAiChat } from './utils/aiChatConfig.js'
import { startLoadingInterceptor } from './utils/loadingInterceptor.js'

/**
 * 组件名称：App
 * 功能说明：应用根组件。只承载全局样式引入与 onLaunch 阶段的运行环境初始化：
 *   - 暴露 uni.vm 全局实例，供 zhpub 底层组件访问组件实例；
 *   - H5 端拦截鼠标滚轮，避免原生 number 输入框被滚轮改值；
 *   - APP-PLUS / MP-WEIXIN 端挂载 axios 的 uni-app 适配器并指定服务端绝对地址；
 *   - 启动全局 Loading 拦截器。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object}  uni.vm        - 全局 Vue 实例引用（供 zhpub 底层访问组件实例）
 * @prop {Object}  uni.vm.$axios - 全局 axios 实例（APP-PLUS / MP-WEIXIN 使用 uni-app 适配器）
 * @prop {Boolean} refresh       - 全局刷新标记，供底层组件消费
 *
 * 事件说明：
 * @event onLaunch - 应用启动：注册全局实例、H5 滚轮拦截、APP-PLUS / MP-WEIXIN 适配器、启动 Loading 拦截器
 * @event onShow   - 应用进入前台（当前无逻辑）
 * @event onHide   - 应用进入后台（当前无逻辑）
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建
 * 2026/10/21     毛健康      代码格式规范化：统一缩进 / 单引号 / 去分号，补齐头部 JSDoc
 * 2026/11/19     毛健康      App 打包：APP-PLUS 的 Service.server 改为绝对地址（App 无 vite 代理）
 * 2026/12/10     毛健康      APP-PLUS 配置 agent 服务地址，并改用过滤长连接的全局 Loading 拦截器
 * 2026/12/10     zcj         小程序端：补齐 axios 适配器 import 的 #ifdef 条件，修复 onLaunch
 *                            ReferenceError 及由此连锁的 request invalid url
 */
export default
{
  /**
   * 应用启动：初始化全局实例与各端运行环境
   */
  onLaunch()
  {
    uni.vm = this
    // #ifdef H5
    // 禁止鼠标滚轮改动原生 number 输入框的值。
    // 成因：字段 isnum=true 时 cx2-textbox 会渲染 up-input type="digit"，uni-h5 把 digit 映射为
    // <input type="number">，而 uni-h5 的 input 组件 step 默认值是 "0.000000000000000001"（1e-18），
    // 浏览器对 number 输入框的滚轮默认执行 stepUp/stepDown —— 滚一下就把值改成 -1.2e-17 这类浮点噪声。
    // 处理：H5 端统一拦截（preventDefault 阻止步进；若该输入框正处于聚焦态则顺带失焦兜底）。
    if (typeof document !== 'undefined')
    {
      document.addEventListener('wheel', function (e)
      {
        const el = e.target
        if (el && el.tagName === 'INPUT' && el.type === 'number')
        {
          e.preventDefault()
          if (document.activeElement === el) el.blur()
        }
      }, { passive: false })
    }
    // #endif
    // #ifdef APP-PLUS || MP-WEIXIN
    // ⚠️ 此处与上方 import 的 #ifdef 条件必须严格一致。
    // 曾经 import 只写了 APP-PLUS，而这里写的是 APP-PLUS || MP-WEIXIN，
    // 导致微信小程序端 import 被剔除、调用仍保留，onLaunch 首行即抛
    //     ReferenceError: createUniAppAxiosAdapter is not defined
    // 且异常会中断 onLaunch 后续逻辑（下面的 Service.server 绝对地址没执行到），
    // 连锁引发第二个报错：request:fail invalid url "zgis/login/login?_auth="
    // （server 退回默认相对值 'zgis'，小程序端 wx.request 不接受相对地址）。
    axios.defaults.adapter = createUniAppAxiosAdapter()
    // App / 小程序都没有 H5 的 vite 代理，Service.server 必须是绝对地址，
    // 否则登录/接口/上传全部失败。
    // 测试环境：http://your-server.example.com:18020/zgis
    // 生产环境备用：http://your-server.example.com:39091/gisgxdh_h5/zgis
    // 微信小程序注意事项：wx.request 仅允许 https + 后台配置的合法域名。
    // 开发调试需在微信开发者工具「详情 → 本地设置」勾选
    // 「不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书」，
    // 真机预览/发布则必须换成 https 域名并在小程序后台加入 request 合法域名。
    uni.cxapp.Service.server = 'http://your-server.example.com:18020/zgis'
    // uni.cxapp.Service.server = 'http://your-server.example.com:39091/gisgxdh_h5/zgis'
    // uni.cxapp.Service.server = '/zgis'
    uni.cxapp.Service.urls = uni.cxapp.Service.urls || {}
    // AI 智能体服务地址（207 测试环境；本机调试备用：http://your-server.example.com:9099/agent）
    uni.cxapp.Service.urls.agent = 'http://your-server.example.com:19099/agent'
    // uni.cxapp.Service.urls.agent = 'http://your-server.example.com:9099/agent'
    // #endif
    uni.vm.$axios = axios
    this.refresh = false
    setupAiChat()
    startLoadingInterceptor()
  },

  /**
   * 应用进入前台（当前无逻辑）
   */
  onShow()
  {
  },

  /**
   * 应用进入后台（当前无逻辑）
   */
  onHide()
  {
  }
}
</script>
