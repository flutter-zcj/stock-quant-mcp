/**
 * AI 对话欢迎页数据与构建器
 *
 * 功能说明：为 AI 对话页（aichat）与悬浮窗（ds-aifloat）提供欢迎态的问候语、副标题与
 *           快捷提问卡片；后端返回的角色未在本文件登记时，由 buildRoleWelcome() 动态生成
 *           通用业务卡片，避免出现与本平台业务无关的演示文案。
 * 研发时间：2026/12/07
 * 研发人员：毛健康
 *
 * 修改记录:
 * 2026/12/07     毛健康      初始创建，结构取自 zhpub_ap 聊天模板页的 RoleWelcomeData.js，
 *                           文案改按大蚝产业基础信息平台业务场景组织
 * 2026/12/07     毛健康      由 pages/aichat/RoleWelcomeData.js 移到 utils，
 *                           供全屏页与悬浮窗共用
 */

/**
 * 截取简洁的一句话副标题
 * @param {String} description - 角色完整描述
 * @returns {String} 精简副标题
 */
function briefSubtitle(description)
{
  const text = String(description || '').replace(/\s+/g, ' ').trim()
  if (!text)
  {
    return '随时为你检索资料、分析数据并辅助操作'
  }
  const first = text.split(/[。！？\n]/)[0].trim() || text
  return first.length > 34 ? `${first.substring(0, 34)}...` : first
}

/**
 * 根据角色对象构建欢迎页数据
 * @param {Object|null} role - 角色信息（roleKey 角色标识 / name 角色名称 / description 角色描述）
 * @returns {Object} 欢迎页配置
 */
export function buildRoleWelcome(role)
{
  const key = role && role.roleKey ? role.roleKey : 'rag_expert'
  const name = (role && role.name) || ''

  return {
    roleKey: key,
    roleName: name || '智能助手',
    subtitle: briefSubtitle(role && role.description),
    switchText: '切换',
    groups: [
      {
        title: '快速开始',
        icon: 'star',
        color: '#2563eb',
        items: [
          { icon: 'search', label: '综合检索问答', color: '#2563eb', active: true, question: '请介绍一下你可以帮我处理哪些业务问题？' },
          { icon: 'file-text', label: '资料与规范查询', color: '#0ea5e9', question: '帮我检索相关的业务规范与技术文档' },
          { icon: 'order', label: '数据汇总分析', color: '#10b981', question: '帮我梳理并汇总近期的业务数据进展' },
          { icon: 'list-dot', label: '业务办理指引', color: '#8b5cf6', question: '介绍一下平台各业务事项的办理流程' }
        ]
      },
      {
        title: '更多方式',
        icon: 'chat',
        color: '#2563eb',
        layout: 'pills',
        items: [
          { icon: 'mic', label: '语音提问', color: '#2563eb', action: 'voice', question: '' },
          { icon: 'camera', label: '拍照上传', color: '#2563eb', action: 'camera', question: '' },
          { icon: 'star', label: '整理工作摘要', color: '#2563eb', question: '帮我整理一份结构化工作摘要' }
        ]
      }
    ],
    footer: ''
  }
}

/**
 * 角色选项（后端角色列表为空时的回退值）
 * @type {Array}
 */
export const DemoRoles = [
  { roleKey: 'rag_expert', name: '智能助手', description: '平台业务资料检索与问答' }
]

export default DemoRoles
