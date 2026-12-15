/**
 * RichHtml.js - 富文本（正文 HTML）展示处理工具
 * 功能说明：门户各信息表的 `content` 字段是富文本 HTML，其中的图片/附件地址有三种入库形式：
 *             1) Doc 媒体  ：`media:41`（新版门户编辑器默认，图片上传到 cx_media）
 *             2) FileSys   ：`zgis/FileGetSvr/stream?filename=uploadfile:2026/09/11/x.png&_auth=xxx`（旧数据）
 *             3) 外链      ：`http(s)://...`
 *
 *           ⚠️ 关键坑（本次修复）：服务地址（cxapp 的 Service.server）在 H5 开发环境是**相对值**（'zgis'），
 *           若把 `zgis/DocGetSvr/stream?id=41` 这种相对地址直接塞进 <img src>，浏览器/小程序会相对
 *           **当前页面路径**解析，于是变成：
 *                 /pages/message/zgis/DocGetSvr/stream?id=41
 *           凭空多出一层页面路由（H5 为 /pages/message/，小程序为 pages/message/），图片必然 404。
 *           本文件统一把各类地址规整为可用 URL：
 *             - H5：补根相对 '/'，命中 dev 代理 / 线上同源路径；
 *             - 小程序 / App：由 cxapp 的取流服务（DocGetSvr / FileGetSvr）给出（含服务端绝对地址）；
 *             - 已误带页面路由前缀（/pages/xxx/zgis/...）的地址：剥掉前缀后再规整。
 *
 *           同时为 img / table 注入**内联样式**：uni-app 的 rich-text 节点不支持 class 与 scoped 样式，
 *           只能靠 style 属性（否则正文图片会撑破屏幕、表格错位）。
 *
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method toUsableUrl     - 单值地址规整（剥页面路由前缀 + 补 '/'）
 * @method docStreamUrl    - cx_media 媒体 ID → DocGetSvr 取流地址
 * @method docThumbnailUrl - cx_media 媒体 ID → DocGetSvr 缩略图取流地址
 * @method fileStreamUrl   - FileSys 文件名（uploadfile:...）→ FileGetSvr 取流地址
 * @method resolveMediaUrl - 正文内单个资源地址 → 可用 URL
 * @method portalStaticUrl - 门户 web 本地静态资源（./static/img/...）→ 门户站点绝对地址
 * @method rewriteRichHtml - 富文本 HTML 整体改写（src/href/poster + 内联样式）
 * @method htmlToText      - 富文本退化为纯文本（列表预览 / 兜底）
 * @method hasHtmlTag      - 判断字符串是否含 HTML 标签
 *
 * 修改时间       人员        说明
 * 26-10-15       毛健康      fileStreamUrl 改调底层 FileGetSvr.streamUrl；docStreamUrl 去掉手工拼接兜底
 *                         （改为「底层 urlStream（新版本）→ 底层 Http.urlGet 原语」）；删除本地 serverRoot 兜底拼接
 * 26-11-20       毛健康      正文链接地址保留 tel/mailto/sms 与页内锚点（不再被补成服务相对路径），
 *                         并移除 javascript:、纯 # 等无效 href（配合详情页正文链接点击跳转）
 * 26-11-20       毛健康      新增 portalStaticUrl：门户本地静态图（./static/img/...）按部署形态解析为
 *                         门户站点绝对地址（移动端包内没有这批图）；resolveMediaUrl 命中 static/ 时复用
 */

/** 服务端地址特征段（命中即说明该地址是从服务根开始的，前面的都属误拼） */
const SERVICE_MARKERS = ['zgis/', 'FileGetSvr/', 'DocGetSvr/', 'FileSvr/']

/**
 * 修正底层取流地址在「绝对服务地址」下误加的前导 '/'
 * 形如 /http://host/xxx → http://host/xxx
 * （底层 FileGetSvr.streamUrl / DocGetSvr 系列无条件补前导 '/'，服务根为绝对地址时会拼坏）
 * @param {String} url - 原始地址
 * @returns {String} 修正后的地址
 */
function fixLeadingSlashBeforeScheme(url)
{
  return String(url || '').replace(/^\/(?=[a-z][a-z0-9+.-]*:\/\/)/i, '')
}

