/**
 * SupplyInfo.js - 供求信息 / 物流信息 / 信息发布
 * 功能说明：
 *   浏览分类与门户 cx_func（sys=14）一致：
 *     供求信息 navSupplyDemand：种苗供应、种苗求购、成品蚝供应、成品蚝求购、维修服务、信贷
 *     物流信息 navLogistics：冷链仓储、运输路线、物流需求
 *   各分类的数据表、主类型、子类型写在本文件（库中 cx_func.params 为空，无法从菜单行读出实体）。
 *   公众浏览只取发布状态 = 2（已发布）。信息发布列表取该表全部记录。
 *   录入表单只使用 cx_fld 的移动端配置（sys=21）：出哪些列、是不是下拉，都看库；
 *   只有发布编号 / 待审修订 / 发布人 / 浏览量 / 扩展信息 / 审核备注 / 信息类型这几个系统列由前端剔除（见 FORM_HIDE）。
 *   封面、图片、附件保留，按 cx_fld 的选图类型渲染。
 * 研发时间：2026/10/26
 * 研发人员：Marvin
 *
 * 修改时间       人员        说明
 * 2026/11/01    毛健康      禅道 #78297 / #78300：「信息类型」值与分类重复（成品蚝供应里再显示 product），
 *                         录入表单与详情都不再展示该列；新增时按分类自动写入（CATALOG.infoType），
 *                         避免门户按 info_type 过滤时漏掉移动端新建的记录。
 * 2026/11/19    毛健康      禅道 #79250 / #79245：新增/编辑成品蚝供应保存报 integrityError。
 *                         公示开始/截止在库里是 timestamp，日期控件只回传 yyyy-MM-dd，
 *                         服务端按时间类型绑定参数时抛 DataError；保存前补全时分秒。
 * 2026/11/19    毛健康      保存前按库列长度截断文本：description(512)/title(256)/contact(32) 等，
 *                         超长时服务端返回 valueTooLong，移动端此前未做与 Web 相同的截断。
 * 2026/11/20    毛健康      供求图片不显示 / 列表无封面：
 *                         ① 图片字段补 file://doc:/... 与 root:/data: 等 FileSys 前缀解析（新上传图存这些格式）；
 *                         ② 门户静态图地址改为「协议+主机名 + /gisgxdh/ + static/...」，接口端口与门户 nginx 端口不同；
 *                         ③ 列表卡片返回 cover（cover_image 优先，其次 ext_images 首图）；
 *                         ④ 记录没有任何图片时，卡片封面用随包内置默认图（SUPPLY_DEFAULT_COVER）
 * 2026/11/23    毛健康      禅道 #79319 / #79245：
 *                         ① 删除失败：python 服务实现的是 DataSvr/delete，底层 DataSvr.del 用的 'del' 不存在，
 *                            改为 Service.execute('delete')；
 *                         ② 编辑保存 integrityError：公示起止补秒（支持 yyyy-MM-dd HH:mm），
 *                            下拉值若回传的是显示文案（如「已发布」）先反查成库编码再提交
 *
 * 方法说明：
 * @method getSupplyGroups   - 供求 / 物流两组分类（优先 cx_func 名称，失败用内置分类）
 * @method getSupplyMeta     - 按分类标识取名称与图标
 * @method querySupplyCards  - 查询某分类卡片列表（published=true 只取已发布）
 * @method getSupplyFields   - 取某分类录入表单字段（cx_fld，disporder>0）
 * @method getSupplyRow      - 按 id 取一条原始记录
 * @method getSupplyDetail   - 按 id 取详情（顶栏浏览量 +1，按 cx_fld.cata 分组，图片单独解析）
 * @method resolveSupplyImages - 把封面/图片字段值解析成可显示的地址
 * @method toSupplyFormValues - 新增/编辑回填（去掉 undefined，下拉值对齐字典）
 * @method validateSupply    - 按字段配置校验必填
 * @method saveSupply        - 新增或更新一条记录
 * @method deleteSupply      - 删除一条记录
 */

import { registerApi } from '../utils/ApiRegistry.js'
import { queryFormFields, buildAttMap, toFormValues, toCols, validateRequired, toastRequired } from '../utils/DbFields.js'
import { htmlToText, docStreamUrl, fileStreamUrl, resolveMediaUrl, toUsableUrl, portalStaticUrl } from '../utils/RichHtml.js'

const MAJOR_SYS = 99
const MINOR_FUNC = 10
const MINOR_MEDIA = 45   // 媒体表 cx_media（图片/附件）
const PORTAL_SYS = 14

/** 已发布（info_status / publish_status 字典值，库中均为 2） */
const STATUS_PUBLISHED = 2

/** 发布状态字典兜底（cx_fldvalue 未加载时卡片不显示裸编码） */
const PUBLISH_STATUS = { 0: '草稿', 1: '待审核', 2: '已发布', 3: '已下架', 4: '已驳回' }

const STATUS_TAG = { '已发布': 'green', '待审核': 'org', '草稿': 'gray', '已下架': 'gray', '已驳回': 'red' }

/** 封面 / 图片 / 附件：录入用选图，详情用图片，不进文字卡片 */
const IMAGE_COLS = { cover_image: 1, ext_images: 1, file_path: 1 }

/** 供求信息默认封面：记录没有任何图片时卡片 / 详情展示 */
const SUPPLY_DEFAULT_COVER = 'static/img/ui/supply-default.png'

/** 下拉类显示类型：下拉(2) / 可输入下拉(6) / 多选(21) / 单选(22) / 开关(23) */
const SEL_DISP = [2, 6, 21, 22, 23]

/**
 * 文本列在库里的最大字符数（超出时服务端直接报 valueTooLong）
 * 移动端表单没有长度限制，保存前按此表截断；region_tags / price_tags / ext_images 是 text，不限长
 */
const MAX_TEXT_LEN = {
  title: 256,
  description: 512,
  provider: 128,
  location: 256,
  price_unit: 32,
  quantity: 64,
  region_code: 32,
  contact: 32,
  contact_phone: 32,
  detail_address: 256,
  grade: 16,
  product_type_label: 32,
  supply_period: 32,
  sale_mode: 16,
  province: 32,
  city: 32,
  food_license: 64,
  oyster_variety: 32,
  cover_image: 512,
  file_path: 512,
  publish_no: 64,
  audit_remark: 512
}

