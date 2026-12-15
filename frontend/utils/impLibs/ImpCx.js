// #ifdef APP-PLUS || H5
import zbcx_cx from 'zbcx_cx'
uni.cx = zbcx_cx
// #endif

import zhpub from 'zhpub'
uni.cxapp = zhpub.ZPub

// import CxDialogUtil from 'zhpub_com/ui/zpub_ui/libs/dialog/CxDialogUtil.js'
// uni.cxapp.CxDialogUtil = CxDialogUtil

import Global from '../../helper/Global.js'
import '../permission.js'

/**
 * 把全局对象挂到 uni.$g，并保留此前已挂载的 api 方法。
 *
 * 背景：各 http 模块（src/http/*.js）在模块顶层执行 `Object.assign(uni.$g.api, …)` 注册接口。
 * 小程序 / H5 端页面按需加载，执行时 uni.$g 已就绪；但 App 端是单文件打包（app-service.js），
 * 页面与 http 模块的初始化可能早于本文件的赋值 —— 此时 uni.$g 尚未存在，http 模块会
 * 自行建出临时对象（uni.$g = uni.$g || {}）并把方法挂到 uni.$g.api 上；
 * 本文件随后直接 `uni.$g = Global` 会把那个临时对象整个丢弃，表现为
 *     TypeError: uni.$g.api.getXxx is not a function
 * 故覆盖前先把临时 api 上的方法并回 Global.api（Api 是 class，Object.assign 挂静态方法）。
 */
const earlyApi = uni.$g && uni.$g.api && uni.$g.api !== Global.api ? uni.$g.api : null
uni.$g = Global
if (earlyApi) Object.assign(Global.api, earlyApi)

import '../permission.js'
// import VConsole from 'vconsole'
// import initData from '@/static/init.json'

/**
 * 注入 zbcx / zhpub 底层能力与全局工具到 uni 命名空间
 * @param {Object} vueApi - Vue 应用实例
 * @param {Object} i18nInst - 国际化实例（当前未使用，保留占位）
 * @returns {Promise<void>}
 */
export async function impCx(vueApi, i18nInst)
{
  // const vConsole = new VConsole()
  // window.param = {"Authorization":"97c01813-a676-4fb2-b636-60fb0c8c6e03","user":{"id":37,"glid":null,"creator":null,"no":"2001","name":"ceshi 01","email":"zhengchaojun@whzbcx.com","cell":"15771040695","jjlxr":null,"jjlxdh":null,"state":null,"address":null,"gender":null,"orgid":1,"org":"武汉智博创享"}}
  // uni.cxapp.InitSvrMethod.setInitSvr(initData)

  // uni.$g.init(window.param)
}
