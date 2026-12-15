/**
 * DriverHandover.js - 装卸货交接单与位置打卡真实数据接口（对接实体 log_handover_doc）
 * 功能说明：为大蚝产业基础信息平台移动端「位置打卡」页提供装卸货交接单与打卡节点的查询与回写能力。
 *           数据来源均为真实实体（_major=202）：交接单据 33 / 运输任务 9 / 任务节点时间 17 /
 *           仓库中转站 2 / 路线节点明细 12 / 运输订单 8 / 订单任务关联 10。
 *
 *   打卡模型（一站两次打卡，首末站各一次）：
 *     - 节点序列取「任务节点时间」log_task_node_time（task_id + seq 唯一），一站即一行；
 *     - 每一个节点需打两次卡：到达 + 出发；首站只需「出发」（车已在此）、末站只需「到达」（送达即结束）；
 *     - 节点性质（nodeType）由「节点信息 + 订单信息」自动判定：
 *         ① log_route_node.is_load / is_unload（路线节点明细）→ 装货站(10) / 卸货站(20)；
 *         ② 订单 send_node / recv_node 与本站点名称匹配 → 装货站(10) / 卸货站(20)；
 *         ③ 都判不出来时按位置兜底：首站装货站(10)、末站卸货站(20)、其余按中转站(0)；
 *     - 交接类型（handover_type）由「节点性质 + 打卡阶段」共同决定，故每个阶段至多一张单：
 *         · 装货站：出发 → 装货单(10)；到达不出单（车到此就是来装货的，没有货可卸）；
 *         · 卸货站：到达 → 卸货单(20)；出发不出单（卸完空车离场）；
 *         · 中转站：既可能卸货也可能装货 → 到达记卸货(20)、出发记装货(10)，两阶段都出单。
 *     - 单据号 HC-{任务号日期}-{流水}-{L|U}{同类型单序}（L 装货 / U 卸货，按打卡先后连续编号）。
 *
 *   打卡回写（submitCheckinStep）：① 本步有单据时回写交接单（实际数量 / 双方签名及签名时间 /
 *     交接时间 / 经纬度 / 关联订单 / 单据状态置 20 已交接）；② 任务点位（log_task_node_time）
 *     写实际到达/出发时间，并同时把本次打卡位置（到达/出发经纬度）记在本点位行上；
 *     ③ 回填任务级实际装货 / 卸货时间（首站出发打卡 = 装货完成、末站到达打卡 = 送达完成）；
 *     ④ 推进运输任务的当前节点与进度，全部打卡完成后任务置「已完成(30)」——
 *     因此下次进入位置打卡即为下一站/下一阶段的打卡。
 *
 *   注：打卡位置不写 log_task_track（202/14 行驶轨迹）——该表是 GPS 采集的行驶轨迹，
 *       被车辆轨迹监控 / 轨迹回放 / 里程统计消费，混入打卡点会污染轨迹线与里程数据。
 *
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method resolveCheckinStep   - 解析当前应打的卡：任务 / 节点 / 阶段(到达|出发) / 交接类型 / 关联订单 / 进度
 * @method ensureStepDoc        - 本步需要交接单但库里还没有时，按节点与订单信息当场补建一条（幂等）
 * @method getHandoverFields    - 取交接单属性表单的字段配置（**来自数据库 cx_fld**）
 * @method toHandoverAtt        - 交接单行 → 表单值（只取字段配置里的真实列）
 * @method handoverCols         - 表单值 → 可提交的真实列（白名单 + 按库配置转型）
 * @method submitHandoverDoc    - 回写交接单（按传入列更新）
 * @method submitCheckinStep    - 提交一次打卡（交接单 + 节点时间 + 轨迹 + 任务推进）
 *
 * 实体说明（schema: zgis）：
 *   - log_handover_doc   (202/33) 装卸货交接单：字段集合与全部配置（中文名/显示类型/顺序/必填/可编辑/默认值）
 *                                 一律取自数据库字段配置表 cx_fld（99/5），改库配置即改表单，代码不手写字段表；
 *   - log_task_node_time (202/17) 任务节点时间：act_arrive_time 到达 / act_load_time 装货 / act_depart_time 出发；
 *   - log_route_node     (202/12) 路线节点明细：is_load 装货点 / is_unload 卸货点（交接类型的首要依据）；
 *   - log_order_task(10) + log_order(8) 订单任务关联与运输订单：关联订单 / 订单编号 / 计划数量 / 批次号。
 *
 * 注：方法名统一加 Handover / Checkin 前缀，避免与其他模块的同名方法在 uni.$g.api 上互相覆盖。
 *
 * 修改记录:
 * 26-10-12     毛健康      初始创建（对接 log_handover_doc）
 * 26-10-13     毛健康      字段中文名对齐 cx_fld（99/5）：司机签名→承运方签名、交接人签名→对手方签名；
 *                       交接类型 / 差异等级补 tabname（底层 cx2-fld 只按 tabname+colname 取字典）
 * 26-10-13     毛健康      字段一律使用数据库真实列名（handover_type/batch_no/dock_no/order_no/plan_qty/
 *                       actual_qty/damaged_qty/diff_rate/diff_level/cargo_status/temp_value/handover_time/
 *                       driver_sign/counterpart_sign/remark），读取模型与提交入参同步
 * 26-10-14     毛健康      字段配置改为「数据库驱动」：getHandoverFields 改从 cx_fld 读取（utils/DbFields.js）
 * 26-10-14     毛健康      新增 ensureHandoverDoc：后台预生成交接单存在遗漏时按当前节点当场补建（幂等）
 * 26-10-14     毛健康      打卡模型重排：由「按任务当前节点挑一张单据」改为「按节点序列 + 打卡阶段
 *                       (到达/出发) 解析当前应打的卡」，一站两次打卡（首站只出发、末站只到达）；
 *                       交接类型改由 log_route_node.is_load/is_unload + 订单 send_node/recv_node 自动判定；
 *                       关联订单（order_id/order_no/计划数量/批次）由 log_order_task + log_order 带入；
 *                       新增 submitCheckinStep：一次提交写节点时间 + 交接单 + 轨迹并推进任务当前节点，
 *                       任务打卡全部完成后置已完成(30)；移除按当前节点名挑单的 getHandoverDocs/pickHandoverDoc
 * 26-10-14     毛健康      交接类型改为「节点性质 + 打卡阶段」共同决定：中转站(is_load=0 且 is_unload=0
 *                       的中间站)既可能卸货也可能装货 → 到达出卸货单、出发出装货单（原实现中转站不出单）；
 *                       单据号改为按打卡先后对同类型单据连续编号（L/U 各自从 1 递增）
 * 26-10-14     毛健康      位置（节点）信息查不到时给默认值：log_node_info 存在缺记录的情况，
 *                       getTaskNodes 的 nodeName 由「空串」兜底为「节点{node_id}」，
 *                       保证页面「打卡节点」有值、提交时拼接的 node_name 不为空
 * 26-10-15     毛健康      修复打卡提交报「NumberFormatException: For input string: "null"」：
 *                       根因是提交了 JS null 给数值列（服务端 DataSvr 会把属性值文本化成
 *                       字面量 "null"，numeric / bigint 列随后 Double.parseDouble("null") 抛错）。
 *                       ① submitHandoverDoc 过滤 null / undefined / NaN 的键，不生成这些更新列；
 *                       ② ensureStepDoc 的 route_id（bigint，任务未配路线时为 null）与 order_id /
 *                              plan_qty（取不到值时）改为整列不写；
 *                       ③ submitCheckinStep 的经纬度先校验有效（NaN 直接提示重试），
 *                              order_id 取不到时不写，推进任务的 current_node_id 取不到时不写；
 *                       ④ 交出字段的白名单过滤逻辑收敛到 submitHandoverDoc 一处。
 * 26-10-15     毛健康      位置打卡提交数据修复（4 项）：
 *                       ① 交接完成时间不再在 toHandoverAtt 回填时预置「进入页面时刻」——
 *                              原实现会把进页面时间当交接时间落库，且可能早于双方签名时间
 *                              （库中已出现异常数据），改由提交时统一写入提交时刻；
 *                       ② 关联订单兜底：任务在 log_order_task 无关联记录时，按节点名匹配订单
 *                              （取货节点=首站 且 送货节点=末站 完全匹配；其次首站唯一命中），
 *                              解决 order_id / order_no / plan_qty / batch_no 带入为空的问题；
 *                       ③ buildStep 兼容 ctx.task 的两种结构（查库原始行 task_no / 步骤对象 taskNo），
 *                              修正提交后重算下一步时 docNo 退化的问题；
 *                       ④ 写轨迹点带上打卡阶段（phase），配合 log_task_track 新增的
 *                              rec_type / checkin_phase 区分「打卡留痕」与「GPS 轨迹」。
 * 26-10-16     毛健康      位置打卡留痕改落「任务点位」，轨迹表回归纯 GPS：
 *                       ① writeNodeTime 写节点实际时间时，同步把本次打卡位置写入该点位行的
 *                              act_arrive_longitude/latitude（到达）或 act_depart_longitude/latitude
 *                              （出发），定位无效时整列不写；
 *                       ② 不再向 log_task_track 写打卡点（原先混存会污染车辆轨迹监控 / 轨迹回放 /
 *                              里程统计的轨迹线），rec_type / checkin_phase 两列已由
 *                              doc/sql/位置打卡-点位留痕改表.sql 回滚；
 *                       ③ 新增 writeTaskActualTime：打卡回填任务级实际装货 / 卸货时间
 *                              （首站出发打卡 = 装货完成 → actual_load_time，末站到达打卡 =
 *                              送达完成 → actual_unload_time；两列此前一直无人写入）。
 * 26-10-16     毛健康      修复打卡提交报「违反检查约束 ck_handover_signed」：
 *                       根因——打卡提交会把交接单收口为「已交接(20)」，库约束要求
 *                       doc_status=20 时 driver_sign / counterpart_sign / driver_sign_time /
 *                       counterpart_sign_time / handover_time 全部非空；而 cx_fld 里这几列配的是
 *                       可空（平台端有「待签名(10)」草稿，不能全局改必填），页面必填校验放过了
 *                       双方签名 ⇒ 提交时才被数据库拦下、用户看到的是 PSQLException。
 *                       ① getHandoverFields 页面级把「承运方签名 / 对手方签名」置为必填
 *                              （不动库配置、不影响平台端），未签名时页面即提示；
 *                       ② submitCheckinStep 兜底：签名缺失抛可读错误，签名时间缺失按打卡时刻补记，
 *                              不让数据库约束违例冒到用户面前。
 */