/** 顶栏主体字段（求购方 / 供应方 / 运营公司 / 金融机构 / 承运商） */
const PARTY_COLS = ['provider', 'company', 'financial_institution', 'carrier']

/** 详情分组排序（与门户详情分区一致，未列出的分组排在后面） */
const GROUP_ORDER = [
  '求购基本信息', '基本信息', '交易信息', '需求信息', '路线信息', '仓储信息', '服务信息', '产品信息',
  '产地信息', '生产与资质', '求购方信息', '供应方信息', '服务方信息', '运营方信息', '机构信息', '联系方式',
  '筛选标签', '求购说明', '详细描述', '服务说明', '产品说明', '补充说明'
]

/** 不进卡片的列（图片、附件、大段描述仍留在录入表单和详情里） */
const SKIP_CARD = {
  cover_image: 1,
  ext_images: 1,
  file_path: 1,
  ext_json: 1,
  features_json: 1,
  description: 1,
  fault_description: 1,
  audit_remark: 1
}

/**
 * 分类目录。key 与门户 cx_func.plugin 一致。
 * publishName 用后台「供求信息审核 / 物流信息审核」菜单名（信贷在门户叫「信贷」，后台叫「信贷产品」）。
 * infoType 仅 port_seedling_supply / port_oyster_supply 两表有该列（字典只有 seedling / product 两项），
 * 值完全由分类决定，不该让用户在下拉里选，故不进表单、新增时按分类自动写入。
 */
const CATALOG = [
  { key: 'SeedlingSupply', group: 'navSupplyDemand', name: '种苗供应', publishName: '种苗供应', major: 102, minor: 1, tab: 'port_seedling_supply', titleCol: 'title', statusCol: 'info_status', ico: '🌱', infoType: 'seedling' },
  { key: 'SeedlingBuyReq', group: 'navSupplyDemand', name: '种苗求购', publishName: '种苗求购', major: 102, minor: 2, tab: 'port_seedling_demand', titleCol: 'title', statusCol: 'info_status', ico: '🛒' },
  { key: 'OysterProductSupply', group: 'navSupplyDemand', name: '成品蚝供应', publishName: '成品蚝供应', major: 102, minor: 3, tab: 'port_oyster_supply', titleCol: 'title', statusCol: 'info_status', ico: '🦪', infoType: 'product' },
  { key: 'OysterProductBuyReq', group: 'navSupplyDemand', name: '成品蚝求购', publishName: '成品蚝求购', major: 102, minor: 4, tab: 'port_oyster_demand', titleCol: 'title', statusCol: 'info_status', ico: '📥' },
  { key: 'RepairService', group: 'navSupplyDemand', name: '维修服务', publishName: '维修服务', major: 102, minor: 5, tab: 'port_repair_service', titleCol: 'title', statusCol: 'info_status', ico: '🔧' },
  { key: 'CreditService', group: 'navSupplyDemand', name: '信贷', publishName: '信贷产品', major: 102, minor: 6, tab: 'port_credit_product', titleCol: 'title', statusCol: 'publish_status', ico: '💳' },
  { key: 'ColdChainStorage', group: 'navLogistics', name: '冷链仓储', publishName: '冷链仓储', major: 103, minor: 1, tab: 'port_cold_storage', titleCol: 'storage_name', statusCol: 'publish_status', ico: '❄️' },
  { key: 'TransportRoute', group: 'navLogistics', name: '运输路线', publishName: '运输路线', major: 103, minor: 2, tab: 'port_transport_route', titleCol: 'route_name', statusCol: 'publish_status', ico: '🚚' },
  { key: 'LogisticsDemand', group: 'navLogistics', name: '物流需求', publishName: '物流需求', major: 103, minor: 3, tab: 'port_logistics_demand', titleCol: 'demand_title', statusCol: 'publish_status', ico: '📦' }
]

const GROUPS = [
  { key: 'navSupplyDemand', name: '供求信息' },
  { key: 'navLogistics', name: '物流信息' }
]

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
 * 按分类标识取目录项
 * @param {String} key - 分类标识（与门户 plugin 一致）
 * @returns {Object|null} 目录项
 */
function findCat(key)
{
  return CATALOG.find(function (c) { return c.key === key }) || null
}

/**
 * 内置两组分类（查库失败或库中没有对应菜单时使用）
 * @returns {Array} [{ name, items }]
 */
function fallbackGroups()
{
  return GROUPS.map(function (g)
  {
    return {
      name: g.name,
      items: CATALOG.filter(function (c) { return c.group === g.key })
    }
  })
}

/**
 * 用 cx_func 的中文名覆盖内置分类名，顺序跟随 disporder
 * @param {Array} rows - cx_func 行
 * @returns {Array} [{ name, items }]
 */
function applyFuncNames(rows)
{
  const list = rows || []
  const groups = GROUPS.map(function (g)
  {
    const head = list.find(function (r) { return r.name === g.key })
    const items = list
      .filter(function (r) { return r.grp === g.key && r.plugin })
      .sort(function (a, b) { return (a.disporder || 0) - (b.disporder || 0) })
      .map(function (r)
      {
        const cat = findCat(r.plugin)
        if (!cat) return null
        return Object.assign({}, cat, { name: r.namec || cat.name })
      })
      .filter(Boolean)

    if (!items.length) return null
    return { name: (head && head.namec) || g.name, items: items }
  }).filter(Boolean)

  return groups.length ? groups : fallbackGroups()
}

/**
 * 取得供求信息、物流信息两组分类
 * @returns {Promise<Array>} [{ name, items }]
 */
function getSupplyGroups()
{
  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_FUNC, {
    args: [['sys', '=', PORTAL_SYS, 'and']],
    orderby: 'disporder ASC'
  })
    .then(toList)
    .then(applyFuncNames)
    .catch(function (e)
    {
      console.error('读取供求/物流分类失败，使用内置分类:', e)
      return fallbackGroups()
    })
}

/**
 * 按分类标识取展示名称
 * @param {String} key - 分类标识
 * @returns {Object|null} { key, name, publishName, ico }
 */
function getSupplyMeta(key)
{
  const cat = findCat(key)
  if (!cat) return null
  return { key: cat.key, name: cat.name, publishName: cat.publishName, ico: cat.ico, major: cat.major, minor: cat.minor, tab: cat.tab }
}

/**
 * 当前登录用户 id（新增时写入 user_id；未登录返回 null，沿用库默认值）
 * @returns {Number|null} 用户 id
 */
