/**
 * GrowthTrend.js - 批次生长趋势（批次上下文/摘要/图表/明细）真实数据接口
 * 功能说明：为大蚝产业基础信息平台移动端「批次生长趋势」页提供批次上下文、顶部摘要指标、
 *           生长趋势图表与采集明细。数据来源：
 *   - 生长数据 aqu_growth_data（_major=201 / _minor=9）：collect_time / avg_shell_length /
 *     avg_weight / meat_rate / meat_weight / sample_count / collector，含冗余展示列 batch_no_disp
 *   - 批次信息 aqu_culture_batch（201/6）：批次号、品种、当前阶段
 *   **三个接口都按「页面传入的当前批次」取数**：以 batch_id（外键）为准，
 *   batch_id 为空的历史行再用 batch_no_disp 的批次号首段兜底；
 *   不传批次时，退回「最近一次有采集数据的批次」（供无上下文的入口使用）。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getBatchContext - 异步取得批次上下文（批次号/品种/阶段/采集次数）
 * @method getTrendSummary - 异步取得顶部摘要指标（平均壳长/平均重量/出肉率环比）
 * @method getTrendDetail  - 异步取得采集明细与图表数据（日期/壳长/体重/出肉率/环比）
 *
 * 参数约定：三个接口均接收同一个批次参数对象 { batchId, batchNo }（任一可为空）。
 *
 * 修改记录:
 * 26-09-14     毛健康      初始创建（本地 mock）
 * 26-10-12     毛健康      改为真实实体 aqu_growth_data + aqu_culture_batch；日期格式化改用 zhpub CxDateUtil
 * 26-10-13     毛健康      改为按「当前所选批次」取数：新增 { batchId, batchNo } 参数；
 *                       过滤口径由「batch_no_disp 整串等于批次号」改为「batch_id 外键优先、
 *                       批次号首段兜底」——原口径会漏掉 batch_no_disp 存了完整展示串
 *                       （如「Z0-B-0918 · 近江牡蛎（成蚝期）」）的记录，导致趋势页永远只有部分数据；
 *                       批次上下文补「批次号 · 品种（阶段）」「采集次数/最近采集」，
 *                       未指定批次时仍退回最近有数据的批次；注册改走 registerApi
 */

import { registerApi } from '../utils/ApiRegistry.js'

const MAJOR = 201          // 业务主类型（养殖）
const MINOR_GROWTH = 9     // 生长数据实体 aqu_growth_data
const MINOR_BATCH = 6      // 养殖批次实体 aqu_culture_batch

/** 趋势明细最多展示的采集次数 */
const MAX_ROWS = 5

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
 * 时间格式化（复用 zhpub CxDateUtil，内部为 dayjs）
 * @param {Date|String} v - 时间值
 * @param {String} [format] - 格式，默认 YYYY-MM-DD
 * @returns {String} 格式化结果
 */
function fmt(v, format)
{
  if (!v) return ''
  return uni.cxapp.CxDateUtil.formatDate(v, format || 'YYYY-MM-DD')
}

/**
 * 数值安全转换
 * @param {*} v - 原值
 * @returns {Number} 数值，无效值返回 0
 */
function toNum(v)
{
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

/**
 * 保留一位小数（用于壳长/出肉率展示）
 * @param {Number} n - 数值
 * @returns {String} 文本
 */
function round1(n)
{
  return String(Math.round(toNum(n) * 10) / 10)
}

/**
 * 批次阶段文本（复用 zhpub 字典 current_stage）
 * @param {*} v - current_stage 值
 * @returns {String} 阶段文本
 */
function stageText(v)
{
  return uni.cxapp.fldvalue.queryFldValueDispc('aqu_culture_batch', 'current_stage', v) || ''
}

/**
 * 批次号「首段」：记录里的 batch_no_disp 是展示串，有的只存批次号（QZ-AQ-2026-0001），
 * 有的存完整展示串（QZ-AQ-2026-0001 · 近江牡蛎（成蚝期）），
 * 统一取 ' · ' 之前的一段，供 batch_id 缺失的历史行做兜底匹配。
 * @param {String} v - batch_no_disp 值
 * @returns {String} 批次号首段
 */
function batchNoHead(v)
{
  const s = String(v === null || v === undefined ? '' : v).trim()
  const i = s.indexOf(' · ')
  return (i > -1 ? s.slice(0, i) : s).trim()
}

/**
 * 批次参数规范化
 * @param {Object} batch - { batchId, batchNo }
 * @returns {{batchId:Number|null, batchNo:String}} 规范化后的批次参数
 */
function normBatch(batch)
{
  const b = batch || {}
  const raw = b.batchId
  const idNum = (raw === null || raw === undefined || raw === '') ? null : Number(raw)
  return {
    batchId: (idNum !== null && !isNaN(idNum)) ? idNum : null,
    batchNo: (b.batchNo || '').trim()
  }
}

/**
 * 拉取「当前批次」的生长数据（按采集时间倒序）
 * 过滤口径：batch_id 外键优先；batch_id 为空的历史行用 batch_no_disp 的批次号首段兜底
 *（禁止整串比对，展示串可能带「· 品种（阶段）」后缀）
 * @param {Object} [batch] - { batchId, batchNo }
 * @returns {Promise<Array>} 生长记录数组（倒序）
 */
function loadGrowth(batch)
{
  const p = normBatch(batch)
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_GROWTH, {
    args: [['id', '>', 0, 'and']],
    orderby: 'collect_time DESC, id DESC'
  })
    .then(toList)
    .then(function (rows)
    {
      const valid = rows.filter(function (r) { return r.collect_time })
      if (p.batchId !== null)
      {
        return valid.filter(function (r)
        {
          if (r.batch_id !== null && r.batch_id !== undefined)
          {
            return Number(r.batch_id) === p.batchId
          }
          return !!p.batchNo && batchNoHead(r.batch_no_disp) === p.batchNo
        })
      }
      if (p.batchNo)
      {
        return valid.filter(function (r) { return batchNoHead(r.batch_no_disp) === p.batchNo })
      }
      // 未指定批次：取最近一条采集数据所属的批次
      if (!valid.length) return []
      const latest = valid[0]
      return valid.filter(function (r) { return Number(r.batch_id) === Number(latest.batch_id) })
    })
    .catch(function (e)
    {
      console.error('查询生长数据失败:', e)
      return []
    })
}