const MAJOR = 202              // 业务主类型（物流）
const MINOR_HANDOVER = 33      // 装卸货交接单实体 log_handover_doc
const MINOR_TASK = 9           // 运输任务实体 log_transport_task
const MINOR_NODE_TIME = 17     // 任务节点时间实体 log_task_node_time
const MINOR_NODE = 2           // 仓库中转站实体 log_node_info（节点名 / 坐标）
const MINOR_ROUTE_NODE = 12    // 路线节点明细实体 log_route_node（节点装卸属性 is_load / is_unload）
const MINOR_ORDER = 8          // 运输订单实体 log_order（订单信息：编号 / 收发节点 / 批次 / 数量）
const MINOR_ORDER_TASK = 10    // 订单任务关联实体 log_order_task（任务 ↔ 订单 及本任务分配数量）

/** 交接单表名（下拉字段按 tabname + colname 取字典用） */
const TABNAME = 'log_handover_doc'

/** 交接类型（cx_fldvalue：10 装货 / 20 卸货）；站点性质另用 0 表示中转站（非字典值，仅内部判定与页面展示用） */
const TYPE_LOAD = 10
const TYPE_UNLOAD = 20
const TYPE_TRANSIT = 0
/** 单据状态（cx_fldvalue：10 待签名 / 20 已交接） */
const DOC_STATUS_WAIT = 10
const DOC_STATUS_DONE = 20
/** 运输任务已完成状态（task_status：10 待执行 / 20 执行中 / 30 已完成） */
const TASK_STATUS_DONE = 30

/** 打卡阶段：到达 / 出发 */
const PHASE_ARRIVE = '到达'
const PHASE_DEPART = '出发'

/** 可写列（与 log_handover_doc 真实列名一致；含 order_id——该列不在表单里，由订单信息自动带入） */
const WRITE_COLS = ['handover_type', 'code', 'batch_no', 'dock_no', 'order_id', 'order_no', 'plan_qty',
  'actual_qty', 'damaged_qty', 'diff_rate', 'diff_level', 'cargo_status', 'temp_value',
  'driver_sign', 'counterpart_sign', 'remark', 'longitude', 'latitude', 'doc_status',
  'driver_sign_time', 'counterpart_sign_time', 'handover_time']

// 表单字段一律取自数据库字段配置表 cx_fld（通用读取/转换逻辑见 utils/DbFields.js）
import { queryFormFields, toFormValues, toCols, timeStr, dateStr, isEmptyValue } from '../utils/DbFields.js'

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
 * 通用查询（本模块全部走真实实体）
 * @param {Number} minor - 实体小类编号
 * @param {Array} [args] - 查询条件
 * @param {String} [orderby] - 排序
 * @returns {Promise<Array>} 行数组
 */