function currentUserId()
{
  try
  {
    const u = (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
    if (u.id === null || u.id === undefined || u.id === '') return null
    const n = Number(u.id)
    return isNaN(n) ? null : n
  }
  catch (e)
  {
    return null
  }
}

/**
 * 字典显示文案
 * @param {String} tab - 表名
 * @param {String} col - 列名
 * @param {*} value - 库存值
 * @returns {String} 中文；没有字典时返回空串
 */
function dictText(tab, col, value)
{
  if (value === null || value === undefined || value === '') return ''

  try
  {
    const api = uni.cxapp && uni.cxapp.fldvalue
    if (api && typeof api.queryFldValueDispc === 'function')
    {
      const text = api.queryFldValueDispc(tab, col, value) || api.queryFldValueDispc('public', col, value)
      if (text) return String(text)
    }
  }
  catch (e)
  {
    console.error('字典解析失败:', tab, col, e)
  }

  if (col === 'info_status' || col === 'publish_status')
  {
    if (PUBLISH_STATUS[value] !== undefined) return PUBLISH_STATUS[value]
    if (PUBLISH_STATUS[Number(value)] !== undefined) return PUBLISH_STATUS[Number(value)]
  }
  return ''
}

/**
 * 单元格展示文案（字典、日期、去标签）
 * @param {String} tab - 表名
 * @param {Object} fld - 字段配置（至少含 colname、disptype）
 * @param {*} value - 库存值
 * @returns {String} 展示文案
 */
function showValue(tab, fld, value)
{
  if (value === null || value === undefined) return ''
  const raw = String(value).trim()
  if (!raw || raw === 'undefined' || raw === 'null') return ''

  // 标签列在库里常是 JSON 数组，逐个编码查 cx_fldvalue，不在前端写对照表
  if (fld && (fld.colname === 'region_tags' || fld.colname === 'price_tags'))
  {
    return parseTagList(value).map(function (item)
    {
      const key = String(item || '').trim()
      if (!key) return ''
      return dictText(tab, fld.colname, key) || key
    }).filter(Boolean).join('、')
  }

  const dict = dictText(tab, fld && fld.colname, value)
  if (dict) return dict

  let text = raw.replace('T', ' ')
  if (Number(fld.disptype) === 3) text = text.slice(0, 10)
  if (Number(fld.disptype) === 5) text = text.slice(0, 16)
  return htmlToText(text)
}

/**
 * 单个图片字段值 → 可显示地址
 * 支持媒体 ID、uploadfile 路径、取流地址、门户静态路径（解析规则见 RichHtml.portalStaticUrl）
 * @param {*} value - 字段值
 * @returns {String} 图片地址，解析不了返回空串
 */
function imageUrl(value)
{
  const raw = value === null || value === undefined ? '' : String(value).trim()
  if (!raw) return ''
  if (/^https?:\/\//i.test(raw)) return raw
  if (/^media:\d+$/i.test(raw) || /^\d+$/.test(raw)) return docStreamUrl(raw)
  // FileSys 5.0 uri（file://doc:/...）与旧前缀（root:/data:/filedata:/temp:/doc:）→ 服务端 file/api / FileGetSvr
  if (/^file:\/\/|^(root|data|filedata|temp|doc):/i.test(raw)) return resolveMediaUrl(raw)
  if (/DocGetSvr|FileGetSvr|uploadfile:|^uploadfile/i.test(raw))
  {
    if (/^uploadfile/i.test(raw) && raw.indexOf('uploadfile:') !== 0) return fileStreamUrl('uploadfile:' + raw.replace(/^\/+/, ''))
    return /uploadfile:/i.test(raw) && raw.indexOf('DocGetSvr') < 0 && raw.indexOf('FileGetSvr') < 0
      ? fileStreamUrl(raw)
      : resolveMediaUrl(raw)
  }
  if (raw.indexOf('static/') >= 0) return portalStaticUrl(raw)
  return ''
}

/**
 * 图片字段可能是单值、逗号分隔或 JSON 数组
 * @param {*} value - 字段值
 * @returns {Array<String>} 原始片段
 */
function splitImages(value)
{
  if (value === null || value === undefined || value === '') return []
  if (Array.isArray(value)) return value.map(function (v) { return String(v).trim() }).filter(Boolean)
  const text = String(value).trim()
  if (text.charAt(0) === '[')
  {
    try
    {
      const arr = JSON.parse(text)
      if (Array.isArray(arr)) return arr.map(function (v) { return String(v).trim() }).filter(Boolean)
    }
    catch (e)
    {
      console.error('解析图片列表失败:', e)
    }
  }
  return text.split(/[,;|]/).map(function (v) { return v.trim() }).filter(Boolean)
}

/**
 * 把封面/图片/附件字段值解析成地址列表
 * @param {*} value - 字段值
 * @returns {Array<String>} 图片地址
 */
function resolveSupplyImages(value)
{
  return splitImages(value).map(imageUrl).filter(Boolean)
}

/**
 * 字段配置里的分组名
 * @param {Object} fld - cx_fld 行
 * @returns {String} cata，空串表示不进详情正文
 */
function fieldCata(fld)
{
  return fld && fld.cata ? String(fld.cata).trim() : ''
}

/**
 * 卡片标题
 * @param {Object} cat - 分类目录项
 * @param {Object} row - 数据行
 * @returns {String} 标题
 */
function pickTitle(cat, row)
{
  const direct = row[cat.titleCol]
  if (direct !== null && direct !== undefined && String(direct).trim() !== '')
  {
    return htmlToText(String(direct))
  }
  if (row.origin || row.destination)
  {
    return [row.origin, row.destination].filter(Boolean).join(' → ')
  }
  if (row.demand_no) return String(row.demand_no)
  return cat.name
}

/**
 * 读取字段配置原行（保留 disptype / qrylevel，不走表单规范化）
 * @param {String} tab - 表名
 * @returns {Promise<Array>} cx_fld 行
 */
function queryRawFields(tab)
{
  const mgr = uni.cxapp && uni.cxapp.fld
  if (!mgr || typeof mgr.queryFldListAuto !== 'function')
  {
    return Promise.resolve([])
  }
  return mgr.queryFldListAuto({ tabname: tab, order: true, removeOrder0: false })
    .then(function (list) { return list || [] })
    .catch(function (e)
    {
      console.error('读取字段配置失败:', tab, e)
      return []
    })
}

/**
 * 挑出卡片上展示的字段（qrylevel=1，最多 6 个）
 * @param {Object} cat - 分类目录项
 * @param {Array} flds - cx_fld 行
 * @returns {Array} 字段配置
 */
function pickCardFields(cat, flds)
{
  const list = (flds || []).filter(function (f)
  {
    if (SKIP_CARD[f.colname]) return false
    if (f.colname === cat.titleCol || f.colname === cat.statusCol) return false
    if (Number(f.disporder) <= 0) return false
    return Number(f.qrylevel) === 1
  })
  const src = list.length ? list : (flds || []).filter(function (f)
  {
    return Number(f.disporder) > 0 && !SKIP_CARD[f.colname] && f.colname !== cat.titleCol && f.colname !== cat.statusCol
  })
  return src.slice(0, 6)
}

/**
 * 数据行转卡片
 * @param {Object} cat - 分类目录项
 * @param {Object} row - 数据行
 * @param {Array} cardFlds - 卡片字段
 * @param {Array} allFlds - 该表字段（检索用，含未上卡片的列）
 * @returns {Object} 卡片对象
 */
function toCard(cat, row, cardFlds, allFlds)
{
  const att = { id: row.id }
  const extras = []
  ;(cardFlds || []).forEach(function (f)
  {
    const text = showValue(cat.tab, f, row[f.colname])
    att[f.colname] = text
    if (text) extras.push({ k: f.namec, v: text })
  })

  const statusText = showValue(cat.tab, { colname: cat.statusCol, disptype: 2 }, row[cat.statusCol])
  const title = pickTitle(cat, row)
  const date = showValue(cat.tab, { colname: 'publish_time', disptype: 5 }, row.publish_time).slice(0, 10)
  const search = buildSearchText(cat, row, allFlds && allFlds.length ? allFlds : cardFlds, title, statusText)
  // 列表封面：优先 cover_image，没有时取 ext_images 第一张；都没有则用随包内置的默认封面
  const cover = resolveSupplyImages(row.cover_image)[0] || resolveSupplyImages(row.ext_images)[0] || toUsableUrl(SUPPLY_DEFAULT_COVER)

  return {
    id: row.id,
    title: title,
    date: date,
    cover: cover,
    statusText: statusText,
    statusTag: STATUS_TAG[statusText] || 'gray',
    extras: extras,
    att: att,
    search: search
  }
}

/**
 * 查询某分类的记录
 * @param {Object} cat - 分类目录项
 * @param {Boolean} published - 是否只取已发布
 * @returns {Promise<Array>} 数据行
 */
function queryRows(cat, published)
{
  const opt = { orderby: 'publish_time DESC, id DESC' }
  opt.args = published
    ? [[cat.statusCol, '=', STATUS_PUBLISHED, 'and']]
    : [['id', '>', 0, null]]
  return uni.cxapp.DataSvr.query(cat.major, cat.minor, opt).then(toList)
}

/**
 * 查询某分类卡片列表
 * @param {String} key - 分类标识
 * @param {Boolean} published - 是否只取已发布
 * @returns {Promise<Object>} { fldList, list }
 */
function querySupplyCards(key, published)
{
  const cat = findCat(key)
  if (!cat) return Promise.resolve({ fldList: [], list: [] })

  preferMobileDict(cat.tab)
  return Promise.all([queryRows(cat, !!published), queryRawFields(cat.tab)]).then(function (res)
  {
    const flds = preferMobileFld(res[1])
    const cardFlds = pickCardFields(cat, flds)
    return {
      fldList: cardFlds.map(function (f) { return { colname: f.colname, namec: f.namec } }),
      list: (res[0] || []).map(function (row) { return toCard(cat, row, cardFlds, flds) })
    }
  })
}

/**
 * 拼检索串：标题、状态，以及各文字列的中文名、显示值和原始值
 * 图片和 JSON 不参与。字典列同时能搜到「已发布」和编码
 * @param {Object} cat - 分类
 * @param {Object} row - 数据行
 * @param {Array} flds - 字段配置
 * @param {String} title - 标题
 * @param {String} statusText - 状态文字
 * @returns {String} 小写检索串
 */
function buildSearchText(cat, row, flds, title, statusText)
{
  const parts = []
  const seen = {}

  function push(value)
  {
    if (value === null || value === undefined) return
    const text = htmlToText(String(value)).replace(/\s+/g, ' ').trim()
    if (!text || seen[text]) return
    seen[text] = 1
    parts.push(text)
  }

  push(title)
  push(statusText)
  ;(flds || []).forEach(function (f)
  {
    if (!f || IMAGE_COLS[f.colname] || f.colname === 'ext_json' || f.colname === 'features_json') return
    push(f.namec)
    push(showValue(cat.tab, f, row[f.colname]))
    push(row[f.colname])
  })

  if (!flds || !flds.length)
  {
    Object.keys(row || {}).forEach(function (key)
    {
      if (IMAGE_COLS[key] || key === 'ext_json' || key === 'features_json') return
      push(row[key])
    })
  }

  return parts.join(' ').toLowerCase()
}

/**
 * 录入表单里不出现在表单中的系统列（cx_fld 里 disporder>0，但属于系统维护，用户不该填）
 * - publish_no 发布编号：自动编码（disptype=11），由服务端生成
 * - pending_rev_id 待审修订：修订指针，系统列
 * - user_id 发布人：新增时取当前登录用户，编辑时不应被改（历史数据还可能是 0，下拉无对应项）
 * - view_count 浏览量：详情页打开自增
 * - ext_json 扩展信息：Web 发布页写入的 JSON，原样展示会是一串键值文本
 * - audit_remark 审核备注：审核人填写
 * - info_type 信息类型：值由分类决定（成品蚝供应固定 product、种苗供应固定 seedling），
 *   让用户在「成品蚝供应」里再选一次「成品蚝供应」没有意义，新增时由 saveSupply 自动写入
 * 封面、图片、附件不在这里剔除：移动端 cx_fld 把它们配成选图（disptype=32），
 * 编辑时要按列回显，上传走字段自己的选图控件。
 */
const FORM_HIDE = [
  'publish_no', 'pending_rev_id', 'user_id', 'view_count', 'ext_json', 'audit_remark', 'info_type'
]

/** 详情正文不展示的列（与页面标题/分类重复，展示出来就是「多余字段」） */
const DETAIL_HIDE = {
  info_type: 1
}

/**
 * 取录入表单字段
 * 同一列可能同时有门户和移动端两行。表上已有 sys=21 时只用移动端那一版，
 * 列是否显示、是不是下拉都看 cx_fld（disporder / disptype）；仅剔除 FORM_HIDE 里的系统列。
 * @param {String} key - 分类标识
 * @returns {Promise<Array>} cx2-form 字段配置
 */
function getSupplyFields(key)
{
  const cat = findCat(key)
  if (!cat) return Promise.resolve([])

  preferMobileDict(cat.tab)
  return queryFormFields(cat.tab, { hide: FORM_HIDE }).then(function (rows)
  {
    const flds = preferMobileFld(rows)
    warnMissingDict(cat.tab, flds)
    return flds
  })
}

/**
 * 下拉字段在字典缓存里取不到选项时打一条错误日志
 * 选项只来自登录后 init 载入的 cx_fldvalue；这里只做体检，不改字段配置、不再发请求
 * @param {String} tab - 表名
 * @param {Array} flds - 表单字段
 */
function warnMissingDict(tab, flds)
{
  const api = uni.cxapp && uni.cxapp.fldvalue
  if (!api || typeof api.queryFldValueList !== 'function') return
  ;(flds || []).forEach(function (fld)
  {
    if (SEL_DISP.indexOf(Number(fld && fld.disptype)) === -1) return
    const list = api.queryFldValueList(tab, fld.colname) || []
    if (!list.length) console.error('[字典缺失] ' + tab + '.' + fld.colname + '（cx_fldvalue 未载入，下拉不会有选项）')
  })
}

/**
 * 按 id 取一条原始记录
 * @param {String} key - 分类标识
 * @param {Number|String} id - 主键
 * @returns {Promise<Object|null>} 数据行
 */
function getSupplyRow(key, id)
{
  const cat = findCat(key)
  if (!cat || id === null || id === undefined || id === '') return Promise.resolve(null)

  const nid = Number(id)
  const qid = isNaN(nid) ? id : nid
  return uni.cxapp.DataSvr.query(cat.major, cat.minor, { args: [['id', '=', qid, 'and']] })
    .then(toList)
    .then(function (list) { return list.length ? list[0] : null })
}

/**
 * 字段行上的 sys。缓存里偶发没有 sys，不能据此把整表丢掉。
 * @param {Object} fld - cx_fld 行
 * @returns {String} sys，没有时返回空串
 */
function fldSys(fld)
{
  if (!fld || fld.sys === undefined || fld.sys === null || fld.sys === '') return ''
  return String(fld.sys).trim()
}

/**
 * 按列名去重。这张表已经有 sys=21 时只留移动端行，门户行不再混进来。
 * 还没有移动端配置时，才退回现有行，避免表单空白。
 * @param {Array} rows - cx_fld 行
 * @returns {Array} 每个 colname 一行，按 disporder 排序
 */
function preferMobileFld(rows)
{
  const list = (rows || []).filter(function (row) { return row && row.colname })
  const hasMobile = list.some(function (row) { return fldSys(row) === '21' })
  const source = hasMobile ? list.filter(function (row) { return fldSys(row) === '21' }) : list
  const byCol = {}

  source.forEach(function (row)
  {
    const prev = byCol[row.colname]
    if (!prev || Number(row.id) >= Number(prev.id)) byCol[row.colname] = row
  })

  return Object.keys(byCol).map(function (col) { return byCol[col] }).sort(function (a, b)
  {
    return (Number(a.disporder) || 0) - (Number(b.disporder) || 0)
  })
}

/**
 * 同一列已有 sys=21 字典时，丢掉其它 sys 的重复项。
 * cx2-fld 按表名+列名取全部字典，两套 sys 会让下拉选项出现两遍。
 * 字典本身由登录后的 `uni.$g.init` 一次性载入（cx_fldvalue 全表），这里只做去重，不再发请求。
 * @param {String} tab - 表名
 */
function preferMobileDict(tab)
{
  const init = uni.cxapp && uni.cxapp.InitSvrMethod
  const all = init && typeof init.getFldValue === 'function' ? init.getFldValue() : null
  if (!Array.isArray(all)) return

  const mobileCols = {}
  all.forEach(function (row)
  {
    if (row && row.tabname === tab && String(row.sys) === '21') mobileCols[row.colname] = 1
  })

  for (let i = all.length - 1; i >= 0; i--)
  {
    const row = all[i]
    if (!row || row.tabname !== tab || !mobileCols[row.colname]) continue
    if (String(row.sys) !== '21') all.splice(i, 1)
  }
}

/**
 * 某列的字典项。本表没有时再看 public 虚表。
 * @param {String} tab - 表名
 * @param {String} col - 列名
 * @returns {Array} cx_fldvalue 行
 */
function fldOptions(tab, col)
{
  const api = uni.cxapp && uni.cxapp.fldvalue
  if (!api || typeof api.queryFldValueList !== 'function') return []
  const own = api.queryFldValueList(tab, col) || []
  if (own.length) return own
  return api.queryFldValueList('public', col) || []
}

/**
 * 把库存值对齐到字典 dbvalue，下拉才能选中。库里有时存的是显示文本。
 * @param {String} tab - 表名
 * @param {Object} fld - 字段配置
 * @param {*} value - 库存值
 * @returns {*} 对齐后的值
 */
function alignOptionValue(tab, fld, value)
{
  const list = fldOptions(tab, fld.colname)
  if (!list.length) return value
  const hit = list.find(function (item)
  {
    return String(item.dbvalue) === String(value) || String(item.dispc) === String(value)
  })
  return hit ? hit.dbvalue : value
}

/**
 * 编辑回填。空日期不要留成字符串 undefined；下拉值对齐字典。
 * 列为空时用 ext_json 补，和详情同一套规则。
 * 字段配置和字典由登录 init 载入，这里只整理业务值，不改 cx_fld / cx_fldvalue。
 * @param {Object|null} row - 数据行，新增时为空
 * @param {Array} fields - 表单字段
 * @returns {Object} attMap
 */
function toSupplyFormValues(row, fields)
{
  const filled = applyWebExt(row || {})
  const map = Object.assign(buildAttMap(fields), row ? toFormValues(filled, fields) : {})

  ;(fields || []).forEach(function (fld)
  {
    let value = map[fld.colname]
    if (fld.colname === 'region_tags' || fld.colname === 'price_tags')
    {
      map[fld.colname] = parseTagList(value).join(',')
      return
    }

    if (value === undefined || value === null || value === 'undefined' || value === 'null')
    {
      map[fld.colname] = ''
      return
    }

    const dt = Number(fld.disptype)
    if (dt === 3 || dt === 5 || dt === 12)
    {
      const text = String(value).replace('T', ' ').trim()
      if (!/^\d{4}-\d{2}-\d{2}/.test(text))
      {
        map[fld.colname] = ''
        return
      }
      map[fld.colname] = dt === 3 ? text.slice(0, 10) : text.slice(0, 19)
      return
    }

    if (dt === 2 || dt === 6 || dt === 22)
    {
      const aligned = alignOptionValue(fld.tabname || '', fld, value)
      map[fld.colname] = aligned === undefined || aligned === null || aligned === '' ? '' : String(aligned)
    }
  })

  return map
}

/**
 * 读取 cx_fld 原行（含 cata / disptype，不做表单规范化）
 * 同一列有 sys=21 时只用移动端配置
 * @param {String} tab - 表名
 * @returns {Promise<Array>} 字段行
 */
function queryFldRows(tab)
{
  // 字段配置同样由登录后的 init 载入，直接读 fld 管理器的缓存，不再单独查 cx_fld
  return queryRawFields(tab).then(preferMobileFld)
}

/**
 * 浏览量 +1。没有该列的表（部分物流表）原样返回。
 * @param {Object} cat - 分类
 * @param {Object} row - 数据行
 * @returns {Promise<Object>} 更新后的行
 */
function bumpSupplyView(cat, row)
{
  if (!row || !Object.prototype.hasOwnProperty.call(row, 'view_count') || row.id == null)
  {
    return Promise.resolve(row)
  }
  const next = (Number(row.view_count) || 0) + 1
  const att = { id: row.id, view_count: next }
  return uni.cxapp.DataSvr.update(cat.major, cat.minor, att, 'view_count', 1)
    .then(function ()
    {
      row.view_count = next
      return row
    })
    .catch(function (e)
    {
      console.error('浏览量更新失败:', cat.key, row.id, e)
      return row
    })
}

/** Web 发布页把扩展项写进 ext_json，列上经常是空的。键名对齐 port_* 列。 */
const EXT_TO_COL = {
  spec: 'spec',
  varietyLabel: 'variety_label',
  productTypeLabel: 'product_type_label',
  payMode: 'pay_mode',
  supplierReq: 'supplier_req',
  purpose: 'purpose',
  deliveryPlace: 'delivery_place',
  deliveryMode: 'delivery_mode',
  deliveryDate: 'delivery_date',
  deliveryCycle: 'delivery_cycle',
  validity: 'validity',
  frequency: 'purchase_frequency',
  urgency: 'urgency',
  regionTags: 'region_tags',
  priceTags: 'price_tags',
  contact: 'contact',
  phone: 'contact_phone',
  infoType: 'info_type',
  grade: 'grade',
  period: 'supply_period',
  mode: 'sale_mode',
  province: 'province',
  city: 'city',
  address: 'detail_address',
  produceDate: 'produce_date',
  foodLicense: 'food_license'
}

/**
 * 解析 ext_json
 * @param {*} raw - 字段值
 * @returns {Object} 扩展对象
 */
function parseExtJson(raw)
{
  if (!raw) return {}
  if (typeof raw === 'object') return raw
  try
  {
    const obj = JSON.parse(String(raw))
    return obj && typeof obj === 'object' ? obj : {}
  }
  catch (e)
  {
    return {}
  }
}

/**
 * 标签值拆成编码列表。列上经常直接存 ["qinzhou-port"] 这种 JSON。
 * @param {*} value - 单个、逗号串或 JSON 数组
 * @returns {Array} 编码
 */
function parseTagList(value)
{
  if (Array.isArray(value)) return value
  const text = String(value == null ? '' : value).trim()
  if (!text) return []
  if (text.charAt(0) === '[')
  {
    try
    {
      const arr = JSON.parse(text)
      if (Array.isArray(arr)) return arr
    }
    catch (e)
    {
      return [text]
    }
  }
  return text.split(/[,，、]/)
}

/**
 * 列为空时，用 Web 写入的 ext_json 补上（紧急程度、规格、交货、联系人等）
 * @param {Object} row - 数据行
 * @returns {Object} 补齐后的行（不改原对象）
 */
function applyWebExt(row)
{
  const ext = parseExtJson(row && row.ext_json)
  const out = Object.assign({}, row || {})
  Object.keys(EXT_TO_COL).forEach(function (key)
  {
    const col = EXT_TO_COL[key]
    const cur = out[col]
    if (cur !== null && cur !== undefined && String(cur).trim() !== '') return
    let value = ext[key]
    if (value === null || value === undefined || value === '') return
    if (Array.isArray(value)) value = value.filter(Boolean).join('、')
    out[col] = value
  })

  const pics = Array.isArray(ext.images) ? ext.images.filter(Boolean) : []
  if (pics.length && (out.cover_image === null || out.cover_image === undefined || String(out.cover_image).trim() === ''))
  {
    out.cover_image = pics[0]
  }
  if (pics.length && (out.ext_images === null || out.ext_images === undefined || String(out.ext_images).trim() === ''))
  {
    const rest = String(out.cover_image || '') === String(pics[0]) ? pics.slice(1) : pics
    if (rest.length) out.ext_images = rest.join(',')
  }
  return out
}

/**
 * 往列表里追加还没有的图片地址
 * @param {Array} list - 已有地址
 * @param {Array} urls - 新地址
 */
function pushUnique(list, urls)
{
  ;(urls || []).forEach(function (url)
  {
    if (url && list.indexOf(url) < 0) list.push(url)
  })
}

/**
 * 详情图片。有封面时大图只用封面，缩略图只用 ext_images 里多出来的图。
 * 附件 file_path 不跟封面混在一排；没有封面的分类（维修、信贷只有附件）仍用附件当图。
 * @param {Object} row - 数据行
 * @param {Array} flds - cx_fld 行
 * @returns {Array<String>} 先封面、再其余图片
 */
function collectDetailImages(row, flds)
{
  const cover = []
  const extra = []
  const files = []

  ;(flds || []).forEach(function (fld)
  {
    if (!fld || !IMAGE_COLS[fld.colname]) return
    const urls = resolveSupplyImages(row[fld.colname])
    if (fld.colname === 'cover_image') pushUnique(cover, urls)
    else if (fld.colname === 'ext_images') pushUnique(extra, urls)
    else pushUnique(files, urls)
  })

  if (cover.length)
  {
    const hero = cover[0]
    return [hero].concat(extra.filter(function (url) { return url !== hero }))
  }

  const all = []
  pushUnique(all, extra)
  pushUnique(all, files)
  return all
}

/**
 * 记录在 cx_media 里的图片 id（cx2-form 默认图片控件走媒体表，不写业务列）
 * @param {Object} cat - 分类
 * @param {Object} row - 数据行
 * @returns {Promise<Array<String>>} 媒体 id 列表
 */
function queryEntityMedia(cat, row)
{
  if (!cat || !row || row.id == null) return Promise.resolve([])
  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_MEDIA, {
    args: [
      ['major', '=', cat.major, 'and'],
      ['minor', '=', cat.minor, 'and'],
      ['entityid', '=', row.id, 'and']
    ],
    orderby: 'id ASC'
  })
    .then(toList)
    .then(function (rows)
    {
      return (rows || [])
        .map(function (r) { return r && r.id != null ? String(r.id) : '' })
        .filter(Boolean)
    })
    .catch(function (e)
    {
      console.error('读取记录图片失败:', cat.key, row.id, e)
      return []
    })
}

/**
 * 按 cx_fld.cata 组装详情
 * 有分组时只展示写了 cata 的列。系统列即使被写进 cata 也不进正文。
 * 一张表都没配 cata 时，退回 disporder>0，避免详情空白。
 * @param {Object} cat - 分类
 * @param {Object} row - 数据行
 * @param {Array} flds - cx_fld 行
 * @returns {Object} 详情
 */
function buildDetail(cat, row, flds)
{
  const list = flds || []
  const hasCata = list.some(function (f) { return !!fieldCata(f) })
  const images = collectDetailImages(row, list)
  const buckets = {}
  const order = []

  list.forEach(function (f)
  {
    if (IMAGE_COLS[f.colname]) return
    if (DETAIL_HIDE[f.colname]) return

    const cata = fieldCata(f)
    if (hasCata && !cata) return
    if (!hasCata && Number(f.disporder) <= 0) return
    if (f.colname === cat.titleCol) return

    const text = showValue(cat.tab, f, row[f.colname])
    if (!text) return
    const name = cata || '详细信息'
    if (!buckets[name])
    {
      buckets[name] = []
      order.push(name)
    }
    buckets[name].push({ col: f.colname, label: f.namec, value: text })
  })

  order.sort(function (a, b)
  {
    const ia = GROUP_ORDER.indexOf(a)
    const ib = GROUP_ORDER.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
  })

  const partyFld = list.find(function (f)
  {
    return PARTY_COLS.indexOf(f.colname) >= 0 && row[f.colname]
  })

  return {
    title: pickTitle(cat, row),
    date: showValue(cat.tab, { colname: 'publish_time', disptype: 5 }, row.publish_time).slice(0, 10),
    viewCount: Object.prototype.hasOwnProperty.call(row, 'view_count') ? (Number(row.view_count) || 0) : null,
    partyLabel: partyFld ? partyFld.namec : '',
    party: partyFld ? showValue(cat.tab, partyFld, row[partyFld.colname]) : '',
    images: images,
    sections: order.map(function (name)
    {
      const rows = buckets[name]
      if (/说明|描述/.test(name) && rows.length === 1)
      {
        return { name: name, text: rows[0].value }
      }
      return { name: name, rows: rows }
    }).filter(function (sec) { return sec.text || (sec.rows && sec.rows.length) })
  }
}

/**
 * 按 id 取详情。打开即把浏览量 +1，返回值已是加过之后的数。
 * @param {String} key - 分类标识
 * @param {Number|String} id - 主键
 * @returns {Promise<Object>} 详情
 */
function getSupplyDetail(key, id)
{
  const cat = findCat(key)
  if (!cat) return Promise.reject(new Error('未知信息分类'))

  preferMobileDict(cat.tab)
  return Promise.all([queryFldRows(cat.tab), getSupplyRow(key, id)]).then(function (res)
  {
    const row = res[1]
    if (!row) return Promise.reject(new Error('记录不存在'))
    return bumpSupplyView(cat, row).then(function (next)
    {
      const detail = buildDetail(cat, applyWebExt(next), res[0])
      // 表单默认的图片控件把图存在 cx_media（不写业务列），列上没有图时补读媒体表
      if (detail.images && detail.images.length) return detail
      return queryEntityMedia(cat, next).then(function (ids)
      {
        // 媒体 id 转成取流地址，与列里的图片走同一套解析
        detail.images = ids.map(imageUrl).filter(Boolean)
        return detail
      })
    })
  })
}

/**
 * 按字段配置校验必填
 * @param {Object} attMap - 表单值
 * @param {Array} fields - 字段配置
 * @returns {Boolean} 是否通过（未通过时已弹出提示）
 */
function validateSupply(attMap, fields)
{
  const miss = validateRequired(fields, attMap)
  if (miss)
  {
    toastRequired(miss)
    return false
  }
  return true
}

/**
 * 时间戳列补全时分秒
 * publicity_start / publicity_end 在库里是 timestamp，日期控件只回传 yyyy-MM-dd，
 * 服务端按列类型绑定参数时收到纯日期串会抛 DataError（integrityError）。
 * 公示开始补 00:00:00，公示截止补 23:59:59；已带时间的值原样保留。
 * @param {*} value - 表单值
 * @param {Boolean} endOfDay - 是否截止时间
 * @returns {String} 可入库的时间串
 */
function toSqlTimestamp(value, endOfDay)
{
  const text = String(value === null || value === undefined ? '' : value).trim()
  if (!text) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(text))
  {
    return text + (endOfDay ? ' 23:59:59' : ' 00:00:00')
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(text))
  {
    return text.replace('T', ' ').slice(0, 19)
  }
  // 只有时分（部分日期控件回传 yyyy-MM-dd HH:mm）→ 补秒
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}$/.test(text))
  {
    return text.replace('T', ' ') + (endOfDay ? ':59' : ':00')
  }
  return text
}

