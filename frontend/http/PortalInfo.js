/**
 * PortalInfo.js - 公共信息（消息中心）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「公共信息」页提供门户信息的真实数据，**分类完全由数据库配置驱动**。
 *
 * 一、一级分类（信息查询）
 *   来源：`cx_func`（99/10 功能表）中 `sys = 14（门户）` 且 `grp = 'navInfoQuery'` 的记录，按 `disporder` 排序。
 *   与 web 端顶部「信息查询」下拉完全一致：新闻中心 / 政务公告 / 海域挂牌 / 养殖标准 / 气象预警。
 *   每个菜单项通过 `params`（JSON）声明其数据来源，形如 {"major":101,"minor":1,"layout":"media"}；
 *   未配置 params 时回退到本文件 PLUGIN_FALLBACK 的约定映射。
 *   → 新增/调整分类只需在 cx_func 增删改一行，无需改前端代码。
 *
 * 二、二级分类（仅新闻中心）
 *   来源：`cx_fldvalue`（99/6 字段值表）中 `tabname='port_news'` 且 `colname='news_category'` 的字典项，
 *   按 `disporder` 排序 → 新闻中心内按「新闻分类」再过滤。
 *
 * 三、数据实体（_major=101 门户）
 *   NewsCenter      新闻中心 → port_news          (101/1)
 *   GovAnnouncement 政务公告 → port_announcement  (101/2)
 *   MarinePlate     海域挂牌 → port_sea_listing   (101/3)
 *   BreedingStd     养殖标准 → port_tech_standard (101/4)
 *   WeatherAlarm    气象预警 → port_weather_alert (101/5)
 *
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getPublicInfoCategories - 异步取得信息查询分类（含各自列表与二级分类）
 * @method getPublicInfoDetail     - 按分类标识 + id 异步查询单条详情（有浏览数列的分类会把浏览数 +1）
 * @method markPortalRead          - 标记单条已读（本地 storage）
 * @method markPortalAllRead       - 标记某分类全部已读（本地 storage）
 *
 * 注：方法名统一加 Portal 前缀，避免与其他模块的同名方法在 uni.$g.api 上互相覆盖。
 *
 * 修改时间       人员        说明
 * 2026/10/12     毛健康      初始创建：分类/列表/详情全部由 cx_func、cx_fldvalue 配置驱动
 * 2026/10/12     毛健康      详情补 contentHtml（保留富文本原始 HTML，供详情页 rich-text 渲染，
 *                         content 仍为去标签纯文本用于列表摘要与搜索）；
 *                         海域挂牌补齐详情卡片字段（海域编号/挂牌日期/报名截止/浏览/保证金/挂牌期限/使用年限/海域位置）；
 *                         媒体地址统一改走 utils/RichHtml.js（修复正文图片被拼上页面路由前缀导致的 404）
 * 2026/10/13     毛健康      新闻封面补两条解析路径（详情页封面图不显示）：
 *                         ① 门户 web 端本地静态配图（./static/img/ui/news-policy/*.svg，480×320）
 *                         已随移动端打包到 src/static/img/ui/news-policy/，按白名单映射为工程内地址；
 *                         ② cover_image 取不到时，退回「正文 HTML 首图」当封面（门户新版编辑器只把
 *                         配图写进 content 的情况）。
 * 2026/10/20     毛健康      「查看即计数」：查询详情时把 view_count +1 并落库，返回的 viewCount 为自增后的值。
 *                         覆盖有该列的分类：新闻中心(port_news)、政务公告(port_announcement)、
 *                         海域挂牌(port_sea_listing)、养殖标准(port_tech_standard)；
 *                         气象预警(port_weather_alert) 库中无 view_count，不参与。
 * 2026/11/20     毛健康      列表封面不显示：新上传的封面/配图存 file://doc:/...（FileSys 5.0 uri），
 *                         cover_image 增加该格式识别，统一走服务端 file/api 取流解析；
 *                         海域挂牌列表改用左图右文卡片，设计稿无封面图 → 补随包内置默认海域封面
 *                         （SEA_DEFAULT_COVER，数据配置的是移动端没有的 web 本地图时同样走默认图）；
 *                         新闻中心无 cover_image 且正文无图时，改用随包内置默认封面（NEWS_DEFAULT_COVER）；
 *                         门户本地静态封面（如海域挂牌的 ./static/img/ui/banner/bnner1.png）不再一律回退默认图，
 *                         改走 RichHtml.portalStaticUrl 指向门户站点取图
 */