function queryRows(minor, args, orderby)
{
  const opts = { args: args || [] }
  if (orderby)
  {
    opts.orderby = orderby
  }
  return uni.cxapp.DataSvr.query(MAJOR, minor, opts).then(toList)
}

/**
 * 时间格式化：兼容 Date 对象与 ISO 字符串，输出 YYYY-MM-DD HH:mm
 * @param {Date|String} v - 时间值
 * @returns {String} 格式化后的时间，无效值返回空串
 */
function fmtTime(v)
{
  if (!v) return ''
  const d = v instanceof Date ? v : new Date(v)
  if (isNaN(d.getTime())) return String(v)
  const p = function (n) { return ('0' + n).slice(-2) }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes())
}

/**
 * 判断时间列是否已有值（库里存的是 timestamptz，取回来是 Date）
 * @param {*} v - 时间值
 * @returns {Boolean} 是否已打卡
 */
function hasTime(v)
{
  return v !== null && v !== undefined && String(v).trim() !== ''
}

/**
 * 按库配置把字典值翻成展示文案（交接类型 / 差异等级 / 单据状态等）
 * 文案同样来自数据库（cx_fldvalue），不再在代码里写死
 * @param {String} colname - 列名
 * @param {*} v - 字典值
 * @returns {String} 展示文案，取不到时为空串
 */
function dictText(colname, v)
{
  const mgr = uni.cxapp && uni.cxapp.fldvalue
  if (!mgr || typeof mgr.queryFldValueDispc !== 'function')
  {
    return ''
  }
  return mgr.queryFldValueDispc(TABNAME, colname, v) || ''
}

/**
 * 交接单原始行 → 页面可用结构
 * @param {Object} r - log_handover_doc 行数据
 * @returns {Object} 归一化后的交接单对象
 */
function mapDoc(r)
{
  // 键一律使用 log_handover_doc 的真实列名；xxxText 为页面展示用的派生文案
  return {
    id: r.id,
    doc_no: r.doc_no || '',
    task_id: r.task_id,
    task_no: r.task_no || '',
    route_id: r.route_id,
    node_id: r.node_id,
    node_name: r.node_name || '',
    seq: r.seq,
    handover_type: r.handover_type,
    handoverTypeText: dictText('handover_type', r.handover_type) || '—',
    code: r.code || '',
    batch_no: r.batch_no || '',
    dock_no: r.dock_no || '',
    order_id: r.order_id,
    order_no: r.order_no || '',
    plan_qty: r.plan_qty == null ? '' : String(r.plan_qty),
    actual_qty: r.actual_qty == null ? '' : String(r.actual_qty),
    damaged_qty: r.damaged_qty == null ? '' : String(r.damaged_qty),
    diff_rate: r.diff_rate == null ? '' : String(r.diff_rate),
    diff_level: r.diff_level,
    diffLevelText: dictText('diff_level', r.diff_level),
    cargo_status: r.cargo_status || '',
    temp_value: r.temp_value == null ? '' : String(r.temp_value),
    driver_sign: r.driver_sign || '',
    driver_sign_time: fmtTime(r.driver_sign_time),
    counterpart_sign: r.counterpart_sign || '',
    counterpart_sign_time: fmtTime(r.counterpart_sign_time),
    handover_time: fmtTime(r.handover_time),
    longitude: r.longitude,
    latitude: r.latitude,
    doc_status: r.doc_status,
    docStatusText: dictText('doc_status', r.doc_status),
    remark: r.remark || ''
  }
}

/**
 * 按任务编号取运输任务原始行
 * @param {String} taskNo - 任务编号（如 YS20260923001）
 * @returns {Promise<Object|null>} 任务行，未找到返回 null
 */
function getTaskRow(taskNo)
{
  return queryRows(MINOR_TASK, [['task_no', '=', taskNo, 'and']]).then(function (list)
  {
    return list.length ? list[0] : null
  })
}

/**
 * 取任务的订单列表（含本任务分配数量）
 * 订单信息优先来自 log_order_task（任务 ↔ 订单 + qty）与 log_order（订单编号 / 收发节点 / 批次 / 单位）；
 * 任务在 log_order_task 里没有关联记录（后台漏配）时，按节点名兜底匹配（见 matchOrdersByNodes）。
 * @param {Number|String} taskId - 任务ID
 * @param {Array} [nodes] - getTaskNodes 的返回值（兜底匹配用；按 seq 升序）
 * @returns {Promise<Array>} [{ orderId, orderNo, planQty, batchNo, unit, sendNode, recvNode, customer }]
 */
function getTaskOrders(taskId, nodes)
{
  return queryRows(MINOR_ORDER_TASK, [['task_id', '=', taskId, 'and']]).then(function (links)
  {
    if (links.length)
    {
      // 订单表数据量小，按 id 逐条取回后本地组装，避免多值 IN 条件的序列化歧义
      return Promise.all(links.map(function (l)
      {
        if (l.order_id == null)
        {
          return { orderId: null, orderNo: '', planQty: '', batchNo: '', unit: '', sendNode: '', recvNode: '', customer: '' }
        }
        return queryRows(MINOR_ORDER, [['id', '=', l.order_id, 'and']]).then(function (rows)
        {
          const o = rows[0] || {}
          return {
            orderId: l.order_id,
            orderNo: o.order_no || '',
            // 计划数量取「本任务分配数量」（log_order_task.qty），取不到再退回订单总量
            planQty: l.qty == null ? (o.quantity == null ? '' : String(o.quantity)) : String(l.qty),
            batchNo: o.batch_no || '',
            unit: o.unit || '',
            sendNode: o.send_node || '',
            recvNode: o.recv_node || '',
            customer: o.customer_name || ''
          }
        })
      }))
    }
    // 兜底：任务在 log_order_task 里无关联记录时，按节点名匹配订单（口径同交接类型判定）
    return matchOrdersByNodes(nodes)
  })
}

/**
 * 按任务节点名兜底匹配关联订单（log_order_task 无关联记录时使用）
 * 规则从严到宽，避免带错单：① 取货节点 = 首站 且 送货节点 = 末站（完全匹配）；
 * ② 取货节点 = 首站 且唯一命中；都匹配不到时返回空数组（不臆造订单）。
 * @param {Array} nodes - getTaskNodes 的返回值（按 seq 升序）
 * @returns {Promise<Array>} 订单信息数组（结构同 getTaskOrders）
 */