/**
 * 字典值反查：下拉框若把显示文案（如「已发布」）带回来，转回库里的编码（2）
 * 底层 select 正常回传 dbvalue；此函数只做兜底，已是编码时原样返回。
 * @param {String} tab - 表名
 * @param {String} col - 列名
 * @param {*} value - 表单值
 * @returns {*} 库编码或原值
 */
function dictCode(tab, col, value)
{
  const text = value === null || value === undefined ? '' : String(value).trim()
  if (!text) return value
  try
  {
    const api = uni.cxapp && uni.cxapp.fldvalue
    if (api && typeof api.queryFldValueList === 'function')
    {
      const list = api.queryFldValueList(tab, col, true) || []
      if (list.length)
      {
        const codes = {}
        const texts = {}
        list.forEach(function (v)
        {
          codes[String(v.dbvalue)] = 1
          if (texts[String(v.dispc)] === undefined) texts[String(v.dispc)] = v.dbvalue
        })
        // 已是编码
        if (codes[text]) return value
        // 多选：逗号分隔逐项反查
        const parts = text.split(',').map(function (s) { return s.trim() }).filter(Boolean)
        if (parts.length > 1)
        {
          return parts.map(function (p) { return texts[p] !== undefined ? String(texts[p]) : p }).join(',')
        }
        if (texts[text] !== undefined) return texts[text]
      }
    }
  }
  catch (e)
  {
    console.error('字典反查失败:', tab, col, e)
  }
  if (col === 'info_status' || col === 'publish_status')
  {
    const hit = Object.keys(PUBLISH_STATUS).find(function (k) { return PUBLISH_STATUS[k] === text })
    if (hit !== undefined) return hit
  }
  return value
}

