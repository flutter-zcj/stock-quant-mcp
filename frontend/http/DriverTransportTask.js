/**
 * DriverTransportTask.js - 司机运输任务真实数据接口（对接实体 log_transport_task）
 * 功能说明：为大蚝产业基础信息平台移动端「司机打卡」相关页面提供运输任务的真实查询与
 *           位置打卡落库能力。数据来源为真实实体（_major=202 / _minor=9 运输任务），
 *           与后台「运输任务」列表口径一致。
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getTransportActiveTasks  - 异步取得司机当前执行中的运输任务（task_status IN (20)）
 * @method getTransportTaskList     - 异步取得运输任务列表（进行中 / 历史）
 * @method getTransportTaskByNo     - 按任务编号异步查询单条运输任务
 * @method getTransportTaskNodes    - 异步取得某任务的行程节点（入参为任务对象，合并节点时间与节点信息）
 * @method getTransportTaskTracks   - 异步取得某任务的行驶轨迹点（GPS 采集的行驶轨迹）
 * @method getTransportNodeLocation - 按节点名异步取得节点坐标（定位失败时的默认位置来源）
 * @method getCheckinType           - 取得打卡类型（仅到达交货点打卡，固定「到达」）
 * @method getTransportStatusText   - 任务状态码转中文
 * @method getTransportDelayText    - 延误等级码转中文
 *
 * 实体说明（schema: zgis）：
 *   - log_transport_task  (202/9)  运输任务：task_no/plate_no/driver_name/route_name/eta/
 *                                  progress/task_status/delay_level/current_node/remark
 *   - log_task_track      (202/14) 行驶轨迹：task_id/plate_no/gps_time/longitude/latitude/...
 *   - log_task_node_time  (202/17) 任务节点时间：task_id/route_id/node_id/seq/计划与实际 装卸到达出发时间
 *   - log_node_info       (202/2)  仓库中转站：node_name/node_type/address/经纬度/联系人/oper_time
 *
 * 注：方法名统一加 Transport / DriverCheckin 前缀，避免与 TaskView.js（司机任务 mock）、
 *     ProcessTask.js（加工任务）等模块的同名方法在 uni.$g.api 上互相覆盖。
 *     打卡的落库动作不在本文件：位置打卡由 DriverHandover.submitCheckinStep 统一完成
 *     （交接单 + 任务点位时间/位置 + 任务级实际时间 + 任务推进）。
 *
 * 修改记录:
 * 26-10-14     毛健康      新增 getTransportNodeLocation：位置打卡页定位失败时的默认位置
 *                       （按任务当前节点名取 log_node_info 的经纬度）
 * 26-10-14     毛健康      getTransportNodeLocation 补回 address（位置说明）：定位失败时的
 *                       默认位置除经纬度外还要有「位置信息」说明，供页面展示与提交使用
 * 26-10-15     毛健康      修复打卡提交报「NumberFormatException: For input string: "null"」：
 *                       submitDriverCheckin 写轨迹时 plate_no（varchar）兜底空串，
 *                       数值列（task_id / longitude / latitude / speed / heading / mileage）
 *                       一律给有效数字、不传 null——服务端会把 null 文本化成 "null"，
 *                       numeric / int 列随后 parseDouble("null") 会抛错。
 * 26-10-15     毛健康      位置打卡提交数据修复（2 项）：
 *                       ① submitDriverCheckin 写轨迹时带 rec_type=20（位置打卡留痕，
 *                              区别于 GPS 采集轨迹）与 checkin_phase（到达/出发）；
 *                              speed / heading / mileage 不再写死 0（无实测值时整列不提交），
 *                              由 log_task_track 新增两列承载（见 doc/sql/位置打卡-轨迹表补列.sql）；
 *                       ② getTransportActiveTasks 增加「按当前登录司机过滤」：优先
 *                              driver_phone = 登录用户手机号，其次 driver_name = 登录用户姓名，
 *                              匹配不到时退回全部在途任务，避免列表空白。
 * 26-10-16     毛健康      位置打卡留痕改落「任务点位」，轨迹表回归纯 GPS：
 *                       ① 移除 submitDriverCheckin（原先每次打卡向 log_task_track 写一个
 *                              定位点）——打卡点与 GPS 采集轨迹混存会污染车辆轨迹监控 / 轨迹回放 /
 *                              里程统计的轨迹线（库中已出现钦州线路里插入武汉坐标的打卡点）；
 *                              打卡位置改由 DriverHandover.submitCheckinStep 写入
 *                              log_task_node_time 的到达/出发经纬度；
 *                       ② getTransportTaskTracks 去掉 rec_type / checkin_phase 读取
 *                              （两列已由 doc/sql/位置打卡-点位留痕改表.sql 回滚），
 *                              现在取到的即纯行驶轨迹。
 */

