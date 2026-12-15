/**
 * 全局请求 Loading 拦截器
 *
 * 功能说明：替代 zhpub 底层 LoadingInterceptor.start()，在保留常规业务请求“正在加载”提示的
 *           同时，自动跳过分块流式请求（enableChunked: true）与 AI 对话长连接/状态轮询接口
 *           （api_agent/stream_status、api_agent/stream_events 等），并使用引用计数管理
 *           并发请求，避免 App 端因长连接永不 complete 而把全局 Loading 永远锁死在屏幕上。
 * 研发时间：2026/12/10
 * 研发人员：毛健康
 *
 * 修改记录：
 * 2026/12/10     毛健康      初始创建，修复 App 端 AI 对话常驻 SSE 流导致 Loading 无法关闭的问题
 */

const SILENT_URL_RE = /\/(?:api_agent\/stream_(?:status|events)|api_session\/get_status|api_agent\/stop_task)\b/i

let started = false
let activeRequests = new WeakSet()
let pendingCount = 0

/**
 * 判断本次 uni.request 是否应跳过全局 Loading 遮罩
 * @param {Object} args - uni.request 请求参数
 * @returns {Boolean} 是否跳过 Loading
 */
function shouldSkipLoading(args)
{
  if (!args)
  {
    return true
  }
  if (args.enableChunked === true || args.hideLoading === true || args.silent === true)
  {
    return true
  }
  if (args.header && (args.header['X-Hide-Loading'] || args.header['x-hide-loading']))
  {
    return true
  }
  return typeof args.url === 'string' && SILENT_URL_RE.test(args.url)
}

/**
 * 启动全局请求与返回导航 Loading 拦截器（幂等，只注册一次）
 * @returns {void}
 */
export function startLoadingInterceptor()
{
  if (started)
  {
    return
  }
  started = true

  uni.addInterceptor('request',
  {
    invoke(args)
    {
      if (shouldSkipLoading(args))
      {
        return
      }
      if (!activeRequests.has(args))
      {
        activeRequests.add(args)
        pendingCount += 1
        if (pendingCount === 1)
        {
          uni.showLoading({ title: '正在加载' })
        }
      }
    },
    complete(res, args)
    {
      if (args)
      {
        if (!activeRequests.has(args))
        {
          return
        }
        activeRequests.delete(args)
      }
      else if (pendingCount <= 0)
      {
        return
      }
      pendingCount = Math.max(0, pendingCount - 1)
      if (pendingCount === 0)
      {
        uni.hideLoading()
      }
    }
  })

  uni.addInterceptor('navigateBack',
  {
    invoke()
    {
      activeRequests = new WeakSet()
      pendingCount = 0
      uni.hideLoading()
      return true
    },
    fail(e)
    {
      console.error('拦截器添校验失败：', e)
    }
  })
}

export default startLoadingInterceptor