/**
 * 按批次ID查询养殖批次信息（批次号/品种/阶段）
 * @param {Number|String} batchId - 养殖批次ID
 * @returns {Promise<Object|null>} 批次行，未找到返回 null
 */
function loadBatch(batchId)
{
  if (batchId === null || batchId === undefined || batchId === '') return Promise.resolve(null)
  return uni.cxapp.DataSvr.query(MAJOR, MINOR_BATCH, { args: [['id', '=', batchId, 'and']] })
    .then(toList)
    .then(function (rows) { return rows.length ? rows[0] : null })
    .catch(function () { return null })
}

/**
 * 异步取得批次上下文（当前所选批次）
 * 即使该批次暂无采集数据，也会按批次主表带出批次号/品种/阶段（页面据此展示空态）
 * @param {Object} [batch] - { batchId, batchNo }
 * @returns {Promise<Object>} { batch, variety, stage, batchFull, indicators, count, lastDate }
 */
function getBatchContext(batch)
{
  const p = normBatch(batch)
  return loadGrowth(batch).then(function (rows)
  {
    const head = rows[0] || {}
    const targetId = (head.batch_id !== null && head.batch_id !== undefined) ? Number(head.batch_id) : p.batchId
    return loadBatch(targetId).then(function (b)
    {
      const batchNo = (b && b.batch_no) || batchNoHead(head.batch_no_disp) || p.batchNo || '—'
      const variety = (b && b.variety) || ''
      const stage = b ? stageText(b.current_stage) : ''
      return {
        batch: batchNo,
        variety: variety,
        stage: stage,
        // 单行展示文本：批次号 · 品种（阶段），与采集页批次行口径一致
        batchFull: batchNo + (variety ? ' · ' + variety + (stage ? '（' + stage + '）' : '') : ''),
        indicators: '壳长 / 体重 / 出肉率',
        count: rows.length,
        lastDate: rows.length ? fmt(head.collect_time, 'YYYY-MM-DD') : ''
      }
    })
  })
}

/**
 * 异步取得顶部摘要指标（当前所选批次）
 * @param {Object} [batch] - { batchId, batchNo }
 * @returns {Promise<Object>} 摘要对象（avgShell/avgWeight/yieldRatio）
 */
function getTrendSummary(batch)
{
  return loadGrowth(batch).then(function (rows)
  {
    const cur = rows[0]
    const prev = rows[1]
    if (!cur)
    {
      return { avgShell: '—', avgWeight: '—', yieldRatio: '—' }
    }
    // 出肉率环比（与上一次采集相比的百分点差）
    let ratio = '—'
    if (prev)
    {
      const diff = toNum(cur.meat_rate) - toNum(prev.meat_rate)
      ratio = (diff >= 0 ? '+' : '') + round1(diff)
    }
    return {
      avgShell: round1(cur.avg_shell_length),
      avgWeight: String(Math.round(toNum(cur.avg_weight))),
      yieldRatio: ratio
    }
  })
}

/**
 * 异步取得采集明细与图表数据（当前所选批次）
 * @param {Object} [batch] - { batchId, batchNo }
 * @returns {Promise<Object>} { rows, chartData, trendTable } 明细行/图表数据/表格列头
 */
function getTrendDetail(batch)
{
  return loadGrowth(batch).then(function (all)
  {
    // 取最近 MAX_ROWS 次，按时间正序展示
    const picked = all.slice(0, MAX_ROWS).slice().reverse()
    const rows = picked.map(function (r, i)
    {
      const prev = picked[i - 1]
      let mom = '—'
      if (prev)
      {
        const diff = toNum(r.avg_shell_length) - toNum(prev.avg_shell_length)
        mom = (diff >= 0 ? '+' : '') + round1(diff)
      }
      return {
        date: fmt(r.collect_time, 'MM-DD'),
        shell: toNum(r.avg_shell_length),
        weight: toNum(r.avg_weight),
        yield: round1(r.meat_rate) + '%',
        mom: mom,
        cur: i === picked.length - 1
      }
    })

    const chartData = {
      categories: rows.map(function (r) { return r.date }),
      series: [
        { name: '壳长 (cm)', data: rows.map(function (r) { return r.shell }) },
        { name: '体重 (g)', data: rows.map(function (r) { return r.weight }) }
      ]
    }

    return {
      rows: rows,
      chartData: chartData,
      trendTable: {
        heads: rows.map(function (r) { return r.date }),
        today: rows.filter(function (r) { return r.cur }).pop() || rows[rows.length - 1] || null
      }
    }
  })
}

/* 注册到 uni.$g.api（经统一注册器，避免同名方法静默互相覆盖），供页面统一调用 */
registerApi('GrowthTrend', {
  getBatchContext: getBatchContext,
  getTrendSummary: getTrendSummary,
  getTrendDetail: getTrendDetail
})