import { toUsableUrl, resolveMediaUrl, htmlToText, docThumbnailUrl, portalStaticUrl } from '../utils/RichHtml.js'

const MAJOR_PORTAL = 101       // 门户/公共信息主类型
const MAJOR_SYS = 99           // 系统主类型
const MINOR_FUNC = 10          // 功能表 cx_func

/** 门户子系统号（cx_func.sys） */
const PORTAL_SYS = 14
/** 一级菜单分组名（cx_func.grp）——信息查询 */
const MENU_GROUP = 'navInfoQuery'

/** 已读状态本地存储键（数据库无已读字段，已读按本机保存） */
const READ_KEY = '_portal_read'

/** 新闻中心二级分类的来源表与字段 */
const NEWS_TAB = 'port_news'
const NEWS_CAT_COL = 'news_category'

/**
 * 插件 → 实体 的兜底映射（cx_func.params 未配置时使用）
 * 一旦在 cx_func.params 配置了 {"major":..,"minor":..,"layout":..}，则以数据库配置为准
 */
const PLUGIN_FALLBACK =
{
  NewsCenter: { minor: 1, layout: 'media' },
  GovAnnouncement: { minor: 2, layout: 'text' },
  MarinePlate: { minor: 3, layout: 'media' },
  BreedingStd: { minor: 4, layout: 'dot' },
  WeatherAlarm: { minor: 5, layout: 'text' }
}

/** 插件 → 分类标签配色（纯展示用） */
const PLUGIN_CLS =
{
  NewsCenter: 'teal',
  GovAnnouncement: 'blue',
  MarinePlate: 'teal',
  BreedingStd: 'org',
  WeatherAlarm: 'org'
}

/** 行业资讯封面兜底渐变 */
const NEWS_COVER_GRADS = [
  'linear-gradient(135deg, #53A1FF 0%, #0E5BB8 100%)',
  'linear-gradient(135deg, #30B87A 0%, #137E54 100%)',
  'linear-gradient(135deg, #F5A623 0%, #C46A00 100%)',
  'linear-gradient(135deg, #8E7CFF 0%, #4A34C8 100%)'
]

/** 新闻中心默认封面：数据未配置 cover_image、正文也没有图片时展示 */
const NEWS_DEFAULT_COVER = 'static/img/ui/news-default.png'

/** 海域挂牌默认封面：门户通用海域图压缩后随包内置，数据未配置 cover_image（或配置的是移动端没有的 web 本地图）时使用 */
const SEA_DEFAULT_COVER = 'static/img/ui/banner/sea-cover.jpg'

/**
 * 已随移动端打包的门户本地配图目录（工程内路径，来自门户 web 端 public/static 的拷贝）
 * 只有命中这些前缀的 `./static/...` 封面才映射为工程内地址，其余（如 supply-info 商品图）
 * 移动端没有对应资源，仍返回空串走渐变兜底，避免出现裂图
 */
const LOCAL_ASSET_DIRS = ['static/img/ui/news-policy/']

/* 富文本/媒体地址处理：统一走 utils/RichHtml.js（含「剥页面路由前缀 + 补 '/'」修复；
   DocGetSvr 取流/缩略图地址拼接也统一由 RichHtml 的 docStreamUrl / docThumbnailUrl 维护） */