function matchOrdersByNodes(nodes)
{
  const list = nodes || []
  const names = list
    .map(function (n) { return String(n.nodeName || '').trim() })
    .filter(function (x) { return !!x })
  if (!names.length)
  {
    return Promise.resolve([])
  }
  const first = names[0]
  const last = names[names.length - 1]
  // 订单表数据量小：整体取出后本地匹配，避免多值 IN 条件的序列化歧义
  return queryRows(MINOR_ORDER, [['id', '>', 0, 'and']]).then(function (rows)
  {
    const all = (rows || []).map(function (o)
    {
      return {
        orderId: o.id,
        orderNo: o.order_no || '',
        planQty: o.quantity == null ? '' : String(o.quantity),
        batchNo: o.batch_no || '',
        unit: o.unit || '',
        sendNode: o.send_node || '',
        recvNode: o.recv_node || '',
        customer: o.customer_name || ''
      }
    })
    const exact = all.filter(function (o)
    {
      return o.sendNode && o.recvNode && o.sendNode === first && o.recvNode === last
    })
    if (exact.length)
    {
      return exact
    }
    const bySend = all.filter(function (o) { return o.sendNode && o.sendNode === first })
    return bySend.length === 1 ? bySend : []
  })
}

/**
 * 取任务的节点序列（合并任务节点时间 + 节点信息 + 路线节点明细）
 * 节点序列以 log_task_node_time 为准（task_id + seq 唯一），与交接单的 seq 同口径
 * @param {Object} task - 运输任务原始行（需含 id / route_id）
 * @returns {Promise<Array>} 节点数组（按 seq 升序）
 */
function getTaskNodes(task)
{
  const t = task || {}
  return Promise.all([
    queryRows(MINOR_NODE_TIME, [['task_id', '=', t.id, 'and']], 'seq ASC'),
    queryRows(MINOR_NODE, [['id', '>', 0, 'and']]),
    t.route_id ? queryRows(MINOR_ROUTE_NODE, [['route_id', '=', t.route_id, 'and']]) : Promise.resolve([])
  ]).then(function (res)
  {
    const nodeMap = {}
    ;(res[1] || []).forEach(function (n) { nodeMap[String(n.id)] = n })
    const flagMap = {}
    ;(res[2] || []).forEach(function (r) { flagMap[String(r.node_id)] = r })

    const rows = (res[0] || []).slice().sort(function (a, b) { return (a.seq || 0) - (b.seq || 0) })
    const last = rows.length - 1
    return rows.map(function (r, i)
    {
      const info = nodeMap[String(r.node_id)] || {}
      const flag = flagMap[String(r.node_id)] || {}
      return {
        id: r.id,
        seq: r.seq,
        node_id: r.node_id,
        // 节点信息（位置信息）查不到时给默认名称：log_node_info 存在缺记录的情况，
        // 名称取空会让页面显示「—」、提交时的 node_name 也是空串，故兜底为「节点{id}」
        nodeName: info.node_name || ('节点' + r.node_id),
        isFirst: i === 0,
        isLast: i === last,
        // 路线节点明细的装卸属性（路线未配置时为 null，交由订单信息判定）
        isLoad: flag.is_load == null ? null : Number(flag.is_load),
        isUnload: flag.is_unload == null ? null : Number(flag.is_unload),
        arrive: r.act_arrive_time || null,
        load: r.act_load_time || null,
        depart: r.act_depart_time || null,
        planArrive: fmtTime(r.plan_arrive_time)
      }
    })
  })
}

/**
 * 由任务号解析出「日期 + 流水」，用于生成交接单号
 * 规则与后台预生成一致：YS20261013001 → { date: '20261013', serial: '001' }
 * @param {String} taskNo - 运输任务编号
 * @returns {{date:String,serial:String}} 解析结果，格式不符时两项均为空串
 */
function parseTaskNo(taskNo)
{
  const m = /^YS(\d{8})(\d{3})$/.exec(String(taskNo || ''))
  if (!m)
  {
    return { date: '', serial: '' }
  }
  return { date: m[1], serial: m[2] }
}

/**
 * 生成交接单号（沿用后台预生成的命名规则）
 * 形如 HC-20261013-001-L2（装货 · 第 2 个装货站）/ HC-20261013-001-U1（卸货 · 第 1 个卸货站）
 * 序号取「同类型节点中不晚于本站的数量」，与库中存量单据（L1/L2/U1/U2）一致
 * @param {String} taskNo - 运输任务编号
 * @param {Number} ordinal - 同类型站序（从 1 开始）
 * @param {Number} docType - 交接类型（10 装货 / 20 卸货）
 * @returns {String} 交接单号
 */
function buildDocNo(taskNo, ordinal, docType)
{
  const p = parseTaskNo(taskNo)
  const date = p.date || dateStr(new Date()).replace(/-/g, '')
  const serial = p.serial || '001'
  return 'HC-' + date + '-' + serial + '-' + (docType === TYPE_UNLOAD ? 'U' : 'L') + (ordinal || 1)
}

/**
 * 按订单信息（收发节点）判定本站点的交接类型
 * 「订单的取货节点」即装货点，「订单的送货节点」即卸货点——与后台生成预置单据的口径一致
 * @param {Array} orders - getTaskOrders 的返回值
 * @param {String} nodeName - 节点名称
 * @returns {Number|null} 10 装货 / 20 卸货；匹配不到返回 null
 */
function matchTypeByOrder(orders, nodeName)
{
  const name = String(nodeName || '').trim()
  if (!name)
  {
    return null
  }
  const send = (orders || []).find(function (o) { return String(o.sendNode || '').trim() === name })
  if (send)
  {
    return TYPE_LOAD
  }
  const recv = (orders || []).find(function (o) { return String(o.recvNode || '').trim() === name })
  if (recv)
  {
    return TYPE_UNLOAD
  }
  return null
}

/**
 * 判定某节点的性质（装货站 / 卸货站 / 中转站 / 未定）
 * 优先级：① 路线节点明细的 is_load / is_unload（最权威）→ ② 订单的收发节点 → ③ 首末站兜底
 * 路线既没配装卸属性、订单也对照不上、又不在首末站的中间站，按「中转站」处理：
 * 中转站既可能卸货也可能装货，故到达记卸货、出发记装货（见 docTypeOfPhase）。
 * @param {Object} node - 节点对象（需含 isLoad / isUnload / isFirst / isLast / nodeName）
 * @param {Array} orders - getTaskOrders 的返回值
 * @returns {Number} 10 装货站 / 20 卸货站 / 0 中转站
 */
function resolveNodeType(node, orders)
{
  if (node.isLoad === 1)
  {
    return TYPE_LOAD
  }
  if (node.isUnload === 1)
  {
    return TYPE_UNLOAD
  }
  const byOrder = matchTypeByOrder(orders, node.nodeName)
  if (byOrder)
  {
    return byOrder
  }
  // 无路线节点配置也无订单可对照时，按位置兜底：首站装货、末站卸货、其余为中转站
  if (node.isFirst)
  {
    return TYPE_LOAD
  }
  if (node.isLast)
  {
    return TYPE_UNLOAD
  }
  return TYPE_TRANSIT
}

