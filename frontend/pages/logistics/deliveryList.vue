<style lang="scss" scoped>
.delivery-list-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.dl-nav-back { font-weight: 400; }
.dl-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.dl-status-tabs { display: flex; flex-shrink: 0; gap: 16rpx; padding-bottom: 4rpx; }
.delivery-page-list { display: flex; flex-direction: column; gap: 24rpx; }
.dl-li-card { overflow: hidden; border-radius: 18rpx; }
</style>

<template>
  <view class="delivery-list-page">
    <!-- 顶部蓝渐变导航栏：返回/标题/右侧均用全局类 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack"><text class="dl-nav-back">‹</text></view>
      <text class="ds-nav-title">物流管理</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="dl-content">
      <!-- 顶部搜索：送货单 / 目的地 / 司机 -->
      <view class="ds-search">
        <text style="flex-shrink: 0;">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索送货单 / 目的地 / 司机"
          confirm-type="search"
          @confirm="handleSearch"
        />
        <text class="s-btn" @tap="handleSearch">查询</text>
      </view>

      <!-- 送货状态筛选横向标签 -->
      <view class="dl-status-tabs">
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

      <!-- 送货单列表 -->
      <view class="delivery-page-list" v-if="list.length">
        <cx2-ismcard
          class="dl-li-card"
          :key="item.id"
          v-for="item in list"
          :attValue="item"
          :fldList="deliveryFldList"
          :comTools="deliveryTools"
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
        <view class="e-ico"><text>🚚</text></view>
        <text class="e-txt">暂无送货单</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：DeliveryList
 * 功能说明：大蚝产业基础信息平台移动端「物流管理」列表页，还原原型 送货管理.html。
 *           顶部蓝渐变导航 + 搜索框（送货单/目的地/司机）+ 送货状态筛选标签，
 *           下方送货单卡片列表（单号/状态/司机路线/产品数量/发货时间/轨迹 + 编辑/删除），
 *           物流单据由业务端产生，本页不提供新增入口。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array} statusTabs - 送货状态筛选标签（全部/待装车/在途/已送达/已完成）
 * @prop {String} curStatus - 当前选中的送货状态
 * @prop {String} keyword - 搜索关键字
 * @prop {Array} list - 当前展示的送货单列表（含 tag 状态样式类）
 *
 * 事件说明：
 * @event handleBack - 返回上一页
 * @event handleSearch - 触发关键字查询
 * @event switchStatus - 切换送货状态筛选
 * @event refreshList - 按当前状态/关键字刷新送货单列表
 * @event goDetail - 点击卡片跳转送货单详情
 * @event goEdit - 点击编辑跳转送货单编辑
 * @event confirmDelete - 删除确认弹窗
 * @event handleDelete - 执行删除操作并刷新列表
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原送货管理列表页
 * 2026/10/12     毛健康      模块更名为「物流管理」（工作台分组标题/菜单项/页面标题统一）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/19     毛健康      物流单据由业务端产生，去掉底部「新增送货单」入口；
 *                         详情/编辑跳转同时带 id 与 no，修复编辑打开无数据
 */

// 引入接口 mock 注册
import '../../http/DeliveryList.js'

export default
{
  name: 'DeliveryList',

  data()
  {
    return {
      statusTabs: ['全部', '待装车', '在途', '已送达', '已完成'],
      curStatus: '全部',
      keyword: '',
      list: [],

      /**
       * 送货单卡片字段配置（cx2-ismcard 展示用），colname 与送货单对象属性名一致
       */
      deliveryFldList: [
        { colname: 'origin', namec: '始发地' },
        { colname: 'dest', namec: '目的地' },
        { colname: 'driver', namec: '司机' },
        { colname: 'product', namec: '产品' },
        { colname: 'qty', namec: '数量' },
        { colname: 'qtyUnit', namec: '单位' },
        { colname: 'load', namec: '发货时间' },
        { colname: 'trace', namec: '轨迹' }
      ],

      /**
       * 送货单卡片底部工具按钮配置（cx2-ismcard 展示用）
       */
      deliveryTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff' },
        { title: '编辑', color: '#1890ff', textColor: '#1890ff' },
        { title: '删除', color: '#ff4d4f', textColor: '#ff4d4f' }
      ]
    }
  },

  /**
   * 页面加载：初始化送货单列表
   */
  onLoad()
  {
    this.refreshList()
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
     * 触发关键字查询（搜索框回车或点击查询按钮）
     */
    handleSearch()
    {
      this.refreshList()
    },

    /**
     * 切换送货状态筛选并刷新列表
     * @param {String} t - 选中的送货状态（全部表示不过滤）
     */
    switchStatus(t)
    {
      if (this.curStatus === t)
      {
        return
      }
      this.curStatus = t
      this.refreshList()
    },

    /**
     * 加载送货单列表（按当前状态/关键字过滤）
     */
    async refreshList()
    {
      this.list = await uni.$g.api.filterDelivery(this.keyword, this.curStatus)
    },

    /**
     * 处理送货单卡片底部工具按钮点击，按标题分发到对应操作
     * @param {Object} action - 点击的工具按钮配置（含 title）
     * @param {Object} item - 当前送货单
     */
    handleCardAction(action, item)
    {
      const title = action && action.title
      if (title === '详情')
      {
        this.goDetail(item)
      }
      else if (title === '编辑')
      {
        this.goEdit(item)
      }
      else if (title === '删除')
      {
        this.confirmDelete(item)
      }
    },

    /**
     * 点击卡片跳转送货单详情
     * @param {Object} item - 当前点击的送货单
     */
    goDetail(item)
    {
      uni.navigateTo({
        // id 为主，no 兜底：列表若只有单号（历史数据）也能查到详情
        url: '/pages/logistics/deliveryDetail?id=' + item.id + '&no=' + encodeURIComponent(item.no || ''),
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 点击编辑跳转送货单编辑
     * @param {Object} item - 当前点击的送货单
     */
    goEdit(item)
    {
      uni.navigateTo({
        // 详情页按主键加载；no 一并带上，便于按单号兜底查询（旧链接只有 no 时也能显示）
        url: '/pages/logistics/deliveryDetail?id=' + item.id + '&no=' + encodeURIComponent(item.no || ''),
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 删除确认弹窗
     * @param {Object} item - 待删除的送货单
     */
    confirmDelete(item)
    {
      uni.showModal({
        title: '确认删除',
        content: '确定要删除送货单 ' + item.no + ' 吗？删除后无法恢复。',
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
     * 执行删除操作并刷新列表
     * @param {Number} id - 送货单ID
     */
    async handleDelete(id)
    {
      const result = await uni.$g.api.removeDelivery(id)
      if (result)
      {
        uni.showToast({ title: '删除成功', icon: 'success' })
        this.refreshList()
      }
      else
      {
        uni.showToast({ title: '删除失败', icon: 'none' })
      }
    }
  }
}
</script>
