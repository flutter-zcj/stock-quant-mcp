<style lang="scss" scoped>
.aif-ball { position: fixed; z-index: 800; display: flex; align-items: center; justify-content: center; width: 112rpx; height: 112rpx; background: rgba(255, 255, 255, 0.92); box-shadow: 0 8rpx 28rpx rgba(10, 60, 140, 0.22); border-radius: 50%; }
.aif-ball-img { width: 92rpx; height: 92rpx; }
.aif-ball-badge { position: absolute; right: 2rpx; top: 2rpx; width: 18rpx; height: 18rpx; background: #22c55e; border: 4rpx solid #fff; border-radius: 50%; }
.aif-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 900; background: rgba(15, 23, 42, 0.35); }
/* 抽屉高度由 JS 计算（panelHeight）内联下发：小程序里 vh 与底部安全区叠加后高度不可控，会顶出屏幕 */
.aif-panel { box-sizing: border-box; position: fixed; left: 0; right: 0; bottom: 0; z-index: 901; display: flex; flex-direction: column; overflow: hidden; height: 85vh; max-height: 85vh; background: #f6f8fb; box-shadow: 0 -12rpx 40rpx rgba(10, 32, 81, 0.18); border-radius: 32rpx 32rpx 0 0; animation: aif-slide-up 0.24s ease-out; }
@media (min-width: 768px) {
  .aif-panel { right: 0; left: 0; width: 620px; margin: 0 auto; border-radius: 28rpx 28rpx 0 0; }
}
@keyframes aif-slide-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
.aif-head { position: relative; display: flex; flex-shrink: 0; align-items: center; gap: 16rpx; padding: 30rpx 24rpx 20rpx; background: #ffffff; border-bottom: 1rpx solid #eef2f8; }
.aif-grab { position: absolute; left: 50%; top: 12rpx; width: 64rpx; height: 8rpx; margin-left: -32rpx; background: #dfe5ee; border-radius: 999rpx; }
.aif-head-logo { flex-shrink: 0; width: 64rpx; height: 64rpx; }
.aif-head-main { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.aif-title { overflow: hidden; font-size: 30rpx; font-weight: 600; color: #0f172a; white-space: nowrap; text-overflow: ellipsis; }
.aif-sub { overflow: hidden; margin-top: 4rpx; font-size: 22rpx; color: #8c98a8; white-space: nowrap; text-overflow: ellipsis; }
.aif-head-btn { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 60rpx; height: 60rpx; background: #f1f5f9; font-size: 34rpx; color: #334155; border-radius: 50%; }
.aif-close-wrap { box-sizing: border-box; display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 60rpx; height: 60rpx; margin-left: 8rpx; }
.aif-close { width: 56rpx; height: 56rpx; }
/*
 * 主体区域高度链：
 * H5 下 ai-chat-body 的根节点（.ai-body）就是 flex 子项，flex:1 直接生效；
 * 小程序下组件多一层「宿主节点」，flex:1 落在内部 .ai-body 上不生效，
 * 内层 height:100% 又相对 auto 高度无效，整块塌陷成内容高度（表现为输入框不贴底、下方留白）。
 * 因此这里用「绝对定位铺满 + 给宿主节点下发高度」的方式把高度链拉直。
 */
.aif-body { box-sizing: border-box; position: relative; display: flex; flex-direction: column; flex: 1 1 0; height: 0; min-height: 0; }
.aif-body-inner { box-sizing: border-box; position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: flex; flex-direction: column; min-height: 0; }
.aif-body-inner :deep(ai-chat-body),
.aif-body-inner :deep(.aif-chat) { box-sizing: border-box; display: flex; flex-direction: column; flex: 1 1 0; height: 0; min-height: 0; }
.aif-body-inner :deep(.ai-messages) { box-sizing: border-box; flex: 1 1 0; min-height: 0; }
.aif-body-inner :deep(.ai-input) { box-sizing: border-box; flex-shrink: 0; }
.aif-body :deep(.ai-toolbar__scroll) { cursor: grab; }
.aif-body :deep(.ai-toolbar__chips) { padding-right: 24rpx; }
</style>

<template>
  <view class="aif-root">
    <view class="aif-ball" v-if="!opened" :style="ballStyle" @touchstart="handleBallTouchStart" @touchmove.stop.prevent="handleBallTouchMove" @touchend="handleBallTouchEnd" @click="handleBallClick">
      <image class="aif-ball-img" :src="iconBall" mode="aspectFit" />
      <view class="aif-ball-badge"></view>
    </view>

    <view class="aif-mask" v-if="opened" @click="handleMaskClick"></view>
    <view v-if="bodyMounted">
      <!-- 🚀 显隐走内联 display：小程序端 v-show 编译成 hidden 属性，会被 .aif-panel 的 display:flex 覆盖，导致关不掉 -->
      <view class="aif-panel" :style="panelStyle" @click.stop>
        <view class="aif-head" @touchstart="handleHeadTouchStart" @touchmove.stop.prevent="handleHeadTouchMove" @touchend="handleHeadTouchEnd" @touchcancel="handleHeadTouchEnd">
          <view class="aif-grab"></view>
          <image class="aif-head-logo" :src="iconLogo" mode="aspectFit" />
          <view class="aif-head-main">
            <text class="aif-title">{{ headerTitle }}</text>
            <text class="aif-sub">{{ headerSubtitle }}</text>
          </view>
          <view class="aif-head-btn" @click.stop="handleNewSession"><text>＋</text></view>
          <view class="aif-close-wrap" @click.stop="handleClose">
            <image class="aif-close" :src="iconClose" mode="aspectFit" />
          </view>
        </view>
        <view class="aif-body">
          <view class="aif-body-inner">
            <ai-chat-body
              class="aif-chat"
              :store="store"
              :welcomeData="welcomeData"
              :showSwitch="false" />
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：ds-aifloat
 * 功能说明：AI 对话悬浮球 + 底部抽屉（对齐 Trae 助手交互）：右下角可拖动的悬浮球，点击后从窗口底部
 *           弹出高度 85vh 的抽屉（带拖拽条、上滑动画），抽屉内直接复用底层 zhpub_ap 聊天组件
 *           （ai-chat-body），与全屏页 pages/aichat/aichat 共用同一个 chatStore 单例；
 *           支持拖动定位、新建会话、关闭还原为悬浮球。在底部 Tab 页挂载即可全局可用。
 * 研发时间：2026/12/07
 * 研发人员：毛健康
 *
 * 变量说明：
 * @data {Boolean} opened          - 面板是否展开
 * @data {Boolean} bodyMounted     - 聊天主体是否已挂载（首次展开后常驻，仅切换显隐）
 * @data {Number}  openedAt        - 面板打开时间戳（屏蔽打开瞬间落在遮罩上的合成点击）
 * @data {Boolean} ready           - 聊天状态是否已初始化
 * @data {Number}  winWidth        - 窗口宽度（px）
 * @data {Number}  winHeight       - 窗口高度（px）
 * @data {Number}  ballLeft        - 悬浮球左偏移（px）
 * @data {Number}  ballTop         - 悬浮球上偏移（px）
 * @data {Number}  ballSize        - 悬浮球尺寸（px）
 * @data {Boolean} dragging        - 是否处于拖动中
 * @data {Number}  dragEndAt       - 拖动结束时间戳（用于屏蔽拖动后的点击）
 * @data {Object}  touchStart      - 拖动起点（x/y）
 * @data {Object}  originPos       - 拖动起始时的球位置（left/top）
 * @data {Number}  panelOffset     - 抽屉下拉位移（px）
 * @data {Boolean} panelDragging   - 抽屉是否处于下拉拖动中
 * @data {Number}  panelStartY     - 抽屉下拉起点 Y 坐标
 * @data {Object}  store           - 聊天状态单例
 *
 * 事件说明：
 * @event handleOpen          - 展开面板并初始化聊天状态
 * @event handleClose         - 收起面板，还原悬浮球
 * @event handleMaskClick     - 点击遮罩关闭（打开瞬间的合成点击忽略）
 * @event handleNewSession    - 新建会话
 * @event handleHeadTouchStart - 抽屉头部按下（下拉关闭手势起点）
 * @event handleHeadTouchMove  - 抽屉头部拖动（向下位移，跟手移动）
 * @event handleHeadTouchEnd   - 抽屉头部松开（超过阈值关闭，否则回弹）
 * @event bindToolbarDrag      - 绑定工具栏横向拖动（H5 桌面端鼠标拖动滚动）
 * @event unbindToolbarDrag    - 解绑工具栏横向拖动
 * @event handleBallTouchStart - 悬浮球拖动开始
 * @event handleBallTouchMove  - 悬浮球拖动中（限定在窗口内）
 * @event handleBallTouchEnd   - 拖动结束，未拖动则视为点击展开
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/12/07     毛健康      初始创建，AI 对话改为悬浮窗形态
 * 2026/12/07     毛健康      悬浮窗改为从底部弹出的抽屉，高度 85vh，补拖拽条与上滑动画
 * 2026/12/07     毛健康      抽屉头部支持下拉关闭（跟手位移 + 回弹）；
 *                           工具栏（模型/角色选择）支持横向拖动滚动，H5 桌面端补鼠标拖动
 * 2026/12/07     毛健康      修复打开抽屉报 offsetWidth 空引用：聊天主体改为首次挂载后仅
 *                           切换显隐，并忽略打开瞬间落在遮罩上的合成点击（避免刚挂载即销毁）
 * 2026/12/10     郑朝军      适配微信小程序：
 *                           1) 抽屉显隐由 v-show 改为内联 display——小程序下 v-show 编译成
 *                              hidden 属性，优先级低于 .aif-panel 的 display:flex，点了关闭关不掉；
 *                           2) 抽屉高度改由 JS 按 windowHeight 计算并内联下发，避开 vh 与底部
 *                              安全区叠加导致的高度失控；监听键盘高度，输入时抽屉整体上移；
 *                           3) 主体区新增 .aif-body-inner 绝对定位铺满，并给 ai-chat-body 宿主
 *                              节点下发确定高度，修复输入框不贴底、抽屉下方大片空白；
 *                           4) 新建会话前先中止流式输出并给出 toast 反馈，关闭时收起软键盘
 */
import { chatStore } from 'zhpub_ap/chat/libs/store/ChatStore.js'
import { setupAiChat } from '../../utils/aiChatConfig.js'
import { DemoRoles, buildRoleWelcome } from '../../utils/aiRoleWelcome.js'

/**
 * 取图标地址
 * H5：跟随打包基础路径（import.meta.env.BASE_URL）拼相对地址，避免部署在子目录时 404；
 * 小程序 / App：静态资源在包内，使用包内绝对路径。
 * @param {String} name - 图标文件名
 * @returns {String} 图标地址
 */
function aiIcon(name)
{
  // #ifdef H5
  const base = (import.meta.env && import.meta.env.BASE_URL) || './'
  return base.replace(/\/*$/, '/') + 'static/img/ai/' + name
  // #endif
  // #ifndef H5
  return '/static/img/ai/' + name
  // #endif
}

export default
{
  name: 'DsAifloat',

  data()
  {
    return {
      opened: false,
      bodyMounted: false,
      ready: false,
      winWidth: 375,
      winHeight: 667,
      statusBarHeight: 0,
      panelHeight: 568,
      keyboardHeight: 0,
      ballLeft: 0,
      ballTop: 0,
      ballSize: 56,
      dragging: false,
      dragEndAt: 0,
      touchStart: null,
      originPos: null,
      panelOffset: 0,
      panelDragging: false,
      panelStartY: 0,
      openedAt: 0,
      store: chatStore
    }
  },

  computed:
  {
    /**
     * 抽屉样式（下拉关闭时跟随手指位移）
     * display 走内联样式：小程序端 v-show 编译成 hidden 属性，优先级低于 .aif-panel 的
     * display:flex，会出现「点了关闭但面板不消失」
     * @returns {Object} 内联样式
     */
    panelStyle()
    {
      const keyboard = this.keyboardHeight || 0
      let height = this.panelHeight
      let bottom = 0
      // #ifdef APP-PLUS
      // App 端 pages.json 配置了 softinputMode: adjustResize，键盘弹出时 WebView 视口已收缩到键盘上方，
      // bottom 必须保持 0（避免与原生视口收缩叠加导致双重上移、并在面板与键盘间露出遮罩层），
      // 仅按剩余可视高度收紧面板高度，确保头部与消息区不被顶出屏幕
      if (keyboard > 0)
      {
        const visibleHeight = Math.max(200, this.winHeight - keyboard - this.statusBarHeight)
        height = Math.min(this.panelHeight, visibleHeight)
      }
      // #endif
      // #ifndef APP-PLUS
      height = Math.max(240, this.panelHeight - keyboard)
      bottom = keyboard
      // #endif
      return {
        display: this.opened ? 'flex' : 'none',
        height: height + 'px',
        maxHeight: height + 'px',
        bottom: bottom + 'px',
        transform: `translateY(${this.panelOffset}px)`,
        transition: this.panelDragging ? 'none' : 'transform 0.22s ease-out'
      }
    },

    /**
     * 悬浮球位置样式
     * @returns {Object} 内联样式
     */
    ballStyle()
    {
      return {
        left: this.ballLeft + 'px',
        top: this.ballTop + 'px'
      }
    },

    /**
     * 悬浮球图标
     * @returns {String} 图片地址
     */
    iconBall()
    {
      return aiIcon('ic_ai.png')
    },

    /**
     * 面板标题图标
     * @returns {String} 图片地址
     */
    iconLogo()
    {
      return aiIcon('ic_ai1.png')
    },

    /**
     * 面板关闭图标
     * @returns {String} 图片地址
     */
    iconClose()
    {
      return aiIcon('ic_ai_close.png')
    },

    /**
     * 角色选项（后端角色列表为空时回退）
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
     * 面板标题
     * @returns {String} 标题
     */
    headerTitle()
    {
      return 'AI 助手'
    },

    /**
     * 面板副标题（角色 · 模型）
     * @returns {String} 副标题
     */
    headerSubtitle()
    {
      const roles = this.store.config.selectedRoles || []
      const roleName = roles.length ? roles.map((item) => item.name).join('、') : ''
      const model = this.store.config.currentModel
      const modelName = model && model.displayName ? model.displayName : ''
      return [roleName, modelName].filter((item) => !!item).join(' · ') || '随时为你解答平台业务问题'
    },

    /**
     * 欢迎页数据
     * @returns {Object} 欢迎数据
     */
    welcomeData()
    {
      const role = this.store.config.selectedRoles[0] || this.roleOptions[0]
      return buildRoleWelcome(role)
    }
  },

  mounted()
  {
    setupAiChat()
    this.syncWindowSize()
    this.ballLeft = this.winWidth - this.ballSize - 14
    this.ballTop = this.winHeight - this.ballSize - 150
    // #ifndef H5
    this.bindKeyboard();
    // #endif
  },

  beforeUnmount()
  {
    this.unbindKeyboard()
  },

  methods:
  {
    /**
     * 同步窗口尺寸并重算抽屉高度
     * 抽屉高度不用 vh：小程序里 vh 与底部安全区叠加后不可控（真机上会顶出屏幕）
     * @returns {void}
     */
    syncWindowSize()
    {
      const info = uni.getSystemInfoSync()
      this.winWidth = info.windowWidth || 375
      this.winHeight = info.windowHeight || 667
      this.statusBarHeight = info.statusBarHeight || 0
      this.panelHeight = Math.round(this.winHeight * 0.85)
    },

    /**
     * 监听键盘高度（小程序 / App）：输入框聚焦时抽屉整体上移，避免被键盘盖住
     * @returns {void}
     */
    bindKeyboard()
    {
      if (typeof uni.onKeyboardHeightChange !== 'function' || this._keyboardHandler)
      {
        return
      }
      this._keyboardHandler = (res) =>
      {
        this.keyboardHeight = (res && res.height) || 0
      }
      uni.onKeyboardHeightChange(this._keyboardHandler)
    },

    /**
     * 解绑键盘高度监听
     * @returns {void}
     */
    unbindKeyboard()
    {
      if (!this._keyboardHandler)
      {
        return
      }
      if (typeof uni.offKeyboardHeightChange === 'function')
      {
        uni.offKeyboardHeightChange(this._keyboardHandler)
      }
      this._keyboardHandler = null
      this.keyboardHeight = 0
    },

    /**
     * 展开面板并初始化聊天状态（初始化幂等，重复展开不会重复请求）
     * @returns {Promise<void>}
     */
    async handleOpen()
    {
      this.syncWindowSize()
      this.opened = true
      // 首次展开才挂载聊天主体，之后仅用显隐切换：
      // 避免抽屉反复创建/销毁输入框（textarea）触发 uni-app ResizeSensor 的空引用报错
      this.bodyMounted = true
      this.openedAt = Date.now()
      this.panelOffset = 0
      setupAiChat()
      this.$nextTick(() => this.bindToolbarDrag())
      if (this.ready)
      {
        return
      }
      this.ready = true
      try
      {
        await this.store.init()
        this.applyDefaultRole()
      }
      catch (e)
      {
        console.warn('[ds-aifloat] 聊天初始化失败:', e)
      }
    },

    /**
     * 收起面板
     * @returns {void}
     */
    handleClose()
    {
      // 小程序里输入框聚焦时软键盘会一直挂着盖住悬浮球，收起面板时顺手收起键盘
      if (typeof uni.hideKeyboard === 'function')
      {
        uni.hideKeyboard()
      }
      this.keyboardHeight = 0
      this.opened = false
      this.panelOffset = 0
      this.panelDragging = false
      this.unbindToolbarDrag()
    },

    /**
     * 点击遮罩关闭抽屉
     * 触摸设备上「点悬浮球」会先触发 touchend 打开面板，随后浏览器再补发一次合成 click，
     * 此时点击点已落在新出现的遮罩上；若不拦截，面板会被立即关闭，
     * 导致输入框（textarea）刚挂载就被销毁，uni-app ResizeSensor 下一帧读 offsetWidth 报 null。
     * 因此刚打开 350ms 内的遮罩点击忽略。
     * @returns {void}
     */
    handleMaskClick()
    {
      if (Date.now() - this.openedAt < 350)
      {
        return
      }
      if (this.keyboardHeight > 0)
      {
        if (typeof uni.hideKeyboard === 'function')
        {
          uni.hideKeyboard()
        }
        return
      }
      this.handleClose()
    },

    /**
     * 抽屉头部按下：记录起点（向下拖动可关闭抽屉）
     * @param {Object} e - 触摸事件
     * @returns {void}
     */
    handleHeadTouchStart(e)
    {
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
      if (!touch)
      {
        return
      }
      this.panelStartY = touch.clientY
      this.panelOffset = 0
      this.panelDragging = false
    },

    /**
     * 抽屉头部拖动：只允许向下位移
     * @param {Object} e - 触摸事件
     * @returns {void}
     */
    handleHeadTouchMove(e)
    {
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
      if (!touch)
      {
        return
      }
      const dy = touch.clientY - this.panelStartY
      if (dy <= 0)
      {
        return
      }
      if (!this.panelDragging && dy < 6)
      {
        return
      }
      this.panelDragging = true
      this.panelOffset = dy
    },

    /**
     * 抽屉头部松开：超过阈值则关闭，否则回弹
     * @returns {void}
     */
    handleHeadTouchEnd()
    {
      if (!this.panelDragging)
      {
        return
      }
      const shouldClose = this.panelOffset > 100
      this.panelDragging = false
      if (shouldClose)
      {
        this.panelOffset = this.winHeight
        setTimeout(() => this.handleClose(), 200)
        return
      }
      this.panelOffset = 0
    },

    /**
     * 绑定工具栏横向拖动（H5 桌面端鼠标拖动滚动）
     * 小程序 / App 的 scroll-view 原生支持滑动，无需处理
     * @returns {void}
     */
    bindToolbarDrag()
    {
      // #ifdef H5
      if (this._tbDragBound || !this.$el || !this.$el.querySelector)
      {
        return
      }
      const wrapper = this.$el.querySelector('.ai-toolbar__scroll')
      if (!wrapper)
      {
        return
      }
      const scroller = wrapper.querySelector('.uni-scroll-view') || this.findScrollable(wrapper) || wrapper
      if (!scroller)
      {
        return
      }
      const startDrag = (event) =>
      {
        if (event.button !== 0)
        {
          return
        }
        const state = { startX: event.clientX, startLeft: scroller.scrollLeft, moved: false }
        const onMove = (moveEvent) =>
        {
          const dx = moveEvent.clientX - state.startX
          if (!state.moved && Math.abs(dx) < 4)
          {
            return
          }
          state.moved = true
          scroller.scrollLeft = state.startLeft - dx
          if (moveEvent.cancelable)
          {
            moveEvent.preventDefault()
          }
        }
        const onUp = () =>
        {
          document.removeEventListener('mousemove', onMove)
          document.removeEventListener('mouseup', onUp)
          if (state.moved)
          {
            const stopClick = (clickEvent) => clickEvent.stopPropagation()
            wrapper.addEventListener('click', stopClick, { capture: true, once: true })
          }
        }
        document.addEventListener('mousemove', onMove)
        document.addEventListener('mouseup', onUp)
      }
      wrapper.addEventListener('mousedown', startDrag)
      this._tbDragBound = true
      this._tbDragHandler = startDrag
      this._tbDragWrapper = wrapper
      // #endif
    },

    /**
     * 解绑工具栏横向拖动
     * @returns {void}
     */
    unbindToolbarDrag()
    {
      // #ifdef H5
      if (this._tbDragWrapper && this._tbDragHandler)
      {
        this._tbDragWrapper.removeEventListener('mousedown', this._tbDragHandler)
      }
      this._tbDragBound = false
      this._tbDragHandler = null
      this._tbDragWrapper = null
      // #endif
    },

    /**
     * 查找可横向滚动的子节点
     * @param {Object} node - 起始节点
     * @returns {Object|null} 可滚动节点
     */
    findScrollable(node)
    {
      if (!node)
      {
        return null
      }
      if (node.scrollWidth > node.clientWidth + 2)
      {
        return node
      }
      const children = node.children || []
      for (let i = 0; i < children.length; i++)
      {
        const found = this.findScrollable(children[i])
        if (found)
        {
          return found
        }
      }
      return null
    },

    /**
     * 新建会话
     * 先中止当前流式输出，避免旧会话的流事件把消息继续写回新会话
     * @returns {void}
     */
    handleNewSession()
    {
      if (this.store.isStreaming)
      {
        this.store.stopMessage()
      }
      this.store.newSession()
      this.panelOffset = 0
      if (typeof uni.hideKeyboard === 'function')
      {
        uni.hideKeyboard()
      }
      uni.showToast({ title: '已新建会话', icon: 'none', duration: 1200 })
    },

    /**
     * 默认选中一个角色（未选中且后端有角色时）
     * @returns {void}
     */
    applyDefaultRole()
    {
      if (this.store.config.selectedRoles.length || !this.store.enabledRoles.length)
      {
        return
      }
      this.store.setSingleRole(this.store.enabledRoles[0].roleKey)
    },

    /**
     * 悬浮球触摸开始：记录起点
     * @param {Object} e - 触摸事件
     * @returns {void}
     */
    handleBallTouchStart(e)
    {
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
      if (!touch)
      {
        return
      }
      this.dragging = false
      this.touchStart = { x: touch.clientX, y: touch.clientY }
      this.originPos = { left: this.ballLeft, top: this.ballTop }
    },

    /**
     * 悬浮球拖动中：位移超过阈值视为拖动，并限定在窗口内
     * @param {Object} e - 触摸事件
     * @returns {void}
     */
    handleBallTouchMove(e)
    {
      if (!this.touchStart)
      {
        return
      }
      const touch = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0])
      if (!touch)
      {
        return
      }
      const dx = touch.clientX - this.touchStart.x
      const dy = touch.clientY - this.touchStart.y
      if (!this.dragging && Math.abs(dx) < 6 && Math.abs(dy) < 6)
      {
        return
      }
      this.dragging = true
      this.ballLeft = this.clamp(this.originPos.left + dx, 4, this.winWidth - this.ballSize - 4)
      this.ballTop = this.clamp(this.originPos.top + dy, 40, this.winHeight - this.ballSize - 100)
    },

    /**
     * 悬浮球触摸结束：未发生拖动则展开面板
     * @returns {void}
     */
    handleBallTouchEnd()
    {
      const moved = this.dragging
      this.dragging = false
      this.touchStart = null
      if (moved)
      {
        this.dragEndAt = Date.now()
        return
      }
      this.handleOpen()
    },

    /**
     * 悬浮球点击（桌面端 H5 鼠标场景）：拖动后 300ms 内的点击忽略
     * @returns {void}
     */
    handleBallClick()
    {
      if (Date.now() - this.dragEndAt < 300)
      {
        return
      }
      this.handleOpen()
    },

    /**
     * 数值限定在区间内
     * @param {Number} value - 原值
     * @param {Number} min - 最小值
     * @param {Number} max - 最大值
     * @returns {Number} 限定后的值
     */
    clamp(value, min, max)
    {
      if (value < min)
      {
        return min
      }
      return value > max ? max : value
    }
  }
}
</script>