/**
 * 某节点需要打卡的阶段
 * 一站两次打卡（到达 + 出发）；首站无需「到达」（车本就停在这里）、末站无需「出发」（送达即结束）
 * @param {Object} node - 节点对象
 * @returns {Array<String>} 阶段数组（['出发'] / ['到达','出发'] / ['到达']）
 */
function phasesOf(node)
{
  if (node.isFirst)
  {
    return [PHASE_DEPART]
  }
  if (node.isLast)
  {
    return [PHASE_ARRIVE]
  }
  return [PHASE_ARRIVE, PHASE_DEPART]
}

/**
 * 取某节点某阶段已记录的实际时间
 * @param {Object} node - 节点对象
 * @param {String} phase - 到达 / 出发
 * @returns {*} 时间值（未打卡为空）
 */
function phaseTime(node, phase)
{
  return phase === PHASE_ARRIVE ? node.arrive : node.depart
}

/**
 * 某阶段需要出的交接单类型
 * 交接类型由「节点性质 + 打卡阶段」共同决定，故每个阶段至多一张单：
 *   · 装货站：出发出装货单（装完货走车）；到达不出单（车到此就是来装货的，没有货可卸）；
 *   · 卸货站：到达出卸货单（到点卸货）；出发不出单（卸完空车离场）；
 *   · 中转站：既可能卸货也可能装货 → 到达记卸货、出发记装货，两阶段都出单。
 * @param {Number} nodeType - 节点性质（10 装货站 / 20 卸货站 / 0 中转站）
 * @param {String} phase - 到达 / 出发
 * @returns {Number|null} 需要时返回交接类型（10/20），不需要返回 null
 */
function docTypeOfPhase(nodeType, phase)
{
  if (nodeType === TYPE_LOAD)
  {
    return phase === PHASE_DEPART ? TYPE_LOAD : null
  }
  if (nodeType === TYPE_UNLOAD)
  {
    return phase === PHASE_ARRIVE ? TYPE_UNLOAD : null
  }
  if (nodeType === TYPE_TRANSIT)
  {
    return phase === PHASE_ARRIVE ? TYPE_UNLOAD : TYPE_LOAD
  }
  return null
}

/**
 * 为本步挑出对应的订单信息
 * 装货单优先匹配订单的取货节点（send_node），卸货单优先匹配送货节点（recv_node）；
 * 匹配不到时退回该任务的第一张订单
 * @param {Array} orders - getTaskOrders 的返回值
 * @param {Object} node - 节点对象
 * @param {Number|null} docType - 本步交接类型（10 装货 / 20 卸货）
 * @returns {Object|null} 订单信息
 */
function pickOrderForNode(orders, node, docType)
{
  const list = orders || []
  if (!list.length)
  {
    return null
  }
  const name = String((node && node.nodeName) || '').trim()
  if (name && docType === TYPE_LOAD)
  {
    const loadHit = list.find(function (o) { return String(o.sendNode || '').trim() === name })
    if (loadHit) return loadHit
  }
  if (name && docType === TYPE_UNLOAD)
  {
    const unloadHit = list.find(function (o) { return String(o.recvNode || '').trim() === name })
    if (unloadHit) return unloadHit
  }
  if (name)
  {
    const anyHit = list.find(function (o)
    {
      return String(o.sendNode || '').trim() === name || String(o.recvNode || '').trim() === name
    })
    if (anyHit) return anyHit
  }
  return list[0]
}

/**
 * 由「任务 + 节点 + 订单 + 已知单据」组装当前打卡步骤
 * 纯计算（不查库）：resolveCheckinStep 与打卡提交后的重算共用，
 * override 用于把「刚刚打完的这一卡」标记为已完成（提交后据此得出下一步）。
 * @param {Object} ctx - { task, nodes, orders, docs }
 * @param {Object} [override] - { seq, phase, time }（刚打完的这一步）
 * @returns {Object} 打卡步骤对象
 */
function buildStep(ctx, override)
{
  const c = ctx || {}
  const task = c.task || {}
  const nodes = c.nodes || []
  const orders = c.orders || []
  const docs = c.docs || []
  // 兼容两种 ctx.task 结构：查库原始行（task_no）与 buildStep 返回的步骤对象（taskNo）
  const taskNo = task.task_no || task.taskNo || ''

  // 节点性质（10 装货站 / 20 卸货站 / 0 中转站）
  const typeMap = {}
  nodes.forEach(function (n)
  {
    typeMap[n.seq] = resolveNodeType(n, orders)
  })

  // 展开为「打卡步骤」序列：一站两次（首站只出发、末站只到达）；
  // 单据号按打卡先后对同类型单据连续编号（L 装货 / U 卸货 各自从 1 递增）
  const steps = []
  let nLoad = 0
  let nUnload = 0
  nodes.forEach(function (n)
  {
    phasesOf(n).forEach(function (phase)
    {
      const docType = docTypeOfPhase(typeMap[n.seq], phase)
      let docNo = ''
      if (docType === TYPE_LOAD)
      {
        nLoad += 1
        docNo = buildDocNo(taskNo, nLoad, TYPE_LOAD)
      }
      else if (docType === TYPE_UNLOAD)
      {
        nUnload += 1
        docNo = buildDocNo(taskNo, nUnload, TYPE_UNLOAD)
      }
      const hit = override && Number(override.seq) === Number(n.seq) && override.phase === phase
      steps.push({
        seq: n.seq,
        node: n,
        phase: phase,
        nodeType: typeMap[n.seq],
        docType: docType,
        docNo: docNo,
        time: hit ? override.time : phaseTime(n, phase)
      })
    })
  })

  const totalSteps = steps.length
  const doneSteps = steps.filter(function (s) { return hasTime(s.time) }).length
  const curIdx = steps.findIndex(function (s) { return !hasTime(s.time) })
  const done = curIdx === -1
  // 全部完成时落在最后一个节点上（供任务当前节点收口）
  const cur = done ? steps[steps.length - 1] : steps[curIdx]

  return {
    task: { id: task.id, taskNo: taskNo, routeId: task.route_id },
    nodes: nodes,
    orders: orders,
    docs: docs,
    seq: cur.seq,
    node: cur.node,
    nodeIndex: nodes.indexOf(cur.node) + 1,
    nodeCount: nodes.length,
    phase: cur.phase,
    nodeType: cur.nodeType,
    docType: cur.docType,
    docNo: cur.docNo,
    doc: cur.docType == null ? null : (docs.find(function (d)
    {
      return Number(d.seq) === Number(cur.seq) && Number(d.handover_type) === Number(cur.docType)
    }) || null),
    order: pickOrderForNode(orders, cur.node, cur.docType),
    // 本节点各阶段的打卡情况（页面据此显示「到达/出发」是否已打卡）
    nodeSteps: steps.filter(function (s) { return s.seq === cur.seq }).map(function (s)
    {
      return { phase: s.phase, time: fmtTime(s.time), done: hasTime(s.time) }
    }),
    totalSteps: totalSteps,
    doneSteps: doneSteps,
    progress: totalSteps ? Math.round(doneSteps * 100 / totalSteps) : 100,
    done: done,
    next: done ? null : (function ()
    {
      const nx = steps[curIdx + 1]
      return nx ? { seq: nx.seq, nodeName: nx.node.nodeName, phase: nx.phase } : null
    })()
  }
}

