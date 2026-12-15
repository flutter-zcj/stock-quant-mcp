/**
 * MineFeedback.js - 意见反馈页数据接口
 * 功能说明：为移动端「意见反馈」页提供提交与「我的反馈」查询，走真实实体 cx_feedback（99/24）。
 *
 * 一、字段口径（cx_fld 驱动）
 *   用户只填三列：标题 title / 问题 content / 联系方式 contact（FORM_KEEP 顺序即表单顺序）；
 *   其余列由系统补齐或后台回填，不进表单：
 *     userid / username 提交人（取当前登录态）、rq 提交日期（当天）、
 *     state 状态（0 提交 / 1 关闭）、replyid 回复人ID（0）、
 *     solution 解决方案 / replyname 回复人 / replyrq 回复日期 / memo 备注 —— 均由后台填写。
 *
 * 二、我的反馈
 *   按 userid 查（登录态无 ID 时退回 username），按 rq / id 倒序；
 *   状态字典取 cx_fldvalue：0 提交（蓝色）、1 关闭（灰色）。
 *
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 方法说明：
 * @method getMineFeedbackFields - 取反馈表单字段配置（只保留用户可填的三列）
 * @method addMineFeedback       - 提交一条反馈（补齐提交人/日期/状态）
 * @method getMineFeedbacks      - 查询当前用户提交过的反馈（含后台回复）
 *
 * 修改记录:
 * 26/10/20     毛健康      初始创建：意见反馈页由「功能建设中」改为真实落库 cx_feedback
 */

import { registerApi } from '../utils/ApiRegistry.js'
import { queryFormFields, toCols, validateRequired, toastRequired, isEmptyValue } from '../utils/DbFields.js'
import { htmlToText } from '../utils/RichHtml.js'

const MAJOR_SYS = 99         // 系统主类型
const MINOR_FEEDBACK = 24    // 问题反馈实体 cx_feedback

/** 反馈表名（字段配置、字典都以该表名为键） */
const FEEDBACK_TAB = 'cx_feedback'

/** 用户可填的列（顺序即表单顺序） */
const FORM_KEEP = ['title', 'content', 'contact']

/** 状态字典（cx_fldvalue 中 cx_feedback.state）→ 标签配色 */
const STATE_TAG = { 0: 'blue', 1: 'gray' }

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
 * 取得当前登录用户原始对象
 * @returns {Object} 用户对象，未登录返回空对象
 */
function currentUser()
{
  try
  {
    return (uni.cxapp && uni.cxapp.UserMethod && uni.cxapp.UserMethod.getUser()) || {}
  }
  catch (e)
  {
    return {}
  }
}

/**
 * 今天（YYYY-MM-DD），用于 rq 提交日期
 * @returns {String} 日期字符串
 */
function today()
{
  const d = new Date()
  const p = function (n) { return ('0' + n).slice(-2) }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

/**
 * 时间格式化：输出 YYYY-MM-DD（兼容 date 列返回的 ISO 字符串）
 * @param {*} v - 时间值
 * @returns {String} 日期字符串
 */
function fmtDate(v)
{
  if (v === null || v === undefined || v === '') return ''
  const s = String(v)
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const d = new Date(v)
  if (isNaN(d.getTime())) return s
  const p = function (n) { return ('0' + n).slice(-2) }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

/**
 * 取反馈表单字段配置（只保留用户可填的三列）
 * @returns {Promise<Array>} cx2-form 字段配置数组（标题 / 问题 / 联系方式）
 */
function getMineFeedbackFields()
{
  return queryFormFields(FEEDBACK_TAB, { keep: FORM_KEEP })
}

/**
 * 提交一条反馈
 * 补齐系统列：提交人（登录态）、提交日期（当天）、状态 0 提交、回复人ID 0。
 * @param {Object} attMap - 表单值（键为库列名：title / content / contact）
 * @param {Array} fields - 字段配置（getMineFeedbackFields 的返回值）
 * @returns {Promise<Object>} 新增结果
 */
function addMineFeedback(attMap, fields)
{
  const u = currentUser()
  const miss = validateRequired(fields, attMap)
  if (miss)
  {
    toastRequired(miss)
    return Promise.reject(new Error('必填项未填写'))
  }

  const cols = toCols(attMap, fields)
  const att = Object.assign(
    {
      userid: u.id != null ? Number(u.id) : 0,
      username: u.name || u.username || '',
      rq: today(),
      state: 0,
      replyid: 0
    },
    cols
  )

  if (isEmptyValue(att.username))
  {
    return Promise.reject(new Error('未获取到登录用户，无法提交'))
  }
  return uni.cxapp.DataSvr.add(MAJOR_SYS, MINOR_FEEDBACK, att, 1)
}

/**
 * 查询当前用户提交过的反馈（含后台回复），按提交日期倒序
 * @returns {Promise<Array>} 反馈列表（标题/内容/联系方式/日期/状态/回复）
 */
function getMineFeedbacks()
{
  const u = currentUser()
  let args = null
  if (u && u.id != null)
  {
    args = [['userid', '=', u.id, 'and']]
  }
  else if (u && (u.name || u.username))
  {
    args = [['username', '=', u.name || u.username, 'and']]
  }
  if (!args)
  {
    return Promise.resolve([])
  }

  return uni.cxapp.DataSvr.query(MAJOR_SYS, MINOR_FEEDBACK, { args: args, orderby: 'rq DESC, id DESC' })
    .then(toList)
    .then(function (rows)
    {
      return rows.map(function (r)
      {
        const st = r.state == null ? 0 : Number(r.state)
        return {
          id: r.id,
          title: r.title || '',
          // 问题列是富文本（disptype=4）：PC 端可能写入 HTML，列表按纯文本展示
          content: htmlToText(r.content),
          contact: r.contact || '',
          rqText: fmtDate(r.rq),
          state: st,
          stateText: st === 1 ? '已关闭' : '已提交',
          stateTag: STATE_TAG[st] || 'gray',
          solution: htmlToText(r.solution),
          replyName: r.replyname || '',
          replyText: r.replyrq ? fmtDate(r.replyrq) : ''
        }
      })
    })
    .catch(function (e)
    {
      console.error('查询我的反馈失败:', e)
      return []
    })
}

registerApi('MineFeedback',
{
  getMineFeedbackFields: getMineFeedbackFields,
  addMineFeedback: addMineFeedback,
  getMineFeedbacks: getMineFeedbacks
})