/**
 * 新增或更新一条记录
 * 区域标签、价格标签在库里是 JSON 数组，表单按逗号多选。保存时写回 JSON，门户仍按数组读。
 * 新增时若表单没带发布人，补当前用户。已选发布人时不覆盖。
 * @param {String} key - 分类标识
 * @param {Number|String} id - 主键，空表示新增
 * @param {Object} attMap - 表单值
 * @param {Array} fields - 字段配置
 * @returns {Promise<Object>} 保存结果
 */
function saveSupply(key, id, attMap, fields)
{
  const cat = findCat(key)
  if (!cat) return Promise.reject(new Error('未知信息分类'))

  const data = Object.assign({}, attMap || {})
  // id 是主键（编辑时由入参传入），不是业务列，提交前去掉
  delete data.id
  // 下拉控件若把显示文案带回来，先反查成库编码（如「已发布」→ 2），否则整型列转型报 integrityError
  ;(fields || []).forEach(function (fld)
  {
    if (!fld || SEL_DISP.indexOf(Number(fld.disptype)) < 0) return
    if (!Object.prototype.hasOwnProperty.call(data, fld.colname)) return
    data[fld.colname] = dictCode(cat.tab, fld.colname, data[fld.colname])
  })
  ;(fields || []).forEach(function (fld)
  {
    if (!fld || (fld.colname !== 'region_tags' && fld.colname !== 'price_tags')) return
    if (!Object.prototype.hasOwnProperty.call(data, fld.colname)) return
    const list = parseTagList(data[fld.colname]).map(function (item)
    {
      return String(item || '').trim()
    }).filter(Boolean)
    data[fld.colname] = JSON.stringify(list)
  })

  const cols = toCols(data, fields, { clearEmpty: !!id })
  // 文本列按库长度截断，避免服务端 valueTooLong（与 Web 发布页的截断口径一致）
  Object.keys(MAX_TEXT_LEN).forEach(function (col)
  {
    if (typeof cols[col] !== 'string') return
    if (cols[col].length > MAX_TEXT_LEN[col]) cols[col] = cols[col].slice(0, MAX_TEXT_LEN[col])
  })
  // 公示起止是 timestamp 列：日期控件只给 yyyy-MM-dd，直接提交会被服务端按时间类型拒绝
  ;['publicity_start', 'publicity_end'].forEach(function (col)
  {
    if (cols[col] === undefined || cols[col] === null || cols[col] === '') return
    cols[col] = toSqlTimestamp(cols[col], col === 'publicity_end')
  })
  if (id)
  {
    const names = Object.keys(cols)
    if (!names.length) return Promise.reject(new Error('没有需要保存的字段'))
    const nid = Number(id)
    const att = Object.assign({ id: isNaN(nid) ? id : nid }, cols)
    return uni.cxapp.DataSvr.update(cat.major, cat.minor, att, names.join(','), 1)
  }

  const uid = currentUserId()
  if (uid !== null && (cols.user_id === undefined || cols.user_id === null || cols.user_id === ''))
  {
    cols.user_id = uid
  }
  // 信息类型由分类决定（成品蚝供应固定 product / 种苗供应固定 seedling），
  // 该列已从表单里剔除，新增时在这里补上，门户按 info_type 过滤时才不会漏
  if (cat.infoType) cols.info_type = cat.infoType
  return uni.cxapp.DataSvr.add(cat.major, cat.minor, cols, 1)
}