/**
 * 封面/配图地址解析（cx_media 媒体 ID / 已入库的取流地址 / 工程内静态图 → 可用 URL）
 * 说明：历史数据里 cover_image 存在 `./static/img/...` 这类门户 web 端本地路径，
 *       其中「已随移动端打包」的目录（见 LOCAL_ASSET_DIRS）映射为工程内地址，
 *       其余（如 supply-info 商品图）移动端无对应资源，返回空串交由页面用渐变兜底。
 * @param {*} v - cover_image 字段值
 * @returns {String} 图片地址；无法解析时返回 ''
 */
function coverUrl(v)
{
  const val = (v === null || v === undefined) ? '' : String(v).trim()
  if (!val) return ''
  if (/^media:\d+$/i.test(val) || /^\d+$/.test(val)) return docThumbnailUrl(Number(val.replace(/^media:/i, '')))
  if (/^file:\/\/|DocGetSvr|FileGetSvr|^uploadfile[:\/]|^(root|data|filedata|temp|doc):/i.test(val)) return resolveMediaUrl(val)
  // 门户 web 端本地静态配图：
  // ① 已随移动端打包的目录（news-policy）→ 工程内地址；
  // ② 其余（如 banner 海域图）移动端没有打包 → 回到门户站点静态地址
  const rel = val.replace(/^\.?\//, '')
  for (let i = 0; i < LOCAL_ASSET_DIRS.length; i++)
  {
    if (rel.indexOf(LOCAL_ASSET_DIRS[i]) === 0)
    {
      return toUsableUrl(rel)
    }
  }
  if (/^static\//i.test(rel))
  {
    return portalStaticUrl(rel)
  }
  return ''
}

/**
 * 取正文富文本 HTML 里的首个 <img src> 并规整为可用地址
 * 用途：门户新版编辑器可能只把配图写进 content（cover_image 为空），此时用正文首图当封面
 * @param {String} html - 正文 HTML
 * @returns {String} 可用图片地址；没有图片时返回 ''
 */
function firstImageUrl(html)
{
  const m = /<img\b[^>]*\bsrc\s*=\s*(["'])([^"']+)\1/i.exec(String(html || ''))
  return m ? resolveMediaUrl(m[2]) : ''
}

/**
 * 新闻封面地址：cover_image（cx_media 媒体 ID / 取流地址 / 已打包的本地配图）→ 缩略图流或工程内地址；
 * 都取不到时退回正文 HTML 首图；仍为空则返回空串交由页面用渐变兜底
 * @param {*} v - port_news.cover_image
 * @param {String} [content] - port_news.content（富文本 HTML，兜底取首图）
 * @returns {String} 封面图片地址
 */
function newsCoverUrl(v, content)
{
  const direct = coverUrl(v)
  if (direct) return direct
  return firstImageUrl(content)
}

/** 挂牌状态字典（port_sea_listing.listing_status） */
const LISTING_STATUS = { 0: '待挂牌', 1: '挂牌中', 2: '已成交', 3: '已流拍', 4: '已撤销' }
const LISTING_STATUS_TAG = { 0: 'gray', 1: 'blue', 2: 'green', 3: 'gray', 4: 'gray' }

/** 预警级别字典（port_weather_alert.alert_level）→ 标签配色 / 中文 */
const ALERT_LEVEL_TAG = { red: 'red', orange: 'org', yellow: 'org', blue: 'blue' }
const ALERT_LEVEL_TEXT = { red: '红色预警', orange: '橙色预警', yellow: '黄色预警', blue: '蓝色预警' }

/**
 * 各分类的数据查询条件与排序（按插件名索引），只取对公众可见的数据
 *
 * ⚠️ 操作符必须使用 zhpub `SqlExp` 支持的写法，否则会被序列化成 oper=0，服务端返回 errParam：
 *    支持：'='(1) '!='(2) '>'(3) '>='(4) '<'(5) '<='(6) 'LIKE'(7) 'IS NULL'(8) 'IS NOT NULL'(9) 'IN'(10)
 *    不支持：'<>'、'NOT LIKE'、'not in' 等 —— 会落到 default 分支变成 0
 */
const PLUGIN_QUERY =
{
  NewsCenter: { args: [['publish_status', '=', 2, 'and']], orderby: 'is_top DESC, publish_time DESC' },
  GovAnnouncement: { args: [['announcement_status', '=', 2, 'and']], orderby: 'is_top DESC, publish_time DESC' },
  MarinePlate: { args: [['review_status', '=', 1, 'and']], orderby: 'listing_start_date DESC, id DESC' },
  BreedingStd: { args: [['publish_status', '=', 2, 'and']], orderby: 'publish_date DESC, id DESC' },
  // alert_status：0 草稿 / 1 生效中 / 2 已解除 / 3 已过期 → > 0 即排除草稿
  WeatherAlarm: { args: [['alert_status', '>', 0, 'and']], orderby: 'issue_time DESC, id DESC' }
}

/**
 * 将服务返回结果规范化成数组
 * @param {Object|Array} ret - 服务返回数据
 * @returns {Array} 数组
 */
function toList(ret)
{
  return Array.isArray(ret) ? ret : ((ret && ret.data) || [])
}

/**
 * 时间格式化：输出 YYYY-MM-DD
 * @param {Date|String} v - 时间值
 * @returns {String} 日期字符串
 */
function fmtDate(v)
{
  if (!v) return ''
  const d = v instanceof Date ? v : new Date(v)
  if (isNaN(d.getTime())) return String(v).slice(0, 10)
  const p = function (n) { return ('0' + n).slice(-2) }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

/**
 * 时间格式化：输出 YYYY-MM-DD HH:mm
 * @param {Date|String} v - 时间值
 * @returns {String} 日期时间字符串
 */
function fmtTime(v)
{
  if (!v) return ''
  const d = v instanceof Date ? v : new Date(v)
  if (isNaN(d.getTime())) return String(v)
  const p = function (n) { return ('0' + n).slice(-2) }
  return fmtDate(d) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}

/**
 * 数字文本：去掉无意义的小数尾零（180.00 → 180，18.20 → 18.2）
 * @param {*} v - 数值
 * @returns {String} 展示文本；空值返回 ''
 */
function numText(v)
{
  if (v === null || v === undefined || v === '') return ''
  const n = Number(v)
  if (isNaN(n)) return String(v)
  return String(parseFloat(n.toFixed(6)))
}

/**
 * 富文本 → 纯文本（列表摘要/搜索/无 HTML 渲染环境兜底）
 * 实现统一在 utils/RichHtml.js（htmlToText）
 * @param {String} v - 原始内容
 * @returns {String} 去标签后的文本
 */
function plainText(v)
{
  return htmlToText(v)
}

/**
 * 列表项文本归一化（body / content 去 HTML 标签；contentHtml 保留原始富文本供详情页渲染）
 * @param {Object} o - 列表项
 * @returns {Object} 归一化后的列表项
 */
function normalizeItem(o)
{
  if (o)
  {
    o.contentHtml = o.contentHtml || o.content || ''
    o.body = plainText(o.body)
    o.content = plainText(o.content)
  }
  return o
}

/**
 * 读取本地已读集合
 * @returns {Array<String>} 已读键数组（形如 NewsCenter:1）
 */
function getReadIds()
{
  try
  {
    return uni.getStorageSync(READ_KEY) || []
  }
  catch (e)
  {
    return []
  }
}

/**
 * 写入本地已读集合
 * @param {Array<String>} ids - 已读键数组
 */
function saveReadIds(ids)
{
  try
  {
    uni.setStorageSync(READ_KEY, ids)
  }
  catch (e)
  {
    console.error('保存已读状态失败:', e)
  }
}

/**
 * 解析 cx_func.params，得到该菜单项的数据来源配置
 * @param {Object} item - cx_func 行（含 plugin / params）
 * @returns {Object} { major, minor, layout }
 */
function resolveEntity(item)
{
  const fb = PLUGIN_FALLBACK[item.plugin] || {}
  let cfg = {}
  if (item.params)
  {
    try
    {
      cfg = typeof item.params === 'string' ? JSON.parse(item.params) : item.params
    }
    catch (e)
    {
      console.error('解析 cx_func.params 失败:', item.plugin, e)
      cfg = {}
    }
  }
  return {
    major: cfg.major || MAJOR_PORTAL,
    minor: cfg.minor != null ? cfg.minor : fb.minor,
    layout: cfg.layout || fb.layout || 'text'
  }
}

/**
 * 读取「信息查询」一级分类配置（真实来源：cx_func 99/10）
 * @returns {Promise<Array>} 菜单项数组（name/plugin/disporder + 解析后的实体配置）
 */
function getPortalMenu()
{
  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_FUNC, {
    args: [['sys', '=', PORTAL_SYS, 'and'], ['grp', '=', MENU_GROUP, 'and']],
    orderby: 'disporder ASC'
  })
    .then(toList)
    .then(function (rows)
    {
      return rows
        .filter(function (r) { return !!r.plugin })
        .map(function (r)
        {
          const ent = resolveEntity(r)
          return {
            name: r.namec || r.name,
            plugin: r.plugin,
            disporder: r.disporder,
            major: ent.major,
            minor: ent.minor,
            layout: ent.layout
          }
        })
        .filter(function (r) { return r.minor != null })
    })
}

/**
 * 读取新闻分类字典（真实来源：cx_fldvalue 99/6）
 * @returns {Promise<Array<String>>} 新闻分类文本数组（按 disporder）
 */
function getNewsSubCategories()
{
  // 字典由登录后的 init 一次性载入，直接读 fldvalue 管理器缓存，不再单独查 cx_fldvalue
  return Promise.resolve(uni.cxapp.fldvalue.queryFldValueList(NEWS_TAB, NEWS_CAT_COL, true) || [])
    .then(function (rows)
    {
      return rows
        .map(function (r) { return r.dispc || r.dbvalue || '' })
        .filter(function (v) { return !!v })
    })
    .catch(function (e)
    {
      console.error('读取新闻分类字典失败:', e)
      return []
    })
}

/**
 * 新闻资讯行 → 列表项
 * @param {Object} r - port_news 行
 * @param {Number} idx - 序号（取封面兜底渐变色）
 * @param {String} plugin - 分类标识
 * @returns {Object} 列表项
 */
function mapNews(r, idx, plugin)
{
  return {
    type: plugin,
    id: r.id,
    t: r.title || '',
    d: fmtDate(r.publish_time),
    hot: (r.is_top || r.is_recommend) ? 1 : 0,
    src: r.publish_unit || '',
    body: r.summary || '',
    content: r.content || '',
    contentHtml: r.content || '',
    category: r.news_category || '',
    viewCount: r.view_count == null ? 0 : r.view_count,
    coverImage: newsCoverUrl(r.cover_image, r.content) || toUsableUrl(NEWS_DEFAULT_COVER),
    coverTitle: r.news_category || '新闻中心',
    coverSub: '阅读 ' + (r.view_count == null ? 0 : r.view_count),
    coverBg: NEWS_COVER_GRADS[idx % NEWS_COVER_GRADS.length]
  }
}

/**
 * 政务公告行 → 列表项
 */
function mapAnnouncement(r, idx, plugin)
{
  return {
    type: plugin,
    id: r.id,
    t: r.title || '',
    d: fmtDate(r.publish_time),
    hot: (r.is_top || r.is_recommend || r.is_urgent) ? 1 : 0,
    src: r.publish_unit || '',
    body: r.summary || '',
    content: r.content || '',
    contentHtml: r.content || '',
    docNo: r.doc_no || '',
    category: r.announcement_type || '',
    viewCount: r.view_count == null ? 0 : r.view_count
  }
}

/**
 * 海域挂牌行 → 列表项 / 详情对象
 * 详情字段对齐门户 web 端「海域挂牌详情」卡片：
 *   海域编号 listing_code / 挂牌日期 listing_start_date / 报名截止 listing_end_date / 浏览 view_count
 *   所在区域 region / 用途 usage_type / 面积 area_mu / 挂牌价 listing_price+price_unit
 *   保证金 deposit / 挂牌期限 起止日期 / 使用年限 usage_years / 海域位置 sea_location
 * @param {Object} r - port_sea_listing 行
 * @param {Number} idx - 序号
 * @param {String} plugin - 分类标识
 * @returns {Object} 列表项/详情对象
 */
function mapSeaListing(r, idx, plugin)
{
  const st = r.listing_status
  const start = fmtDate(r.listing_start_date)
  const end = fmtDate(r.listing_end_date)
  const area = numText(r.area_mu)
  const price = numText(r.listing_price)
  const deposit = numText(r.deposit)
  const years = numText(r.usage_years)
  const unit = r.price_unit || '万元/年'
  const statusText = LISTING_STATUS[st] || ''
  return {
    type: plugin,
    id: r.id,
    t: r.listing_name || '',
    d: start,
    hot: 0,
    src: r.region || '',
    body: r.description || '',
    content: r.content || '',
    contentHtml: r.content || '',
    docNo: r.listing_code || '',
    category: r.usage_type || '',
    // —— 列表封面（海域挂牌改为左图右文卡片；数据无封面时用随包内置的海域图） ——
    coverImage: coverUrl(r.cover_image) || toUsableUrl(SEA_DEFAULT_COVER),
    coverTitle: r.usage_type || '海域挂牌',
    coverSub: statusText,
    coverBg: NEWS_COVER_GRADS[idx % NEWS_COVER_GRADS.length],
    // —— 详情卡片专用字段 ——
    codeText: r.listing_code || '',
    listingDate: start,
    deadline: end,
    periodText: (start && end) ? (start + ' 至 ' + end) : (start || end),
    viewCount: r.view_count == null ? 0 : r.view_count,
    regionText2: r.region || '',
    useTypeText: r.usage_type || '',
    areaText: area ? (area + ' 亩') : '',
    priceText: price ? (price + ' ' + unit) : '',
    depositText: deposit ? (deposit + ' 万元') : '',
    usageYearsText: years ? (years + ' 年') : '',
    seaLocation: r.sea_location || '',
    tags: [r.usage_type, r.region].filter(function (v) { return !!v }),
    // —— 列表卡片字段 ——
    statusText: statusText,
    statusTag: LISTING_STATUS_TAG[st] || 'gray'
  }
}

/**
 * 养殖标准行 → 列表项
 */
function mapTechStandard(r, idx, plugin)
{
  return {
    type: plugin,
    id: r.id,
    t: r.standard_name || '',
    d: fmtDate(r.publish_date),
    hot: 0,
    src: r.issuing_org || '',
    body: r.summary || '',
    content: r.content || '',
    contentHtml: r.content || '',
    docNo: r.standard_no || '',
    category: r.standard_category || '',
    viewCount: r.view_count == null ? 0 : r.view_count,
    mandatoryText: r.is_mandatory ? '强制' : '推荐',
    mandatoryTag: r.is_mandatory ? 'red' : 'gray'
  }
}

/**
 * 气象预警行 → 列表项
 */
function mapWeatherAlert(r, idx, plugin)
{
  const lv = r.alert_level || ''
  return {
    type: plugin,
    id: r.id,
    t: r.title || '',
    d: fmtTime(r.issue_time),
    hot: (lv === 'red' || lv === 'orange') ? 1 : 0,
    src: r.issuing_org || '',
    body: r.alert_content || '',
    content: r.content || '',
    contentHtml: r.content || '',
    docNo: r.alert_no || '',
    category: lv,
    categoryText: ALERT_LEVEL_TEXT[lv] || lv,
    categoryTag: ALERT_LEVEL_TAG[lv] || 'gray',
    regionText: r.alert_region || ''
  }
}

/** 插件 → 行映射函数 */
const PLUGIN_MAPPER =
{
  NewsCenter: mapNews,
  GovAnnouncement: mapAnnouncement,
  MarinePlate: mapSeaListing,
  BreedingStd: mapTechStandard,
  WeatherAlarm: mapWeatherAlert
}

/**
 * 支持「查看即计数」的分类 → 阅读数列（库中无该列的分类不参与计数）
 * 已核对库表：port_news / port_announcement / port_sea_listing / port_tech_standard 均有 view_count；
 * port_weather_alert（气象预警）没有该列，故不登记。
 */
const VIEW_COUNT_COL =
{
  NewsCenter: 'view_count',
  GovAnnouncement: 'view_count',
  MarinePlate: 'view_count',
  BreedingStd: 'view_count'
}

/**
 * 按配置查询某分类的数据列表
 * @param {Object} menu - 菜单项（plugin/major/minor）
 * @returns {Promise<Array>} 列表项数组
 */
function queryCategoryList(menu)
{
  const q = PLUGIN_QUERY[menu.plugin] || { args: [['id', '>', 0, 'and']], orderby: 'id DESC' }
  const mapper = PLUGIN_MAPPER[menu.plugin]
  return uni.cxapp.DataSvr.query(menu.major, menu.minor, {
    args: q.args,
    orderby: q.orderby
  })
    .then(toList)
    .then(function (rows)
    {
      if (!mapper)
      {
        return rows.map(function (r)
        {
          return normalizeItem({ type: menu.plugin, id: r.id, t: r.title || r.name || '', d: '', hot: 0, src: '', body: '', content: '' })
        })
      }
      return rows.map(function (r, i) { return normalizeItem(mapper(r, i, menu.plugin)) })
    })
}

/**
 * 异步取得「信息查询」分类（含各自列表与二级分类）
 * 分类来自 cx_func 配置；新闻中心的二级分类来自 cx_fldvalue 字典。
 * 注意：单个分类查询失败不会 reject 整体，只把该分类标记为 error 并返回空列表，
 *       避免一个分类的参数问题导致整个页面空白。
 * @returns {Promise<Array>} 分类数组（type/name/cls/layout/list/subCats/error/emptyTxt/emptySub）
 */
function getPublicInfoCategories()
{
  const readIds = getReadIds()

  return Promise.all([getPortalMenu(), getNewsSubCategories()]).then(function (res)
  {
    const menus = res[0]
    const newsSubCats = res[1]

    const jobs = menus.map(function (menu)
    {
      return queryCategoryList(menu)
        .catch(function (e)
        {
          console.error('分类数据加载失败:', menu.plugin, e)
          return null
        })
        .then(function (list)
        {
          const failed = list === null
          const rows = failed ? [] : list
          rows.forEach(function (r)
          {
            r.read = readIds.indexOf(r.type + ':' + r.id) > -1 ? 1 : 0
          })
          return {
            type: menu.plugin,
            name: menu.name,
            cls: PLUGIN_CLS[menu.plugin] || 'blue',
            // 海域挂牌：设计稿无封面，改左图右文卡片并补默认封面（页面按 MarinePlate 渲染成上图下文），其余分类仍按 cx_func 配置
            layout: menu.plugin === 'MarinePlate' ? 'media' : menu.layout,
            list: rows,
            // 新闻中心：按 news_category 二级分类（来自 cx_fldvalue 字典）
            subCats: menu.plugin === 'NewsCenter' ? newsSubCats : [],
            error: failed,
            emptyTxt: failed ? menu.name + '加载失败' : '暂无' + menu.name,
            emptySub: failed ? '请稍后重试或检查该分类的数据配置' : '相关' + menu.name + '将展示在此'
          }
        })
    })

    return Promise.all(jobs)
  })
}

/**
 * 阅读次数 +1（查看详情即计数，写回真实实体表）
 *
 * 说明：
 *   1. 服务端 DataSvr 只支持「按列赋值」，没有自增表达式 ⇒ 只能「取当前值 → 写当前值+1」；
 *      单条新闻的并发冲突概率极低，且计数属弱一致场景，不额外加锁。
 *   2. 计数失败（无权限 / 网络异常）只打日志，不影响详情展示 —— 返回原始行。
 *   3. 只有 VIEW_COUNT_COL 中登记的分类才计数，其余分类原样返回。
 * @param {Object} menu - 菜单项（major/minor/plugin）
 * @param {Object} row - 详情原始行（含 id 与阅读数列）
 * @returns {Promise<Object>} 处理后的行（计数成功时阅读数已改为新值）
 */
function bumpViewCount(menu, row)
{
  const col = VIEW_COUNT_COL[menu.plugin]
  if (!col || !row || row.id === null || row.id === undefined)
  {
    return Promise.resolve(row)
  }

  const next = (Number(row[col]) || 0) + 1
  const att = { id: row.id }
  att[col] = next

  return uni.cxapp.DataSvr.update(menu.major, menu.minor, att, col, 1)
    .then(function ()
    {
      row[col] = next
      return row
    })
    .catch(function (e)
    {
      console.error('阅读次数更新失败:', menu.plugin, row.id, e)
      return row
    })
}

/**
 * 按分类标识 + id 异步查询单条详情
 * 注：查询成功后会对登记了阅读数列的分类执行「查看即计数」（见 bumpViewCount），
 *     因此返回对象的 viewCount 是自增后的值。
 * @param {String} type - 分类标识（插件名，如 NewsCenter）
 * @param {Number|String} id - 记录ID
 * @returns {Promise<Object|null>} 详情对象，未找到返回 null
 */
function getPublicInfoDetail(type, id)
{
  return getPortalMenu().then(function (menus)
  {
    const menu = menus.find(function (m) { return m.plugin === type })
    if (!menu)
    {
      return null
    }
    const mapper = PLUGIN_MAPPER[menu.plugin]
    return uni.cxapp.DataSvr.query(menu.major, menu.minor, {
      args: [['id', '=', id, 'and']]
    })
      .then(toList)
      .then(function (rows)
      {
        if (!rows.length)
        {
          return null
        }
        // 先计数再映射，保证详情页展示的是 +1 之后的值
        return bumpViewCount(menu, rows[0]).then(function (row)
        {
          return mapper ? normalizeItem(mapper(row, 0, menu.plugin)) : null
        })
      })
  })
}

/**
 * 标记单条已读（本地 storage）
 * @param {String} type - 分类标识
 * @param {Number|String} id - 记录ID
 * @returns {Promise<Boolean>} 是否写入成功
 */
function markPortalRead(type, id)
{
  const key = type + ':' + id
  const ids = getReadIds()
  if (ids.indexOf(key) === -1)
  {
    ids.push(key)
    saveReadIds(ids)
  }
  return Promise.resolve(true)
}

/**
 * 标记某分类全部已读（本地 storage）
 * @param {String} type - 分类标识
 * @param {Array} list - 该分类列表（含 id）
 * @returns {Promise<Number>} 本次新标记的条数
 */
function markPortalAllRead(type, list)
{
  const ids = getReadIds()
  let count = 0
  ;(list || []).forEach(function (r)
  {
    const key = type + ':' + r.id
    if (ids.indexOf(key) === -1)
    {
      ids.push(key)
      count++
    }
  })
  saveReadIds(ids)
  return Promise.resolve(count)
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api,
{
  getPublicInfoCategories: getPublicInfoCategories,
  getPublicInfoDetail: getPublicInfoDetail,
  markPortalRead: markPortalRead,
  markPortalAllRead: markPortalAllRead
})
