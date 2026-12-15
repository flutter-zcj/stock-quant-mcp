/**
 * AI 对话服务配置
 *
 * 功能说明：统一维护 AI 对话（全屏页 aichat 与悬浮窗 ds-aifloat）使用的智能体网关地址，
 *           页面与组件在初始化 chatStore 前调用 setupAiChat() 覆盖底层默认网关。
 *           默认网关为 zhpub_ap 的远端地址（/gisedzagent/agentApi/agent），本项目改用
 *           内置 Python 服务（backend/app.py，默认端口 9099）。
 * 研发时间：2026/12/07
 * 研发人员：毛健康
 *
 * 修改记录：
 * 2026/12/07     毛健康      初始创建，从 pages/aichat/aichat.vue 抽出的公共配置
 * 2026/12/09     毛健康      补齐语音识别（ASR）服务基址，H5 走同源代理避免跨域
 * 2026/12/10     毛健康      补充 fileBase 与 WsUploadSvr 兜底配置，打通临时附件上传与取流预览
 * 2026/12/10     毛健康      改用 uni-app 条件编译（#ifdef/#ifndef H5）区分 H5 与 App/小程序，
 *                           确保 App 调试与打包直接请求本机/服务器绝对地址
 * 2026/12/10     毛健康      App 端优先读取 App.vue 中配置的 Service.urls.agent，默认切回 207 地址
 */
import { AgentSvr } from 'zhpub_ap/chat/libs/service/AgentSvr.js'

/**
 * 智能体服务基址
 * H5：走相对路径，由 vite 代理（vite.config.ts 中 ^/agent → your-server.example.com:19099）转发；
 * App / 小程序：无代理，优先读取 App.vue 配置的 uni.cxapp.Service.urls.agent（默认 207 测试地址）。
 * @type {String}
 */
// #ifdef H5
export const AGENT_SERVICE_BASE = '/agent'
// #endif
// #ifndef H5
export const AGENT_SERVICE_BASE = 'http://your-server.example.com:19099/agent'
// export const AGENT_SERVICE_BASE = 'http://your-server.example.com:9099/agent'
// #endif

/**
 * 动态解析智能体服务基址
 * H5：返回 /agent；
 * App / 小程序：优先读取 App.vue 中设置的 uni.cxapp.Service.urls.agent，未设置时回退到 AGENT_SERVICE_BASE。
 * @returns {String} 智能体服务基址
 */
export function resolveAgentServiceBase()
{
  // #ifdef H5
  return '/agent'
  // #endif
  // #ifndef H5
  const configured = (typeof uni !== 'undefined' && uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.urls && uni.cxapp.Service.urls.agent) || ''
  return /^https?:\/\//i.test(configured) ? configured.replace(/\/+$/, '') : AGENT_SERVICE_BASE
  // #endif
}

/**
 * 动态解析文件取流服务基址（供聊天附件图片预览 /file/api/stream?uri=...&_auth=...）
 * H5：走相对路径 /zgis/file，由 vite 代理（^/zgis → http://your-server.example.com:18020）转发；
 * App / 小程序：在运行时读取 uni.cxapp.Service.server（确保已由 App.vue onLaunch 设置），拼接 /file。
 * @returns {String} 文件取流服务基址
 */
export function resolveFileServiceBase()
{
  // #ifdef H5
  return '/zgis/file'
  // #endif
  // #ifndef H5
  const server = (typeof uni !== 'undefined' && uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.server) || ''
  const base = /^https?:\/\//i.test(server) ? server.replace(/\/+$/, '') : 'http://your-server.example.com:18020/zgis'
  return `${base}/file`
  // #endif
}

/**
 * 文件取流服务基址（兼容已有常量导出）
 * @type {String}
 */
export const FILE_SERVICE_BASE = resolveFileServiceBase()

/**
 * WebSocket 文件上传兜底地址（当 cx_syscfg 未就绪时启用）
 * @type {String}
 */
export const WS_UPLOAD_FALLBACK = 'ws://your-server.example.com:18765/zgis/UploadSvr'

/**
 * 语音识别（ASR）服务基址
 * 底层 AgentSvr.audioToText 会拼成 {llmUrl}/llmapi/asr/asr 调用。
 * H5 走相对路径，由 vite 代理（^/ai/ → 远端 AI 服务）转发：
 * 直连远端时 axios 默认 withCredentials=true，而远端返回 Access-Control-Allow-Origin: *，
 * 浏览器会按 CORS 规则拦截；同源代理可绕开该限制。
 * App / 小程序无跨域限制，直连远端地址。
 * @type {String}
 */
// #ifdef H5
export const ASR_SERVICE_BASE = '/ai'
// #endif
// #ifndef H5
export const ASR_SERVICE_BASE = 'https://your-server.example.com/gisedzszcj/ai'
// #endif

/**
 * 应用 AI 对话服务配置（幂等，可重复调用）
 * @returns {void}
 */
export function setupAiChat()
{
  AgentSvr.configure({
    serviceBase: resolveAgentServiceBase(),
    fileBase: resolveFileServiceBase(),
    llmUrl: ASR_SERVICE_BASE
  })
  if (typeof uni !== 'undefined' && uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.urls)
  {
    if (!uni.cxapp.Service.urls.WsUploadSvr)
    {
      uni.cxapp.Service.urls.WsUploadSvr = WS_UPLOAD_FALLBACK
    }
  }
}

export default setupAiChat