const MAJOR = 202            // 业务主类型（物流）
const MINOR_TASK = 9         // 运输任务实体 log_transport_task
const MINOR_TRACK = 14       // 行驶轨迹实体 log_task_track
const MINOR_NODE_TIME = 17   // 任务节点时间实体 log_task_node_time
const MINOR_NODE = 2         // 仓库中转站实体 log_node_info

/**
 * 任务状态字典（task_status）
 * 10 待执行 / 20 执行中 / 30 已完成
 */
const TASK_STATUS_TEXT = { 10: '待执行', 20: '执行中', 30: '已完成' }
const TASK_STATUS_TAG = { 10: 'org', 20: 'blue', 30: 'green' }

/**
 * 延误等级字典（delay_level）
 * 0 正常 / 1 预计延误 / 2 严重延误
 */
const DELAY_TEXT = { 0: '正常', 1: '预计延误', 2: '严重延误' }
const DELAY_TAG = { 0: 'gray', 1: 'org', 2: 'red' }

/**
 * 司机打卡关注的任务状态：执行中
 * 与后台约定一致（args 序列化后为 task_status:@:10:@:20:@:1，即 task_status IN (20) AND ...）
 */
const ACTIVE_TASK_STATUS = 20

/**
 * 打卡场景：仅在「到达交货点」时打卡，故打卡类型固定为「到达」
 */
const CHECKIN_TYPE = '到达'

/**
 * 节点类型字典（log_node_info.node_type）
 * 1 配送仓 / 2 中转站 / 3 配送点 / 4 仓储中心
 */
const NODE_TYPE_TEXT = { 1: '配送仓', 2: '中转站', 3: '配送点', 4: '仓储中心' }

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
 * 运输任务原始行 → 页面可用结构
 * @param {Object} r - log_transport_task 行数据
 * @returns {Object} 归一化后的任务对象
 */
function mapTask(r)
{
  const st = r.task_status
  const dl = r.delay_level
  return {
    id: r.id,
    taskNo: r.task_no || '',
    plateNo: r.plate_no || '',
    driverName: r.driver_name || '',
    driverPhone: r.driver_phone || '',
    routeName: r.route_name || '',
    planLoadTime: fmtTime(r.plan_load_time),
    actualLoadTime: fmtTime(r.actual_load_time),
    eta: fmtTime(r.eta),
    progress: r.progress == null ? 0 : r.progress,
    currentNode: r.current_node || '',
    status: st,
    statusText: TASK_STATUS_TEXT[st] || '未知',
    statusTag: TASK_STATUS_TAG[st] || 'gray',
    delayLevel: dl,
    delayText: DELAY_TEXT[dl] || '正常',
    delayTag: DELAY_TAG[dl] || 'gray',
    remark: r.remark || ''
  }
}

/**
 * 按条件查询运输任务
 * @param {Array} args - 查询条件（[字段, 操作符, 值, 连接符]）
 * @returns {Promise<Array>} 原始行数组
 */
function queryTasks(args)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_TASK, {
    args: args,
    init: 0,
    pageno: 1,
    pagesize: 20,
    orderby: 'id desc'
  }).then(toList)
}

/**
 * 取当前登录用户（供司机维度过滤用）
 * 统一走底层 uni.cxapp.UserMethod.getUser()；姓名按项目统一约定
 * （name → namec → username）兜底，取不到时返回空 name / cell
 * @returns {Object} { name, cell }
 */
function currentUser()
{
  try
  {
    const mgr = uni.cxapp && uni.cxapp.UserMethod
    const u = (mgr && typeof mgr.getUser === 'function') ? mgr.getUser() : null
    if (!u)
    {
      return {}
    }
    return {
      name: u.name || u.namec || u.username || '',
      cell: u.cell || u.phone || ''
    }
  }
  catch (e)
  {
    return {}
  }
}

/**
 * 只保留「当前登录司机」的任务
 * 现状：log_transport_task 只有 driver_name / driver_phone，与 cx_user 无映射字段，
 *      故按「登录用户手机号 = driver_phone」优先匹配，其次「登录用户姓名 = driver_name」；
 *      都匹配不到（如管理员账号，或该司机当前无在途任务）时退回全部在途任务，避免列表空白。
 * @param {Array} rows - 已归一化的任务数组
 * @returns {Array} 过滤后的任务数组
 */
