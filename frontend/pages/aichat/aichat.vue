<style lang="scss" scoped>
.ai-page { box-sizing: border-box; position: relative; display: flex; flex-direction: column; height: 100vh; overflow: hidden; background: linear-gradient(180deg, #eff5ff 0%, #f6f8fb 28%, #f6f8fb 100%); }
.ai-page__nav { box-sizing: border-box; display: flex; align-items: center; flex-shrink: 0; padding: calc(12rpx + env(safe-area-inset-top)) 20rpx 12rpx; background: rgba(246, 248, 251, 0.92); border-bottom: 2rpx solid rgba(15, 23, 42, 0.05); backdrop-filter: blur(12px); }
/*
 * App / 小程序没有 env(safe-area-inset-top) 的语义（返回 0），必须用 uni 注入的
 * --status-bar-height；小程序右上角还有胶囊按钮占位，再让出一条 88rpx，
 * 否则标题和返回箭头会被状态栏、胶囊盖住。
 */
/* #ifdef APP-PLUS */
.ai-page__nav { padding-top: calc(12rpx + var(--status-bar-height, 0px)); }
/* #endif */
/* #ifdef MP */
.ai-page__nav { padding-top: calc(var(--status-bar-height, 0px) + 88rpx); }
/* #endif */
.ai-page__nav-btn { box-sizing: border-box; display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 64rpx; height: 64rpx; background: rgba(255, 255, 255, 0.85); border: 2rpx solid rgba(15, 23, 42, 0.06); border-radius: 50%; }
.ai-page__nav-btn--right { box-sizing: border-box; margin-left: 12rpx; }
.ai-page__title-wrap { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; min-width: 0; padding: 0 14rpx; }
.ai-page__title { box-sizing: border-box; max-width: 100%; font-size: 32rpx; font-weight: 600; color: #0f172a; line-height: 1.25; text-align: center; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ai-page__status { box-sizing: border-box; display: flex; align-items: center; justify-content: center; max-width: 100%; margin-top: 4rpx; }
.ai-page__status-dot { box-sizing: border-box; flex-shrink: 0; width: 10rpx; height: 10rpx; margin-right: 8rpx; background: #22c55e; border-radius: 50%; }
.ai-page__status-dot--busy { box-sizing: border-box; background: #337eff; }
.ai-page__status-text { box-sizing: border-box; font-size: 20rpx; color: #64748b; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ai-page__body { box-sizing: border-box; position: relative; flex: 1; min-height: 0; }
.ai-page__body-inner { box-sizing: border-box; position: absolute; top: 0; right: 0; bottom: 0; left: 0; display: flex; flex-direction: column; min-height: 0; }
/*
 * 小程序端 ai-chat-body 多一层组件宿主节点：flex:1 落在内部 .ai-body 上不生效，
 * 内层 height:100% 又相对 auto 高度无效，主体会塌陷成内容高度（输入框不贴底）。
 * 这里给宿主节点下发确定高度，把高度链拉直；H5 端标签选择器不命中，行为不变。
 */
.ai-page__body-inner :deep(ai-chat-body),
.ai-page__body-inner :deep(.ai-chat) { box-sizing: border-box; display: flex; flex-direction: column; flex: 1 1 0; height: 0; min-height: 0; }
.ai-page__body-inner :deep(.ai-messages) { box-sizing: border-box; flex: 1 1 0; min-height: 0; }
.ai-page__body-inner :deep(.ai-input) { box-sizing: border-box; flex-shrink: 0; }
.ai-page__popups { box-sizing: border-box; flex: 0 0 auto; width: 0; height: 0; }
.ai-page__handle { box-sizing: border-box; align-self: center; width: 64rpx; height: 8rpx; margin-bottom: 18rpx; background: #e2e8f0; border-radius: 999rpx; }
.ai-page__role-sheet { box-sizing: border-box; display: flex; flex-direction: column; max-height: 72vh; padding: 18rpx 24rpx calc(36rpx + env(safe-area-inset-bottom)); background: #ffffff; }
.ai-page__role-title { box-sizing: border-box; margin-bottom: 12rpx; font-size: 30rpx; font-weight: 600; color: #0f172a; }
.ai-page__role-scroll { box-sizing: border-box; flex: 1; min-height: 0; }
.ai-page__role-item { box-sizing: border-box; display: flex; align-items: center; margin-bottom: 10rpx; padding: 20rpx 18rpx; background: #f8fafc; border: 2rpx solid transparent; border-radius: 18rpx; }
.ai-page__role-item--active { box-sizing: border-box; background: #eff6ff; border-color: rgba(59, 130, 246, 0.35); }
.ai-page__role-info { box-sizing: border-box; display: flex; flex-direction: column; flex: 1; min-width: 0; margin-right: 12rpx; }
.ai-page__role-name { box-sizing: border-box; font-size: 28rpx; font-weight: 600; color: #0f172a; }
.ai-page__role-desc { box-sizing: border-box; margin-top: 4rpx; font-size: 22rpx; color: #64748b; line-height: 1.4; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ai-page__role-check { box-sizing: border-box; flex-shrink: 0; color: #2563eb; }
.ai-page__sheet { box-sizing: border-box; display: flex; flex-direction: column; height: 76vh; padding: 18rpx 24rpx calc(20rpx + env(safe-area-inset-bottom)); background: #ffffff; }
.ai-page__sheet-head { box-sizing: border-box; display: flex; align-items: center; margin-bottom: 12rpx; }
.ai-page__sheet-title { box-sizing: border-box; flex: 1; font-size: 30rpx; font-weight: 600; color: #0f172a; }
.ai-page__sheet-close { box-sizing: border-box; display: flex; align-items: center; justify-content: center; width: 52rpx; height: 52rpx; background: #f1f5f9; border-radius: 50%; }
.ai-page__sheet-list { box-sizing: border-box; display: flex; flex-direction: column; flex: 1; min-height: 0; }
</style>

<template>
  <view class="ai-page">
    <!-- 🚀 顶部导航 -->
    <view class="ai-page__nav">
      <view
        class="ai-page__nav-btn"
        @tap="handleBack">
        <up-icon
          name="arrow-left"
          size="34rpx"
          color="#1e293b" />
      </view>
      <view class="ai-page__title-wrap">
        <text class="ai-page__title">{{ headerTitle }}</text>
        <view
          class="ai-page__status"
          v-if="headerSubtitle">
          <view
            class="ai-page__status-dot"
            :class="store.isStreaming ? 'ai-page__status-dot--busy' : ''"></view>
          <text class="ai-page__status-text">{{ headerSubtitle }}</text>
        </view>
      </view>
      <view
        class="ai-page__nav-btn ai-page__nav-btn--right"
        @tap="handleOpenSessions">
        <up-icon
          name="list"
          size="34rpx"
          color="#1e293b" />
      </view>
      <view
        class="ai-page__nav-btn ai-page__nav-btn--right"
        @tap="handleNewSession">
        <up-icon
          name="plus"
          size="36rpx"
          color="#1e293b" />
      </view>
    </view>

    <!-- 🚀 对话主体 -->
    <view class="ai-page__body">
      <view class="ai-page__body-inner">
        <ai-chat-body
          class="ai-chat"
          :store="store"
          :welcomeData="welcomeData"
          @switch-role="showRole = true"/>
      </view>
    </view>

    <!-- 🚀 弹层容器（脱离弹性布局主轴，避免 u-popup 的 flex:1 抢占高度） -->
    <view class="ai-page__popups">
      <!-- 🚀 角色切换 -->
      <up-popup
        :show="showRole"
        mode="bottom"
        round="24"
        @close="showRole = false">
        <view class="ai-page__role-sheet">
          <view class="ai-page__handle"></view>
          <text class="ai-page__role-title">{{ tr('cx.ap.chat.toolbar.dialogRole') }}</text>
          <scroll-view
            class="ai-page__role-scroll"
            scroll-y>
            <view
              class="ai-page__role-item"
              :class="role.roleKey === selectedRoleKey ? 'ai-page__role-item--active' : ''"
              v-for="role in roleOptions"
              :key="role.roleKey"
              @tap="handleSelectRole(role)">
              <view class="ai-page__role-info">
                <text class="ai-page__role-name">{{ role.name }}</text>
                <text
                  class="ai-page__role-desc"
                  v-if="role.description">{{ role.description }}</text>
              </view>
              <up-icon
                class="ai-page__role-check"
                v-if="role.roleKey === selectedRoleKey"
                name="checkmark-circle-fill"
                size="34rpx"
                color="#2563eb" />
            </view>
          </scroll-view>
        </view>
      </up-popup>

      <!-- 🚀 会话列表（层级低于 uni.showModal 的 999，删除确认框才不会被弹窗遮挡） -->
      <up-popup
        :show="showSessions"
        mode="bottom"
        round="24"
        :z-index="900"
        @close="showSessions = false">
        <view class="ai-page__sheet">
          <view class="ai-page__handle"></view>
          <view class="ai-page__sheet-head">
            <text class="ai-page__sheet-title">{{ tr('cx.ap.chat.session.title') }}</text>
            <view
              class="ai-page__sheet-close"
              @tap="showSessions = false">
              <up-icon
                name="close"
                size="26rpx"
                color="#64748b" />
            </view>
          </view>
          <ai-session-search
            v-model="keyword"
            @clear="handleClearKeyword"/>
          <view class="ai-page__sheet-list">
            <ai-session-list
              :sessions="sessions"
              :currentId="currentSessionId"
              :loading="sessionLoading"
              :hasMore="sessionHasMore"
              @select="handleSelectSession"
              @remove="handleRemoveSession"
              @load-more="handleLoadMore"/>
          </view>
        </view>
      </up-popup>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：aichat
 * 功能说明：AI 对话页，直接引入底层 zhpub_ap 的聊天组件（ai-chat-body / ai-session-search /
 *           ai-session-list），顶栏为返回 / 标题与状态 / 会话列表 / 新建，主体为欢迎态与消息列表，
 *           消息与会话全部直连 agent 网关（chatStore / sessionStore）。
 * 研发时间：2026/12/07
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {String}  keyword         - 会话搜索关键词
 * @data {Boolean} showRole        - 是否展示角色切换弹层
 * @data {Boolean} showSessions    - 是否展示会话列表弹层
 * @data {String}  selectedRoleKey - 当前角色标识
 * @data {Object}  store           - 聊天状态单例
 *
 * 事件说明：
 * @event handleBack           - 返回上一页
 * @event handleOpenSessions   - 打开会话列表
 * @event handleNewSession     - 新建会话
 * @event handleSelectRole     - 选择角色
 * @event handleSelectSession  - 选择会话
 * @event handleRemoveSession  - 删除会话
 * @event handleLoadMore       - 加载更多会话
 * @event handleClearKeyword   - 清空搜索
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/12/07     毛健康      初始创建，页面结构与逻辑取自 zhpub_ap 聊天模板页
 *                           （node_modules/zhpub_ap/prjtmpl/src/pages/aichat），
 *                           欢迎语与角色回退数据改为本项目业务文案
 * 2026/12/07     毛健康      智能体网关改为本项目内置 Python 服务（backend，9099）：
 *                           onLoad 中 AgentSvr.configure 覆盖默认远端网关，
 *                           H5 经 vite 代理 /agent 转发，不再请求 /gisedzagent/agentApi/agent
 * 2026/12/10     毛健康      APP-PLUS 端导航栏补充 --status-bar-height 顶部安全区域，不影响 H5
 * 2026/12/10     郑朝军      适配微信小程序：导航栏改按 --status-bar-height 留出状态栏与胶囊高度；
 *                           主体区给 ai-chat-body 宿主节点下发确定高度，修复输入框不贴底、下方大片空白
 */
import trMixin from 'zhpub_ap/i18n/mixin.js'
import { chatStore } from 'zhpub_ap/chat/libs/store/ChatStore.js'
import { sessionStore } from 'zhpub_ap/chat/libs/store/SessionStore.js'
import { TextUtil } from 'zhpub_ap/chat/libs/util/TextUtil.js'
import { setupAiChat } from '../../utils/aiChatConfig.js'
import { DemoRoles, buildRoleWelcome } from '../../utils/aiRoleWelcome.js'

export default
{
  name: 'AiChatPage',

  mixins: [trMixin],

  data()
  {
    return {
      keyword: '',
      showRole: false,
      showSessions: false,
      selectedRoleKey: 'rag_expert',
      store: chatStore
    }
  },

  computed:
  {
    /**
     * 当前激活会话对象
     * @returns {Object|null} 会话对象
     */
    currentSession()
    {
      if (!this.currentSessionId)
      {
        return null
      }
      return sessionStore.list.find((item) => String(item.session_id) === String(this.currentSessionId)) || null
    },

    /**
     * 顶栏标题
     * @returns {String} 标题
     */
    headerTitle()
    {
      if (this.store.messages.length && this.currentSession && this.currentSession.title)
      {
        return TextUtil.cleanTitle(this.currentSession.title, 18)
      }
      return this.tr('cx.ap.chat.page.title')
    },

    /**
     * 顶栏副标题（模型 / 角色状态）
     * @returns {String} 状态文本
     */
    headerSubtitle()
    {
      const model = this.store.config.currentModel
      const modelName = model && model.displayName ? model.displayName : ''
      const roles = this.store.config.selectedRoles || []
      const roleName = roles.length
        ? roles.map((item) => item.name).join('、')
        : (this.welcomeData ? this.welcomeData.roleName : '')
      return [roleName, modelName].filter((item) => !!item).join(' · ')
    },

    /**
     * 欢迎页数据
     * @returns {Object} 欢迎数据
     */
    welcomeData()
    {
      const current = this.store.config.selectedRoles[0]
      const matched = this.roleOptions.find((item) => item.roleKey === this.selectedRoleKey)
      return buildRoleWelcome(current || matched)
    },

    /**
     * 角色选项
     * @returns {Array} 角色列表
     */
    roleOptions()
    {
      if (this.store.enabledRoles.length)
      {
        return this.store.enabledRoles.map((role) => ({
          roleKey: role.roleKey,
          name: role.name,
          description: role.description || ''
        }))
      }
      return DemoRoles
    },

    /**
     * 会话列表
     * @returns {Array} 会话列表
     */
    sessions()
    {
      return sessionStore.filtered
    },

    /**
     * 当前会话 ID
     * @returns {String} 会话 ID
     */
    currentSessionId()
    {
      return sessionStore.currentId
    },

    /**
     * 会话列表是否加载中
     * @returns {Boolean} 是否加载中
     */
    sessionLoading()
    {
      return sessionStore.loading
    },

    /**
     * 会话列表是否还有更多
     * @returns {Boolean} 是否还有更多
     */
    sessionHasMore()
    {
      return sessionStore.hasMore
    }
  },

  watch:
  {
    /**
     * 关键词同步到会话状态
     * @param {String} value - 关键词
     */
    keyword(value)
    {
      sessionStore.keyword = value
    },

    /**
     * 工具栏角色选择同步回欢迎页
     * @param {Array} roles - 已选角色列表
     */
    'store.config.selectedRoles'(roles)
    {
      if (Array.isArray(roles) && roles.length && roles[0].roleKey)
      {
        this.selectedRoleKey = roles[0].roleKey
      }
    }
  },

  onLoad()
  {
    setupAiChat()
    this.store.init().then(() =>
    {
      if (!this.store.config.selectedRoles.length && this.store.enabledRoles.length)
      {
        const matched = this.store.enabledRoles.find((role) => role.roleKey === this.selectedRoleKey)
        const target = matched || this.store.enabledRoles[0]
        this.selectedRoleKey = target.roleKey
        this.store.setSingleRole(target.roleKey)
      }
      else if (this.store.config.selectedRoles.length)
      {
        this.selectedRoleKey = this.store.config.selectedRoles[0].roleKey
      }
    })
  },

  onUnload()
  {
    this.store.dispose()
  },

  methods:
  {
    /**
     * 返回上一页
     */
    handleBack()
    {
      const pages = typeof getCurrentPages === 'function' ? getCurrentPages() : []
      if (pages.length > 1)
      {
        uni.navigateBack()
      }
    },

    /**
     * 打开会话列表
     */
    handleOpenSessions()
    {
      this.showSessions = true
      sessionStore.fetch()
    },

    /**
     * 选择角色
     * @param {Object} role - 角色
     */
    handleSelectRole(role)
    {
      this.showRole = false
      this.selectedRoleKey = role.roleKey
      if (this.store.enabledRoles.some((item) => item.roleKey === role.roleKey))
      {
        this.store.setSingleRole(role.roleKey)
      }
    },

    /**
     * 选择会话
     * @param {String} sessionId - 会话 ID
     */
    handleSelectSession(sessionId)
    {
      sessionStore.select(sessionId)
      this.showSessions = false
    },

    /**
     * 删除会话
     * 删除后先按服务端列表强制刷新，避免本地列表/分页游标残留造成「删了还在」；
     * 若删的是当前会话则立即新建，防止后续发消息把已删会话重新写回数据库
     * @param {String} sessionId - 会话 ID
     * @returns {Promise<void>}
     */
    async handleRemoveSession(sessionId)
    {
      await sessionStore.remove(sessionId)
      if (String(this.store.currentSessionId) === String(sessionId))
      {
        this.store.newSession()
      }
      await sessionStore.fetch()
    },

    /**
     * 新建会话
     * 先中止当前流式输出，避免旧会话的流事件把消息继续写回新会话
     */
    handleNewSession()
    {
      if (this.store.isStreaming)
      {
        this.store.stopMessage()
      }
      sessionStore.create()
      this.showSessions = false
    },

    /**
     * 加载更多会话
     */
    handleLoadMore()
    {
      sessionStore.loadMore()
    },

    /**
     * 清空搜索
     */
    handleClearKeyword()
    {
      this.keyword = ''
      sessionStore.clearKeyword()
    }
  }
}
</script>