/**
 * 取当前登录 token（取流地址靠它鉴权；取不到则不加 _auth）
 * @returns {String} token
 */
function authToken()
{
  const http = uni.cxapp && uni.cxapp.Http
  return (http && typeof http.getToken === 'function') ? (http.getToken() || '') : ''
}

/**
 * 是否已是「服务根相对地址」（zgis/... / FileGetSvr/... 开头）
 * @param {String} s - 已去掉前导 '/' 的地址
 * @returns {Boolean} 是否已是标准服务地址
 */
function startsWithMarker(s)
{
  const low = String(s || '').toLowerCase()
  for (let i = 0; i < SERVICE_MARKERS.length; i++)
  {
    if (low.indexOf(SERVICE_MARKERS[i].toLowerCase()) === 0)
    {
      return true
    }
  }
  return false
}

/**
 * 剥掉误拼进地址里的「页面路由前缀」
 * 形如 pages/message/zgis/... 或 /pages/message/zgis/... → zgis/...
 * （相对地址被浏览器/小程序按当前页面目录解析后，会插入 pages/xxx 段）
 * @param {String} url - 原始地址
 * @returns {String} 去掉页面路由前缀后的地址
 */
function stripPageRoute(url)
{
  let s = String(url || '')
  // 情形一：开头就是 pages/<段...>/ 且紧随其后是服务地址特征段
  s = s.replace(/^\/?pages(?:\/[^/?#]+)*?\/(?=(?:zgis|FileGetSvr|DocGetSvr|FileSvr)\b)/i, '')
  // 已是标准服务地址（zgis/... / FileGetSvr/...）→ 原样返回，避免把服务前缀一起切掉
  const probe = s.replace(/^\/+/, '')
  if (startsWithMarker(probe))
  {
    return s
  }
  // 情形二：前缀里还有页面目录残留（形如 xxx/yyy/zgis/...）→ 从首个特征段截取
  if (probe.indexOf('://') === -1)
  {
    let cut = -1
    for (let i = 0; i < SERVICE_MARKERS.length; i++)
    {
      const at = s.toLowerCase().indexOf(SERVICE_MARKERS[i].toLowerCase())
      if (at > 0 && (cut === -1 || at < cut))
      {
        cut = at
      }
    }
    if (cut > 0)
    {
      s = s.slice(cut)
    }
  }
  return s
}

/**
 * 单值地址规整：绝对地址原样返回，其余剥页面路由前缀并补前导 '/'
 * 原因：<image src> / rich-text 内的 <img src> 会相对当前页面路径解析，
 *       服务端相对地址（zgis/...）必须显式补 '/'（或由 cxapp 给绝对地址）。
 * @param {String} url - 原始地址
 * @returns {String} 可用于图片/节点的地址
 */
export function toUsableUrl(url)
{
  if (!url) return ''
  const raw = String(url).trim()
  if (!raw) return ''
  // 已是绝对地址（http:// https://）、协议相对（//host）、真 data URI、blob 则原样返回
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) || raw.indexOf('//') === 0) return raw
  if (/^blob:/i.test(raw)) return raw
  if (/^data:/i.test(raw) && raw.indexOf(',') > -1) return raw
  const s = stripPageRoute(raw).replace(/^\.\//, '')
  return s.charAt(0) === '/' ? s : '/' + s
}

/**
 * cx_media 媒体 ID → DocGetSvr 取流地址
 * 形如：<server>/DocGetSvr/stream?id=41&_auth=xxx
 * @param {Number|String} id - cx_media 媒体 ID
 * @returns {String} 取流地址，参数非法时返回 ''
 */
export function docStreamUrl(id)
{
  const num = Number(String(id == null ? '' : id).replace(/^media:/i, ''))
  if (!num || isNaN(num)) return ''
  const docGet = uni.cxapp && uni.cxapp.DocGetSvr
  if (!docGet) return ''
  // 底层新版本已提供 urlStream，优先复用
  if (typeof docGet.urlStream === 'function')
  {
    return toUsableUrl(fixLeadingSlashBeforeScheme(docGet.urlStream({ id: num })))
  }
  // 本地 zhpub 版本 DocGetSvr 尚未提供 urlStream：用底层 URL 拼接原语生成同构地址
  const http = uni.cxapp && uni.cxapp.Http
  const base = (typeof docGet.url === 'function') ? docGet.url() : ''
  if (!base || !http || typeof http.urlGet !== 'function') return ''
  const params = { id: num }
  const token = authToken()
  if (token) params._auth = token
  return toUsableUrl(http.urlGet(base, 'stream', params))
}

/**
 * cx_media 媒体 ID → DocGetSvr 缩略图取流地址
 * 形如：<server>/DocGetSvr/streamThumbnail?id=41&width=1080&height=720&_auth=xxx
 * @param {Number|String} id - cx_media 媒体 ID
 * @param {Number} [width=1080] - 缩略图宽度
 * @param {Number} [height=720] - 缩略图高度
 * @returns {String} 缩略图地址，参数非法时返回 ''
 */
export function docThumbnailUrl(id, width, height)
{
  const num = Number(String(id == null ? '' : id).replace(/^media:/i, ''))
  if (!num || isNaN(num)) return ''
  const docGet = uni.cxapp && uni.cxapp.DocGetSvr
  if (!docGet) return ''
  const params = { id: num, width: Number(width) || 1080, height: Number(height) || 720 }
  // 底层新版本已提供 urlStreamThumbnail，优先复用
  if (typeof docGet.urlStreamThumbnail === 'function')
  {
    return toUsableUrl(fixLeadingSlashBeforeScheme(docGet.urlStreamThumbnail(params)))
  }
  // 本地 zhpub 版本 DocGetSvr 尚未提供 urlStreamThumbnail：用底层 URL 拼接原语生成同构地址
  const http = uni.cxapp && uni.cxapp.Http
  const base = (typeof docGet.url === 'function') ? docGet.url() : ''
  if (!base || !http || typeof http.urlGet !== 'function') return ''
  const token = authToken()
  if (token) params._auth = token
  return toUsableUrl(http.urlGet(base, 'streamThumbnail', params))
}

/**
 * FileSys 文件名 → FileGetSvr 取流地址（兼容旧数据的 uploadfile: / root: 等前缀）
 * @param {String} filename - 文件名（如 uploadfile:2026/09/11/x.png）
 * @returns {String} 取流地址，参数非法时返回 ''
 */
export function fileStreamUrl(filename)
{
  const name = String(filename || '').replace(/^\/+/, '').replace(/\/{2,}/g, '/')
  if (!name) return ''
  const fileGet = uni.cxapp && uni.cxapp.FileGetSvr
  if (!fileGet || typeof fileGet.streamUrl !== 'function') return ''
  // 复用底层取流地址（内部即 server + /FileGetSvr/stream?filename=&_auth=）
  return toUsableUrl(fixLeadingSlashBeforeScheme(fileGet.streamUrl({ filename: name })))
}

/**
 * 从取流地址里取媒体 ID（形如 ...?id=41 或 &id=41）
 * @param {String} url - 取流地址
 * @returns {String} 媒体 ID，取不到返回 ''
 */
function mediaIdFromUrl(url)
{
  const m = /[?&]id=(\d+)/i.exec(String(url || ''))
  return m ? m[1] : ''
}

/**
 * 从取流地址里取 FileSys 文件名（形如 ?filename=uploadfile:2026/09/11/x.png）
 * @param {String} url - 取流地址
 * @returns {String} 文件名，取不到返回 ''
 */
function filenameFromUrl(url)
{
  const m = /[?&]filename=([^&]*)/i.exec(String(url || ''))
  if (!m) return ''
  try
  {
    return decodeURIComponent(m[1])
  }
  catch (e)
  {
    return m[1]
  }
}

/**
 * FileSys 5.0 uri（file://doc:/日期/文件名）→ file/api 存图直链
 * 形如：<server>/file/api/thumbnail?uri=file%3A%2F%2Fdoc%3A%2F...&width=&height=&_auth=xxx
 * 说明：门户 web 端新上传的封面/配图统一存 file://doc:/...，移动端没有该文件系统，
 *       必须经服务端 file/api 取流，不能把 file:// 地址直接交给 <image>。
 * @param {String} uri - file://doc:/... 地址
 * @param {Object} [opts] - { thumbnail:false 取原图, width, height }
 * @returns {String} 可用地址；参数不合法时返回 ''
 */
export function fileApiUrl(uri, opts)
{
  const raw = String(uri == null ? '' : uri).trim()
  if (!/^file:\/\//i.test(raw)) return ''
  const server = (uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.server) || ''
  if (!server) return ''
  const useThumb = !(opts && opts.thumbnail === false)
  const params = ['uri=' + encodeURIComponent(raw)]
  if (useThumb)
  {
    params.push('width=' + (Number(opts && opts.width) || 1080))
    params.push('height=' + (Number(opts && opts.height) || 720))
  }
  const token = authToken()
  if (token) params.push('_auth=' + encodeURIComponent(token))
  // 与 DocGetSvr 地址保持一致：相对服务地址必须补前导 '/'，否则会被按当前页面路由解析成 404
  return toUsableUrl(String(server).replace(/\/+$/, '') + '/file/api/' + (useThumb ? 'thumbnail' : 'stream') + '?' + params.join('&'))
}

/**
 * 正文内单个资源地址 → 可给 img/video 使用的 URL
 * 支持：media:id、纯数字（cx_media）、DocGetSvr/FileGetSvr 取流地址（含误带页面路由的）、
 *       uploadfile/ 旧路径、FileSys 前缀（root:/data:/filedata:/temp:/doc:）、外链、data URI
 * @param {String} url - 原始地址
 * @returns {String} 可用地址（无法识别时返回规整后的原地址）
 */
export function resolveMediaUrl(url)
{
  const raw = String(url == null ? '' : url).trim()
  if (!raw) return ''
  // 电话 / 邮件 / 短信协议、页内锚点（含 #/pages 站内路由）→ 原样保留，
  // 不能被补成服务相对地址，否则详情页点击时会跳转失败
  if (/^(tel|mailto|sms):/i.test(raw) || raw.charAt(0) === '#') return raw
  // 真 data URI / blob / 非本服务外链 → 原样
  if (/^blob:/i.test(raw) || (/^data:/i.test(raw) && raw.indexOf(',') > -1)) return raw
  if (/^(https?:)?\/\//i.test(raw)) return raw
  // FileSys 5.0 uri（file://doc:/...）→ 服务端 file/api 取流
  if (/^file:\/\//i.test(raw)) return fileApiUrl(raw)
  const bare = stripPageRoute(raw)
  // media:41 或纯数字 → Doc 取流
  if (/^media:\d+$/i.test(bare) || /^\d+$/.test(bare)) return docStreamUrl(bare)
  // 旧 FileSys 斜杠写法：uploadfile/2026/09/11/x.png
  if (/^uploadfile\//i.test(bare))
  {
    return fileStreamUrl('uploadfile:' + bare.slice('uploadfile/'.length))
  }
  // FileSys 冒号写法：root:/data:/uploadfile:/filedata:/temp:/doc:
  if (/^(root|data|uploadfile|filedata|temp|doc):/i.test(bare))
  {
    return fileStreamUrl(/^root:/i.test(bare) ? bare.slice('root:'.length) : bare)
  }
  // 已是本服务取流地址（可能误带页面路由前缀）→ 规整为可用地址
  // 注意：地址里已带 _auth（数据库里存的老数据）时只修前缀，避免重建后丢掉原鉴权键
  if (/DocGetSvr/i.test(bare))
  {
    const id = mediaIdFromUrl(bare)
    if (id && !/[?&]_auth=/i.test(bare)) return docStreamUrl(id)
    return toUsableUrl(bare)
  }
  if (/FileGetSvr/i.test(bare))
  {
    const name = filenameFromUrl(bare)
    if (name && !/[?&]_auth=/i.test(bare)) return fileStreamUrl(name)
    return toUsableUrl(bare)
  }
  // 门户 web 站点本地静态资源（./static/img/...）→ 门户 nginx 绝对地址（移动端包内没有这批图）
  if (/^\.?\/?static\//i.test(bare)) return portalStaticUrl(bare)
  return toUsableUrl(bare)
}

/**
 * 门户 web 站点静态资源（./static/img/...）→ 绝对地址
 * 移动端包内只有少量门户配图，其余静态图需回到门户站点取；两种部署形态：
 *   ① 门户与接口同前缀：http://host:39091/gisgxdh_h5/zgis → http://host:39091/gisgxdh_h5/static/...
 *   ② 测试环境接口在 18020、门户由 nginx 发布在 80 端口 /gisgxdh：→ http://host/gisgxdh/static/...
 * @param {String} path - 形如 ./static/img/a.png、static/img/a.png、/static/img/a.png
 * @returns {String} 图片地址；非 static 路径返回空串
 */
export function portalStaticUrl(path)
{
  const rel = String(path || '').trim().replace(/^\.\//, '').replace(/^\//, '')
  if (rel.indexOf('static/') !== 0) return ''
  const server = (uni.cxapp && uni.cxapp.Service && uni.cxapp.Service.server) || ''
  // ① 服务地址带发布前缀（/gisgxdh_h5/zgis）→ 静态资源仍在同一前缀下
  const prefixed = /^(https?:\/\/[^/]+)\/([^/]+)\/zgis\/?$/i.exec(server)
  if (prefixed) return prefixed[1] + '/' + prefixed[2] + '/' + rel
  // ② 服务地址只有 /zgis → 门户在 nginx 80 端口的 /gisgxdh 下（取协议 + 主机名，丢掉接口端口）
  const origin = /^(https?:\/\/[^/:]+)/i.exec(server)
  if (origin) return origin[1] + '/gisgxdh/' + rel
  // ③ H5 开发/同源部署：走同源 /gisgxdh/ 前缀（开发服务器已在 vite.config.ts 里代理到门户主机）
  return '/gisgxdh/' + rel
}

/**
 * 富文本 HTML 展示前处理
 * 1) 改写 src/href/poster 为可用地址（解决页面路由前缀导致的图片 404）
 * 2) 给 img/table/td 注入内联样式（rich-text 节点不支持 class）
 * @param {String} html - 原始富文本 HTML
 * @returns {String} 可交给 rich-text 渲染的 HTML
 */
export function rewriteRichHtml(html)
{
  const src = String(html || '')
  if (!src) return ''
  return src
    .replace(/\b(src|href|poster)\s*=\s*(["'])([^"']*)\2/gi, function (all, attr, quote, url)
    {
      // 无效链接（javascript: / 纯 #）直接去掉该属性，避免点击后跳到错误地址
      if (attr.toLowerCase() === 'href' && (/^javascript:/i.test(url.trim()) || url.trim() === '#'))
      {
        return ''
      }
      const next = resolveMediaUrl(url)
      return attr + '=' + quote + (next || url) + quote
    })
    .replace(/<img\b([^>]*)>/gi, function (all, attrs)
    {
      const rest = attrs.replace(/\sstyle\s*=\s*(["'])[^"']*\1/gi, '').replace(/\/\s*$/, '')
      return '<img' + rest + ' style="max-width:100%;height:auto;display:block;margin:8px 0;">'
    })
    .replace(/<table\b([^>]*)>/gi, function (all, attrs)
    {
      const rest = attrs.replace(/\sstyle\s*=\s*(["'])[^"']*\1/gi, '').replace(/\/\s*$/, '')
      return '<table' + rest + ' style="width:100%;max-width:100%;border-collapse:collapse;font-size:13px;">'
    })
    .replace(/<(td|th)\b([^>]*)>/gi, function (all, tag, attrs)
    {
      const rest = attrs.replace(/\sstyle\s*=\s*(["'])[^"']*\1/gi, '').replace(/\/\s*$/, '')
      return '<' + tag + rest + ' style="border:1px solid #e9eef5;padding:4px 5px;word-break:break-all;">'
    })
}

/**
 * 富文本 → 纯文本（列表预览、无 HTML 渲染环境兜底）
 * @param {String} html - 原始内容
 * @returns {String} 纯文本
 */
export function htmlToText(html)
{
  if (!html) return ''
  return String(html)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr|table)>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * 判断内容是否包含 HTML 标签（决定走 rich-text 还是纯文本）
 * @param {String} v - 内容
 * @returns {Boolean} 是否含标签
 */
export function hasHtmlTag(v)
{
  return /<[a-z][^>]*>/i.test(String(v || ''))
}