function filterByCurrentDriver(rows)
{
  const list = rows || []
  if (!list.length)
  {
    return list
  }
  const u = currentUser()
  const cell = String(u.cell || '').trim()
  const name = String(u.name || '').trim()
  let hit = []
  if (cell)
  {
    hit = list.filter(function (t) { return String(t.driverPhone || '').trim() === cell })
  }
  if (!hit.length && name)
  {
    hit = list.filter(function (t) { return String(t.driverName || '').trim() === name })
  }
  if (!hit.length)
  {
    console.warn('位置打卡：当前登录用户未匹配到司机任务（driver_phone/driver_name 无对应），返回全部在途任务')
    return list
  }
  return hit
}

/**
 * 异步取得司机当前执行中的运输任务
 * 查询条件与后台一致：task_status IN (20)；取回后按当前登录司机过滤（无对应时退回全部）
 * @returns {Promise<Array>} 任务数组（已归一化）
 */
function getTransportActiveTasks()
{
  return queryTasks([['task_status', 'IN', ACTIVE_TASK_STATUS, 'and']])
    .then(function (list) { return filterByCurrentDriver(list.map(mapTask)) })
}

/**
 * 按任务编号异步查询单条运输任务
 * @param {String} taskNo - 任务编号（如 YS20260923001）
 * @returns {Promise<Object|null>} 任务对象，未找到返回 null
 */
function getTransportTaskByNo(taskNo)
{
  return queryTasks([['task_no', '=', taskNo, 'and']]).then(function (list)
  {
    return list.length ? mapTask(list[0]) : null
  })
}

/**
 * 异步取得运输任务列表（「任务查看」页用）
 * @param {String} [scope='active'] - 范围：active 进行中(10 待执行 / 20 执行中) / history 历史(30 已完成)
 * @param {String} [keyword] - 关键字（匹配任务编号 / 车牌 / 司机 / 路线）
 * @returns {Promise<Array>} 任务数组（已归一化）
 */
function getTransportTaskList(scope, keyword)
{
  // 进行中用区间条件而非 IN 多值，避免多值序列化歧义：task_status >= 10 AND task_status < 30
  const args = scope === 'history'
    ? [['task_status', '=', 30, 'and']]
    : [['task_status', '>=', 10, 'and'], ['task_status', '<', 30, 'and']]

  return queryTasks(args).then(function (list)
  {
    let rows = list.map(mapTask)
    const kw = (keyword || '').trim().toLowerCase()
    if (kw)
    {
      rows = rows.filter(function (t)
      {
        return (t.taskNo + t.plateNo + t.driverName + t.routeName).toLowerCase().indexOf(kw) > -1
      })
    }
    return rows
  })
}

/**
 * 异步取得某任务的行程节点（合并节点时间 log_task_node_time 与节点信息 log_node_info）
 * 节点状态判定优先级：
 *   1) 任务已完成(30) → 全部 done
 *   2) 命中任务的 current_node → current，其前 done、其后 pending
 *   3) 兜底按时间判定：已出发=done / 已到达未出发=current / 未到达=pending
 * @param {Object} task - 已归一化的任务对象（需含 id / currentNode / status）
 * @returns {Promise<Array>} 节点数组（按 seq 升序）
 */
function getTransportTaskNodes(task)
{
  const t0 = task || {}
  const taskId = t0.id
  // 节点信息表数据量小，整体取出后本地映射，避免多值 IN 条件的序列化歧义
  return Promise.all([
    uni.cxapp.DataSvr.query(MAJOR, MINOR_NODE_TIME, { args: [['task_id', '=', taskId, 'and']] }).then(toList),
    uni.cxapp.DataSvr.query(MAJOR, MINOR_NODE, { args: [['id', '>', 0, 'and']] }).then(toList)
  ]).then(function (res)
  {
    const times = res[0] || []
    const nodes = res[1] || []
    const nodeMap = {}
    nodes.forEach(function (n) { nodeMap[String(n.id)] = n })

    const sorted = times.slice().sort(function (a, b) { return (a.seq || 0) - (b.seq || 0) })
    const isFinished = Number(t0.status) === 30
    // 用任务当前节点名定位「进行到第几个节点」
    let curIdx = -1
    if (t0.currentNode)
    {
      curIdx = sorted.findIndex(function (t)
      {
        const info = nodeMap[String(t.node_id)] || {}
        return info.node_name === t0.currentNode
      })
    }

    return sorted.map(function (t, i)
    {
      const info = nodeMap[String(t.node_id)] || {}

      let state
      if (isFinished)
      {
        state = 'done'
      }
      else if (curIdx > -1)
      {
        state = i < curIdx ? 'done' : (i === curIdx ? 'current' : 'pending')
      }
      else
      {
        state = t.act_depart_time ? 'done' : (t.act_arrive_time ? 'current' : 'pending')
      }

      return {
        seq: t.seq,
        nodeName: info.node_name || ('节点' + t.node_id),
        nodeType: NODE_TYPE_TEXT[info.node_type] || '',
        address: info.address || '',
        contactPerson: info.contact_person || '',
        contactPhone: info.contact_phone || '',
        planArriveTime: fmtTime(t.plan_arrive_time),
        actArriveTime: fmtTime(t.act_arrive_time),
        planDepartTime: fmtTime(t.plan_depart_time),
        actDepartTime: fmtTime(t.act_depart_time),
        planLoadTime: fmtTime(t.plan_load_time),
        actLoadTime: fmtTime(t.act_load_time),
        operTime: info.oper_time == null ? '' : info.oper_time + ' 分钟',
        state: state
      }
    })
  })
}