/**
 * 解析当前应打的卡
 *
 * 返回当前节点 + 打卡阶段（到达 / 出发）+ 该阶段对应的交接单（可能为 null）+ 关联订单信息，
 * 并给出整体进度；页面按此渲染，提交后再次调用即自动落到下一站 / 下一阶段。
 *
 * @param {String} taskNo - 运输任务编号
 * @returns {Promise<Object|null>} 打卡步骤对象（结构见 buildStep）；任务不存在或无节点数据时返回 null
 */
function resolveCheckinStep(taskNo)
{
  return getTaskRow(taskNo).then(function (task)
  {
    if (!task)
    {
      console.warn('位置打卡：未找到运输任务 ' + taskNo)
      return null
    }
    return Promise.all([
      getTaskNodes(task),
      queryRows(MINOR_HANDOVER, [['task_id', '=', task.id, 'and']])
    ]).then(function (res)
    {
      const nodes = res[0] || []
      if (!nodes.length)
      {
        console.warn('位置打卡：任务 ' + taskNo + ' 无行程节点数据')
        return null
      }
      // 关联订单：优先走 log_order_task；该任务无关联记录时按节点名兜底匹配
      return getTaskOrders(task.id, nodes).then(function (orders)
      {
        return buildStep({
          task: task,
          nodes: nodes,
          orders: orders || [],
          docs: (res[1] || []).map(mapDoc)
        }, null)
      })
    })
  })
}

/**
 * 本步需要装卸货交接单、但库里还没有时当场补建一条（打卡兜底，幂等）
 *
 * 背景：交接单本应由后台在任务创建时按节点预生成，实际存在遗漏；司机打卡时若因缺单而卡住，
 *       按「本节点 + 本阶段应出的单据类型 + 关联订单信息」补建一条，保证打卡流程可走通。
 * 幂等：以 (task_id, seq, handover_type) 判重——库里该三列是唯一索引（uk_handover_point）。
 *
 * @param {Object} step - resolveCheckinStep 的返回值
 * @returns {Promise<Object|null>} 交接单对象；本步不需要单据时返回 null
 */
function ensureStepDoc(step)
{
  const s = step || {}
  if (s.docType == null)
  {
    return Promise.resolve(null)
  }
  if (s.doc)
  {
    return Promise.resolve(s.doc)
  }
  const n = s.node || {}
  const o = s.order || null
  const att = {
    doc_no: s.docNo,
    task_id: s.task.id,
    task_no: s.task.taskNo,
    node_id: n.node_id,
    node_name: n.nodeName,
    seq: s.seq,
    handover_type: s.docType,
    doc_status: DOC_STATUS_WAIT
  }
  // route_id 是 bigint 且库中可空：任务未配路线时取不到，**整列不写**
  //（若写 null，服务端会文本化成 "null" 并对 bigint 列 parseDouble 报错）
  if (s.task.routeId !== null && s.task.routeId !== undefined && s.task.routeId !== '')
  {
    att.route_id = s.task.routeId
  }
  // 订单信息带入（关联订单 / 订单编号 / 计划数量 / 批次号）
  // ⚠️ 数值列（order_id / plan_qty）取不到值时不写该键：服务端会把 null 文本化成 "null"，
  //    再对 bigint / numeric 列 parseDouble("null") 会抛 NumberFormatException
  if (o)
  {
    if (o.orderId !== null && o.orderId !== undefined && o.orderId !== '')
    {
      att.order_id = o.orderId
    }
    if (o.orderNo) att.order_no = o.orderNo
    if (o.planQty !== '' && o.planQty != null)
    {
      const planQty = Number(o.planQty)
      if (!isNaN(planQty)) att.plan_qty = planQty
    }
    if (o.batchNo) att.batch_no = o.batchNo
  }

  return queryRows(MINOR_HANDOVER, [
    ['task_id', '=', s.task.id, 'and'],
    ['seq', '=', s.seq, 'and'],
    ['handover_type', '=', s.docType, 'and']
  ]).then(function (exist)
  {
    if (exist.length)
    {
      return mapDoc(exist[0])
    }
    return uni.cxapp.DataSvr.add(MAJOR, MINOR_HANDOVER, att, 1).then(function (ret)
    {
      const row = (ret && ret.data) ? ret.data : ret
      // 服务端可能只回 id，取不到整行时按任务 + 节点 + 类型回查一次
      if (row && row.id != null && row.doc_no != null)
      {
        return mapDoc(row)
      }
      return queryRows(MINOR_HANDOVER, [
        ['task_id', '=', s.task.id, 'and'],
        ['seq', '=', s.seq, 'and'],
        ['handover_type', '=', s.docType, 'and']
      ]).then(function (rows)
      {
        return rows.length ? mapDoc(rows[0]) : null
      })
    })
  }).catch(function (e)
  {
    console.error('补建交接单失败:', s.task && s.task.taskNo, e)
    return null
  })
}

/**
 * 取装卸货交接单属性表单的字段配置（**来自数据库 cx_fld**）
 * 字段集合 / 中文名 / 显示类型 / 顺序 / 是否必填 / 是否可编辑 / 默认值 全部按库配置，
 * 「交接单表单有哪些字段、哪些必填」改库配置即可，代码不再维护字段表。
 *
 * 下拉字段无需页面注册选项：cx2-fld 渲染 DISP_LIST 时只按 (tabname, colname) 去
 * uni.cxapp.fldvalue 取选项（页面传的 options 会被组件重置为空），而 log_handover_doc
 * 的交接类型 / 差异等级 / 单据状态在 cx_fldvalue 里都有字典，按真实表名即可取到。
 *
 * 页面级覆盖（不动库配置、不影响平台端）：
 *   ① 承运方签名 / 对手方签名：库配置是文本(1)，打卡业务要求手写签名 →
 *      按移动端专属控件 DISP_SIGN 渲染（只改展示形态，不改字段名）；
 *   ② 承运方签名 / 对手方签名置为**必填**：打卡提交会把单据收口为「已交接(20)」，而库约束
 *      ck_handover_signed 要求 doc_status=20 时 driver_sign / counterpart_sign /
 *      driver_sign_time / counterpart_sign_time / handover_time 全部非空。
 *      cx_fld 里这几列配的是可空（平台端存在「待签名(10)」草稿，不能全局改必填），
 *      故只在本页把「双方签名」提升为必填；两个签名时间与交接完成时间由页面/接口自动写入，
 *      不需要人工填写，保持原配置。
 * @returns {Promise<Array>} cx2-form 字段配置数组
 */