/**
 * 删除一条记录
 * ⚠️ 底层 DataSvr.del 固定调用命令 'del'，本库 python 服务实现的是 'delete'，
 *    直接用底层会返回 errImport（No module named 'svr.zgis'），页面表现「删除失败，请重试」。
 *    这里改为走同一个 Service.execute，只把命令名换成 delete。
 * @param {String} key - 分类标识
 * @param {Number|String} id - 主键
 * @returns {Promise<Object>} 删除结果
 */
function deleteSupply(key, id)
{
  const cat = findCat(key)
  if (!cat) return Promise.reject(new Error('未知信息分类'))
  const nid = Number(id)
  const svr = uni.cxapp && uni.cxapp.Service
  const base = svr && typeof svr.url === 'function'
    ? svr.url('DataSvr')
    : ((svr && svr.server ? svr.server : 'zgis') + '/DataSvr')
  return svr.execute(base, 'delete', {
    _major: cat.major,
    _minor: cat.minor,
    id: isNaN(nid) ? id : nid
  }, true)
}

registerApi('SupplyInfo', {
  getSupplyGroups: getSupplyGroups,
  getSupplyMeta: getSupplyMeta,
  querySupplyCards: querySupplyCards,
  getSupplyFields: getSupplyFields,
  getSupplyRow: getSupplyRow,
  getSupplyDetail: getSupplyDetail,
  resolveSupplyImages: resolveSupplyImages,
  toSupplyFormValues: toSupplyFormValues,
  validateSupply: validateSupply,
  saveSupply: saveSupply,
  deleteSupply: deleteSupply
})