/**
 * 异步取得某任务的行驶轨迹点（GPS 采集的行驶轨迹）
 * 注：位置打卡不再向该表写点，故这里取到的即纯行驶轨迹（见 DriverHandover.submitCheckinStep）
 * @param {Number|String} taskId - 任务ID
 * @returns {Promise<Array>} 轨迹点数组（按时间倒序）
 */
function getTransportTaskTracks(taskId)
{
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_TRACK, { args: [['task_id', '=', taskId, 'and']] })
    .then(toList)
    .then(function (list)
    {
      return list
        .map(function (r)
        {
          return {
            id: r.id,
            plateNo: r.plate_no || '',
            gpsTime: fmtTime(r.gps_time),
            lng: r.longitude == null ? null : Number(r.longitude),
            lat: r.latitude == null ? null : Number(r.latitude),
            speed: r.speed == null ? null : Number(r.speed),
            mileage: r.mileage == null ? null : Number(r.mileage)
          }
        })
        .sort(function (a, b) { return String(b.gpsTime).localeCompare(String(a.gpsTime)) })
    })
}

/**
 * 按节点名异步取得节点坐标（定位失败时的默认位置来源）
 * 数据源：log_node_info (202/2) 的 longitude / latitude，坐标系与后台地图一致（GCJ-02）
 * @param {String} nodeName - 节点名称（如 钦州保税港区中转站）
 * @returns {Promise<Object|null>} { nodeName, address, longitude, latitude }；未匹配或坐标为空的节点返回 null
 */
function getTransportNodeLocation(nodeName)
{
  const name = String(nodeName || '').trim()
  if (!name)
  {
    return Promise.resolve(null)
  }
  // 节点表数据量小（<20 行），整体取出后本地按名匹配，避免多值条件的序列化歧义
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_NODE, { args: [['id', '>', 0, 'and']] })
    .then(toList)
    .then(function (list)
    {
      const hit = list.find(function (n) { return String(n.node_name || '').trim() === name })
      if (!hit || hit.longitude == null || hit.latitude == null)
      {
        return null
      }
      return {
        nodeName: hit.node_name || name,
        // 位置说明（地址）：定位失败时作为「默认位置信息」展示，并随提交数据一起带上
        address: hit.address || '',
        longitude: Number(hit.longitude),
        latitude: Number(hit.latitude)
      }
    })
    .catch(function (e)
    {
      console.error('读取节点坐标失败:', nodeName, e)
      return null
    })
}

/**
 * 取得打卡类型（仅在到达交货点打卡，固定「到达」）
 * @returns {String} 打卡类型
 */
function getCheckinType()
{
  return CHECKIN_TYPE
}

/**
 * 任务状态码转中文
 * @param {Number} code - 状态码（10/20/30）
 * @returns {String} 中文状态
 */
function getTransportStatusText(code)
{
  return TASK_STATUS_TEXT[code] || '未知'
}

/**
 * 延误等级码转中文
 * @param {Number} code - 等级码（0/1/2）
 * @returns {String} 中文等级
 */
function getTransportDelayText(code)
{
  return DELAY_TEXT[code] || '正常'
}

/* 注册到 uni.$g.api，供页面统一调用 */
uni.$g = uni.$g || {}
uni.$g.api = uni.$g.api || {}
Object.assign(uni.$g.api,
{
  getTransportActiveTasks: getTransportActiveTasks,
  getTransportTaskList: getTransportTaskList,
  getTransportTaskByNo: getTransportTaskByNo,
  getTransportTaskNodes: getTransportTaskNodes,
  getTransportTaskTracks: getTransportTaskTracks,
  getTransportNodeLocation: getTransportNodeLocation,
  getCheckinType: getCheckinType,
  getTransportStatusText: getTransportStatusText,
  getTransportDelayText: getTransportDelayText
})