function getHandoverFields()
{
  const C = uni.cxapp.CxConst
  return queryFormFields(TABNAME, {
    patch: function (fld)
    {
      if (fld.colname === 'driver_sign' || fld.colname === 'counterpart_sign')
      {
        fld.disptype = C.DISP_SIGN
        fld.nullable = 0
      }
      return fld
    }
  })
}

/**
 * 交接单行 → 表单值（只取字段配置里的真实列）
 * 注：交接完成时间**不在回填时预置当前时间**——预置会把「进入页面时刻」当成交接时间落库，
 *     且可能早于双方签名时间（审计口径错误）；改由提交时统一写入提交时刻（见 submitCheckinStep）。
 * @param {Object} row - 交接单对象（键为 log_handover_doc 真实列名）
 * @param {Array} fields - getHandoverFields 的返回值
 * @returns {Object} 表单值对象
 */
function toHandoverAtt(row, fields)
{
  return toFormValues(row, fields)
}

/**
 * 表单值 → 可提交的真实列（白名单 = 字段配置里的列，值按库配置转型）
 * @param {Object} data - 表单值
 * @param {Array} fields - getHandoverFields 的返回值
 * @returns {Object} 列属性对象
 */
function handoverCols(data, fields)
{
  return toCols(data, fields, { clearEmpty: true })
}

/**
 * 回写交接单（按 ID 更新）
 * 入参键即 log_handover_doc 的真实列名，直接拼接为更新列
 *
 * ⚠️ 值为 null / undefined / NaN 的键一律不提交：服务端 DataSvr 会把属性值文本化后再按
 *    列类型转型，JS null 会变成字面量 "null"，numeric / bigint 列继而执行
 *    Double.parseDouble("null") → NumberFormatException: For input string: "null"。
 * 另外 cols 必须为空时直接跳过更新（不报错），避免「没有任何可更新列」把打卡流程打断。
 * @param {Number|String} docId - 交接单ID
 * @param {Object} payload - 待更新字段（键为库列名）
 * @returns {Promise<Object>} 更新结果
 */
function submitHandoverDoc(docId, payload)
{
  const p = payload || {}
  const att = { id: docId }
  const cols = []
  WRITE_COLS.forEach(function (k)
  {
    const v = p[k]
    if (v === undefined || v === null)
    {
      return
    }
    // 数值列出现 NaN（如 Number("null") / Number(undefined) 的结果）同样不提交
    if (typeof v === 'number' && isNaN(v))
    {
      return
    }
    att[k] = v
    cols.push(k)
  })
  if (!cols.length)
  {
    return Promise.reject(new Error('没有需要更新的交接单字段'))
  }

  return uni.cxapp.DataSvr.update(MAJOR, MINOR_HANDOVER, att, cols.join(','), 1)
}

/**
 * 写任务节点的实际时间与打卡位置（到达 / 出发；出发装货时补记装货时间）
 * 打卡位置与时间同落一条点位行：到达 → act_arrive_longitude / act_arrive_latitude，
 * 出发 → act_depart_longitude / act_depart_latitude（GCJ-02，与交接单经纬度同口径）。
 * 坐标缺失或无效时**整列不写**（服务端会把 null 文本化成 "null" 再对 numeric 列 parseDouble 报错）。
 * @param {Object} node - 节点对象（需含 id / load）
 * @param {String} phase - 到达 / 出发
 * @param {String} time - 打卡时间 YYYY-MM-DD HH:mm:ss
 * @param {Boolean} isLoading - 本步是否装货（出发装货时补记 act_load_time）
 * @param {Object} [geo] - 本次打卡位置 { lng, lat }（GCJ-02）
 * @returns {Promise<Object>} 更新结果
 */
function writeNodeTime(node, phase, time, isLoading, geo)
{
  const att = { id: node.id }
  const cols = []
  const isArrive = phase === PHASE_ARRIVE
  if (isArrive)
  {
    att.act_arrive_time = time
    cols.push('act_arrive_time')
  }
  else
  {
    att.act_depart_time = time
    cols.push('act_depart_time')
    // 出发即装完货发车（装货站出发 / 中转站出发装货），装货时间未记录时补记
    if (isLoading && !hasTime(node.load))
    {
      att.act_load_time = time
      cols.push('act_load_time')
    }
  }
  // 打卡位置：与时间同落本点位行（无有效坐标时不提交该列）
  const hasGeo = !!geo && geo.lng !== null && geo.lng !== undefined &&
    geo.lat !== null && geo.lat !== undefined
  const lng = hasGeo ? Number(geo.lng) : NaN
  const lat = hasGeo ? Number(geo.lat) : NaN
  if (!isNaN(lng) && !isNaN(lat))
  {
    const prefix = isArrive ? 'act_arrive_' : 'act_depart_'
    att[prefix + 'longitude'] = lng
    att[prefix + 'latitude'] = lat
    cols.push(prefix + 'longitude', prefix + 'latitude')
  }

  return uni.cxapp.DataSvr.update(MAJOR, MINOR_NODE_TIME, att, cols.join(','), 1)
}

/**
 * 回填任务级的实际装货 / 卸货时间（log_transport_task）
 * 口径与打卡模型一致：首站「出发」打卡即装完货发车 → actual_load_time；
 * 末站「到达」打卡即送达 → actual_unload_time。两者在一条任务上各只发生一次（打完即过，
 * 不会重复），天然幂等；其余节点（中转站 / 中间卸货站）不改任务级时间。
 * @param {Object} step - 当前打卡步骤（需含 task.id / node.isFirst / node.isLast / phase）
 * @param {String} time - 打卡时间 YYYY-MM-DD HH:mm:ss
 * @returns {Promise<Object|null>} 更新结果；无需回填时返回 null
 */
function writeTaskActualTime(step, time)
{
  const node = step.node || {}
  const att = { id: step.task.id }
  const cols = []
  if (step.phase === PHASE_DEPART && node.isFirst)
  {
    att.actual_load_time = time
    cols.push('actual_load_time')
  }
  else if (step.phase === PHASE_ARRIVE && node.isLast)
  {
    att.actual_unload_time = time
    cols.push('actual_unload_time')
  }
  if (!cols.length)
  {
    return Promise.resolve(null)
  }
  return uni.cxapp.DataSvr.update(MAJOR, MINOR_TASK, att, cols.join(','), 1)
}

