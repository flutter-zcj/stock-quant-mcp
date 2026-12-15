<style lang="scss" scoped>
.purify-list-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.pf-nav-back { font-weight: 400; }
.pf-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.pf-status-tabs { display: flex; flex-shrink: 0; gap: 16rpx; padding-bottom: 4rpx; }
.pf-page-list { display: flex; flex-direction: column; gap: 24rpx; }
.pf-li-card { overflow: hidden; border-radius: 18rpx; }
.pf-btn-bar { position: fixed; display: flex; gap: 20rpx; left: 0; right: 0; bottom: 0; z-index: 200; padding: 24rpx 32rpx; padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); border-top: 1rpx solid #f0f0f0; background: rgba(255, 255, 255, 0.97); box-shadow: 0 -12rpx 40rpx rgba(23, 33, 58, 0.06); }
</style>

<template>
  <view class="purify-list-page">
    <!-- 顶部蓝渐变导航栏：返回/标题/右侧均用全局类 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack"><text class="pf-nav-back">‹</text></view>
      <text class="ds-nav-title">净化记录</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="pf-content">
      <!-- 顶部搜索：关键字（批次/产品/净化设施） + 查询 -->
      <view class="ds-search">
        <text style="flex-shrink: 0;">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索批次 / 产品 / 净化设施"
          confirm-type="search"
          @confirm="handleSearch"
        />
        <text class="s-btn" @tap="handleSearch">查询</text>
      </view>

      <!-- 状态筛选横向标签 -->
      <view class="pf-status-tabs">
        <view
          class="ds-seg-item"
          :class="{ active: curStatus === t }"
          :key="t"
          v-for="t in statusTabs"
          @tap="switchStatus(t)"
        >
          <text>{{ t }}</text>
        </view>
      </view>

      <!-- 净化记录列表 -->
      <view class="pf-page-list" v-if="list.length">
        <cx2-ismcard
          class="pf-li-card"
          :key="item.id"
          v-for="item in list"
          :attValue="item"
          :fldList="purifyFldList"
          :comTools="purifyTools"
          :title="item.no"
          :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
          :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
          :elevation="4"
          @action-click="handleCardAction($event, item)"
        >
          <template #rightTop>
            <text class="ds-tag" :class="item.tag">{{ item.status }}</text>
          </template>
        </cx2-ismcard>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🌊</text></view>
        <text class="e-txt">暂无净化记录</text>
        <text class="e-sub">点击下方按钮新增净化记录</text>
      </view>
    </view>

    <!-- 底部操作栏：新增净化记录 -->
    <view class="pf-btn-bar">
      <view class="ds-btn primary block" @tap="goAdd"><text>＋ 新增净化记录</text></view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：PurifyList
 * 功能说明：大蚝产业基础信息平台移动端「净化记录」列表页，还原原型 净化记录.html。
 *           顶部蓝渐变导航 + 搜索框（批次/产品/净化设施）+ 状态筛选标签，
 *           下方净化批次卡片列表（批次编号/产品品名/净化设施/净化开始结束时间/数量/
 *           状态标签 + 编辑/删除），底部固定「新增净化记录」入口。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array} statusTabs - 净化状态筛选标签（全部/净化中/完成/待净化）
 * @prop {String} curStatus - 当前选中的净化状态
 * @prop {String} keyword - 搜索关键字
 * @prop {Array} list - 当前展示的净化批次记录列表（含 tag 状态样式类）
 *
 * 事件说明：
 * @event handleBack - 返回上一页
 * @event handleSearch - 触发关键字查询（本地过滤）
 * @event switchStatus - 切换净化状态筛选（本地过滤）
 * @event loadData - 全量加载净化记录（进页面/保存后/删除后）
 * @event applyFilter - 按当前状态/关键字本地过滤
 * @event refreshList - 按当前状态/关键字刷新净化记录列表（本地过滤）
 * @event goDetail - 点击卡片跳转净化记录详情
 * @event goEdit - 点击编辑跳转净化记录编辑
 * @event goAdd - 点击新增跳转批次选择页（选定加工批次后再进入净化记录编辑）
 * @event onPurifyRefresh - 收到净化记录编辑页的保存通知后重新加载
 * @event confirmDelete - 删除确认弹窗
 * @event handleDelete - 执行删除操作并重新加载
 * @event formatNumber - 千分位格式化数量
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原净化记录列表页
 * 2026/10/12     毛健康      「新增净化记录」改为先经批次选择页选加工批次；补上 refresh-purify 监听使保存后列表自动刷新
 * 2026/10/14     毛健康      去掉重复全量查询：进页面只查一次（loadData），
 *                         切状态/搜索改为本地过滤（原来每次都要重查净化表 + 加工批次表两张表）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入接口 mock 注册
import '../../http/PurifyList.js'

