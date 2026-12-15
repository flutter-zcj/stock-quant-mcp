<style lang="scss" scoped>
.info-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.info-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 16rpx 32rpx 180rpx; }
.info-page .ds-search .s-input { flex: 1; min-width: 0; }
.info-page .ds-search .s-btn { flex-shrink: 0; }
.info-list { display: flex; flex-direction: column; gap: 24rpx; }
.info-card { overflow: hidden; border-radius: 18rpx; }
.load-all { padding: 16rpx; font-size: 24rpx; color: #8c8c8c; text-align: center; }
</style>

<template>
  <view class="info-page">
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">{{ pageTitle }}</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="info-content">
      <view class="ds-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          :value="keyword"
          placeholder="搜索关键字"
          placeholder-class="s-ph"
          confirm-type="search"
          @input="onSearchInput"
          @confirm="onSearchConfirm"
        >
        <view class="s-btn" @tap="applyFilter">查询</view>
      </view>

      <view class="info-list" v-if="curList.length">
        <cx2-ismcard
          class="info-card"
          :key="item.id"
          v-for="item in curList"
          :attValue="item.att"
          :fldList="fldList"
          :comTools="cardTools"
          :comToolsBottom="true"
          :title="item.title"
          :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
          :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
          :elevation="4"
          @action-click="handleCardAction($event, item)"
        >
          <template #rightTop>
            <text class="ds-tag" :class="item.statusTag" v-if="item.statusText">{{ item.statusText }}</text>
          </template>
        </cx2-ismcard>
      </view>

      <view class="ds-empty" v-else>
        <view class="e-ico"><text>{{ ico }}</text></view>
        <text class="e-txt">暂无记录</text>
        <text class="e-sub">点击下方按钮新增</text>
      </view>

      <view class="load-all">{{ loadTitle }}</view>
    </view>

    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="goCreate">＋ 新增</view>
    </view>
  </view>
</template>

<script>
import '../../http/SupplyInfo.js'

/**
 * 组件名称：InfoList
 * 功能说明：信息发布下某一分类的卡片列表。字段来自该表 qrylevel=1 的列，支持搜索、详情、编辑、删除和新增。
 * 研发时间：2026/10/26
 * 研发人员：Marvin
 *
 * 参数说明：
 * @prop {String} catKey   - 分类标识（路由 key）
 * @prop {String} pageTitle - 页面标题
 * @prop {Array}  fldList  - 卡片字段
 * @prop {Array}  allList  - 全部记录
 * @prop {Array}  curList  - 过滤后的记录
 *
 * 事件说明：
 * @event loadData         - 查询列表
 * @event onSearchInput    - 输入即过滤（读事件里的值，不依赖输入框失焦）
 * @event onSearchConfirm  - 键盘搜索
 * @event applyFilter      - 本地关键字过滤
 * @event handleCardAction - 详情 / 编辑 / 删除
 * @event goCreate         - 新增
 *
 * 修改时间       人员        说明
 * 2026/10/26     Marvin      搜索改为输入即过滤。原先只在点「查询」时读 v-model，
 *                            输入框未失焦时关键字还是空的，列表不会变
 */
export default
{
  name: 'InfoList',

  data()
  {
    return {
      catKey: '',
      pageTitle: '信息发布',
      ico: '📋',
      keyword: '',
      fldList: [],
      allList: [],
      curList: [],
      cardTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff' },
        { title: '编辑', color: '#1890ff', textColor: '#1890ff' },
        { title: '删除', color: '#ff4d4f', textColor: '#ff4d4f' }
      ]
    }
  },

  computed:
  {
    /**
     * 底部条数提示
     * @returns {String} 提示文案
     */
    loadTitle()
    {
      const kw = this.keyword.trim()
      return kw ? ('匹配 ' + this.curList.length + ' 条') : ('已加载全部 · 共 ' + this.allList.length + ' 条')
    }
  },

  onLoad(options)
  {
    const opt = options || {}
    this.catKey = opt.key || ''
    const meta = uni.$g.api.getSupplyMeta(this.catKey)
    if (meta)
    {
      this.pageTitle = meta.publishName
      this.ico = meta.ico || '📋'
    }
    this.loadData()
    uni.$on('refresh-publish-list', this.onRefresh)
  },

  onUnload()
  {
    uni.$off('refresh-publish-list', this.onRefresh)
  },

  methods:
  {
    /**
     * 编辑页保存后刷新当前分类
     * @param {String} key - 分类标识
     */
    onRefresh(key)
    {
      if (key && key !== this.catKey) return
      this.loadData()
    },

    /**
     * 查询当前分类全部记录
     * @returns {Promise<void>}
     */
    async loadData()
    {
      if (!this.catKey)
      {
        uni.showToast({ title: '缺少分类参数', icon: 'none' })
        return
      }
      try
      {
        const res = await uni.$g.api.querySupplyCards(this.catKey, false)
        this.fldList = (res && res.fldList) || []
        this.allList = (res && res.list) || []
        this.applyFilter()
      }
      catch (e)
      {
        console.error('加载信息发布列表失败:', e)
        uni.showToast({ title: '列表加载失败', icon: 'none' })
      }
    },

    /**
     * 输入框每次输入都过滤。点「查询」时输入框往往还没失焦，v-model 仍是旧值
     * @param {Object} e - 输入事件
     */
    onSearchInput(e)
    {
      this.keyword = (e && e.detail && e.detail.value) || ''
      this.applyFilter()
    },

    /**
     * 键盘右下角搜索
     * @param {Object} e - 确认事件
     */
    onSearchConfirm(e)
    {
      if (e && e.detail && e.detail.value != null) this.keyword = e.detail.value
      this.applyFilter()
    },

    /**
     * 按关键字本地过滤（标题、状态、卡片字段）
     */
    applyFilter()
    {
      const kw = String(this.keyword || '').trim().toLowerCase()
      if (!kw)
      {
        this.curList = this.allList
        return
      }
      this.curList = this.allList.filter(function (r)
      {
        return String(r.search || '').toLowerCase().indexOf(kw) > -1
      })
    },

    /**
     * 分发卡片按钮
     * @param {Object} action - 按钮配置
     * @param {Object} item - 当前卡片
     */
    handleCardAction(action, item)
    {
      if (!action) return
      if (action.title === '详情') this.goDetail(item)
      else if (action.title === '编辑') this.goEdit(item)
      else if (action.title === '删除') this.handleDelete(item)
    },

    /**
     * 打开只读详情
     * @param {Object} item - 卡片
     */
    goDetail(item)
    {
      uni.navigateTo({
        url: '/pages/supply/supplyDetail?key=' + encodeURIComponent(this.catKey)
          + '&id=' + encodeURIComponent(item.id)
          + '&title=' + encodeURIComponent(this.pageTitle)
      })
    },

    /**
     * 打开编辑页
     * @param {Object} item - 卡片
     */
    goEdit(item)
    {
      uni.navigateTo({
        url: '/pages/publish/infoEdit?key=' + encodeURIComponent(this.catKey) + '&id=' + encodeURIComponent(item.id)
      })
    },

    /**
     * 新增
     */
    goCreate()
    {
      uni.navigateTo({
        url: '/pages/publish/infoEdit?key=' + encodeURIComponent(this.catKey)
      })
    },

    /**
     * 删除当前记录
     * @param {Object} item - 卡片
     */
    handleDelete(item)
    {
      const self = this
      uni.showModal({
        title: '提示',
        content: '确定删除「' + (item.title || '该记录') + '」？',
        confirmColor: '#f5222d',
        success: async function (res)
        {
          if (!res.confirm) return
          try
          {
            await uni.$g.api.deleteSupply(self.catKey, item.id)
            uni.showToast({ title: '已删除', icon: 'none' })
            await self.loadData()
          }
          catch (e)
          {
            console.error('删除信息失败:', e)
            uni.showToast({ title: '删除失败，请重试', icon: 'none' })
          }
        }
      })
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack()
    }
  }
}
</script>