/**
 * 提交一次位置打卡
 *
 * 一次提交完成四件事：
 *   ① 本步有交接单时先回写交接单（实际数量 / 破损 / 差异 / 双方签名及其签名时间 / 交接时间 /
 *      经纬度 / 关联订单 / 单据状态置 20 已交接）——写单失败则不改节点时间，可原样重试；
 *   ② 任务点位写实际到达/出发时间（装货站出发时补记装货时间），并同时把本次打卡位置
 *      （到达/出发经纬度）记在本点位行上——打卡位置即点位留痕，不写行驶轨迹表；
 *   ③ 回填任务级实际装货 / 卸货时间（首站出发打卡 = 装货完成、末站到达打卡 = 送达完成）；
 *   ④ 推进运输任务当前节点与进度，全部打卡完成后任务置「已完成(30)」。
 * 这样「本节点本阶段就已经过了」，再次进入位置打卡即为下一站/下一阶段的打卡。
 *
 * @param {String} taskNo - 任务编号
 * @param {Object} payload - 打卡数据
 * @param {Number} [payload.docId] - 本步交接单ID（无单据时不传）
 * @param {Object} [payload.docCols] - 交接单表单列（键为库列名，已过字段白名单）
 * @param {Number} [payload.orderId] - 关联订单ID（表单里不带该列，由页面按解析结果传入）
 * @param {Number|String} [payload.seq] - 本步节点顺序（用于校验页面上的卡是否仍是最新一步）
 * @param {String} [payload.phase] - 打卡阶段（到达 / 出发）
 * @param {Number} payload.lng - 经度（GCJ-02）
 * @param {Number} payload.lat - 纬度（GCJ-02）
 * @param {String} [payload.time] - 打卡时间（不传取当前时间）
 * @returns {Promise<Object>} { step, after, next, done } —— step 为本次打卡的步骤，after 为打卡后的解析结果
 */
function submitCheckinStep(taskNo, payload)
{
  const p = payload || {}
  const time = p.time || timeStr(new Date())

  return resolveCheckinStep(taskNo).then(function (step)
  {
    if (!step)
    {
      throw new Error('未找到任务 ' + taskNo + ' 的行程节点')
    }
    if (p.seq != null && Number(p.seq) !== Number(step.seq))
    {
      // 页面停留期间节点已被推进（如另开一页打过卡），提示重进，避免把时间写到错误节点
      throw new Error('本节点打卡状态已变化，请返回后重新进入')
    }
    if (step.done)
    {
      throw new Error('该任务各节点打卡均已完成')
    }

    // ① 交接单（先写；本步无单据时跳过）
    let chain = Promise.resolve()
    if (step.doc && p.docId != null)
    {
      const lng = Number(p.lng)
      const lat = Number(p.lat)
      if (isNaN(lng) || isNaN(lat))
      {
        throw new Error('定位坐标无效，请点击「获取位置」后重试')
      }
      const docCols = Object.assign({}, p.docCols || {}, {
        longitude: lng,
        latitude: lat,
        doc_status: DOC_STATUS_DONE
      })
      // 关联订单不在表单字段里（disporder=0），由解析结果带入（取不到时不写该键）
      if (p.orderId !== null && p.orderId !== undefined && p.orderId !== '')
      {
        docCols.order_id = p.orderId
      }
      if (docCols.handover_time === undefined || docCols.handover_time === null || docCols.handover_time === '')
      {
        docCols.handover_time = time
      }
      // 单据在本步收口为「已交接(20)」，库约束 ck_handover_signed 要求
      // driver_sign / counterpart_sign / driver_sign_time / counterpart_sign_time / handover_time 全部非空。
      // 这里做业务兜底：签名缺失时给可读提示（否则用户看到的是数据库的 ck_handover_signed 违例）；
      // 签名时间缺失时按打卡时刻补记（页面签名后已自动带入，此处兜住存量数据与异常路径）。
      const signState = Object.assign({}, step.doc || {}, docCols)
      const missingSign = []
      if (isEmptyValue(signState.driver_sign)) missingSign.push('承运方签名')
      if (isEmptyValue(signState.counterpart_sign)) missingSign.push('对手方签名')
      if (missingSign.length)
      {
        throw new Error('装卸货交接单需完成' + missingSign.join('、') + '后才能提交（提交后单据即收口为已交接）')
      }
      if (isEmptyValue(docCols.driver_sign_time)) docCols.driver_sign_time = time
      if (isEmptyValue(docCols.counterpart_sign_time)) docCols.counterpart_sign_time = time
      chain = chain.then(function () { return submitHandoverDoc(step.doc.id, docCols) })
    }

    // ② 任务点位：写实际到达/出发时间 + 本次打卡位置（到达/出发经纬度）
    chain = chain.then(function ()
    {
      return writeNodeTime(step.node, step.phase, time, step.docType === TYPE_LOAD,
        { lng: p.lng, lat: p.lat })
    })

    // ③ 任务级实际时间：首站出发打卡 = 装货完成、末站到达打卡 = 送达完成
    chain = chain.then(function ()
    {
      return writeTaskActualTime(step, time)
    })

    return chain.then(function ()
    {
      // ④ 推进任务：把刚打完的这一卡标记为已完成后重算（不重复查库），落点自动变为下一步
      const after = buildStep(step, { seq: step.seq, phase: step.phase, time: time })
      const cols = {
        current_node: after.node ? after.node.nodeName : '',
        progress: after.done ? 100 : after.progress
      }
      const colNames = ['current_node', 'progress']
      // current_node_id 是 bigint：取不到值时整列不提交（提交 null 会被服务端文本化成
      // "null" 并 parseDouble 报错）；节点收口时该列的「无值」由不更新保底
      const nodeId = after.node ? after.node.node_id : null
      if (nodeId !== null && nodeId !== undefined && nodeId !== '')
      {
        cols.current_node_id = nodeId
        colNames.push('current_node_id')
      }
      if (after.done)
      {
        cols.task_status = TASK_STATUS_DONE
        colNames.push('task_status')
      }
      return uni.cxapp.DataSvr.update(MAJOR, MINOR_TASK, Object.assign({ id: after.task.id }, cols), colNames.join(','), 1)
        .then(function ()
        {
          return { step: step, after: after, next: after.next, done: !!after.done }
        })
    })
  })
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api,
{
  resolveCheckinStep: resolveCheckinStep,
  ensureStepDoc: ensureStepDoc,
  getHandoverFields: getHandoverFields,
  toHandoverAtt: toHandoverAtt,
  handoverCols: handoverCols,
  submitHandoverDoc: submitHandoverDoc,
  submitCheckinStep: submitCheckinStep
})