export default
{
  name: 'PurifyList',

  data()
  {
    return {
      // 净化状态筛选项（对齐 proc_step_purification.completion_status）
      statusTabs: ['全部', '待录入', '已完成'],
      curStatus: '全部',
      keyword: '',
      // allList 保存一次全量查询的结果，list 保存按状态/关键字过滤后的结果（过滤一律在内存里做）
      allList: [],
      list: [],
      // 净化记录卡片字段配置（kv 展示，对齐 proc_step_purification 真实列）
      purifyFldList: [
        { colname: 'product', namec: '产品品名' },
        { colname: 'method', namec: '净化方式' },
        { colname: 'tStart', namec: '净化开始' },
        { colname: 'tEnd', namec: '净化结束' },
        { colname: 'temp', namec: '水温(℃)' },
        { colname: 'sal', namec: '盐度(‰)' }
      ],
      // 净化记录卡片操作按钮（>2 显示在卡片底部）
      purifyTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff' },
        { title: '编辑', color: '#1890ff', textColor: '#1890ff' },
        { title: '删除', color: '#ff4d4f', textColor: '#ff4d4f' }
      ]
    }
  },

  /**
   * 页面加载：初始化净化记录列表
   */
  onLoad()
  {
    this.loadData()
    // 净化记录编辑页保存后会 emit refresh-purify，此处监听以便返回列表时刷新
    uni.$on('refresh-purify', this.onPurifyRefresh)
  },

  /**
   * 页面卸载：移除刷新监听，避免重复绑定
   */
  onUnload()
  {
    uni.$off('refresh-purify', this.onPurifyRefresh)
  },

  methods:
  {
    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack()
    },

    /**
     * 触发关键字查询（搜索框回车或点击查询按钮，本地过滤不查库）
     */
    handleSearch()
    {
      this.applyFilter()
    },

    /**
     * 切换净化状态筛选并刷新列表（本地过滤，不查库）
     * @param {String} t - 选中的净化状态（全部表示不过滤）
     */
    switchStatus(t)
    {
      if (this.curStatus === t)
      {
        return
      }
      this.curStatus = t
      this.applyFilter()
    },

    /**
     * 加载净化记录全量列表（进页面/保存后/删除后各查一次），随后按当前条件本地过滤
     */
    async loadData()
    {
      this.allList = await uni.$g.api.getPurifyList()
      this.applyFilter()
    },

    /**
     * 按当前状态/关键字**本地**过滤（不查库）
     */
    applyFilter()
    {
      const status = this.curStatus === '全部' ? '' : this.curStatus
      const list = uni.$g.api.filterPurify(this.allList, this.keyword, status)
      list.forEach((it) =>
      {
        it.tag = uni.$g.api.getPurifyStatusTag(it.status)
      })
      this.list = list
    },

    /**
     * 按当前状态/关键字刷新列表（本地过滤，不查库）
     */
    refreshList()
    {
      this.applyFilter()
    },

    /**
     * 卡片按钮点击：基于按钮标题分发到详情/编辑/删除
     * @param {Object} action - ismcard 按钮配置对象（title 等）
     * @param {Object} item - 当前被点击卡片对应的净化记录
     */
    handleCardAction(action, item)
    {
      if (!action)
      {
        return
      }
      if (action.title === '详情')
      {
        this.goDetail(item)
      }
      else if (action.title === '编辑')
      {
        this.goEdit(item.id)
      }
      else if (action.title === '删除')
      {
        this.confirmDelete(item)
      }
    },

    /**
     * 点击卡片跳转净化记录详情
     * @param {Object} item - 当前点击的净化批次记录
     */
    goDetail(item)
    {
      uni.navigateTo({
        url: '/pages/processing/purifyDetail?id=' + item.id,
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 点击编辑跳转净化记录编辑
     * @param {Number} id - 净化批次记录ID
     */
    goEdit(id)
    {
      uni.navigateTo({
        url: '/pages/processing/purifyEdit?id=' + id,
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 点击新增：先进入批次选择页选择加工批次，再由批次选择页进入净化记录编辑（新增模式）
     */
    goAdd()
    {
      uni.navigateTo({
        url: '/pages/processing/batchSelect?link=' + encodeURIComponent('净化') + '&target=purifyEdit',
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 收到净化记录编辑页的保存通知后重新加载（数据变了 → 需重查一次）
     */
    onPurifyRefresh()
    {
      this.loadData()
    },

    /**
     * 删除确认弹窗
     * @param {Object} item - 待删除的净化批次记录
     */
    confirmDelete(item)
    {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除净化记录 ' + item.no + ' 吗？删除后无法恢复。',
        success: (res) =>
        {
          if (res.confirm)
          {
            this.handleDelete(item.id)
          }
        }
      })
    },

    /**
     * 执行删除操作并刷新列表（数据变了 → 需重查一次）
     * @param {Number} id - 净化批次记录ID
     */
    async handleDelete(id)
    {
      const result = await uni.$g.api.removePurify(id)
      if (result)
      {
        uni.showToast({ title: '删除成功', icon: 'success' })
        this.loadData()
      }
      else
      {
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    },

    /**
     * 千分位格式化数量
     * @param {Number} num - 需要格式化的数字
     * @returns {String} 格式化后的字符串
     */
    formatNumber(num)
    {
      if (!num && num !== 0) return '0'
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }
  }
}
</script>
