<style lang="scss" scoped>
.supply-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.supply-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 16rpx 32rpx 180rpx; }
.cat-bar { display: flex; flex-wrap: wrap; gap: 16rpx; padding: 24rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.cat-chip { display: flex; align-items: center; gap: 8rpx; padding: 12rpx 24rpx; border: 1rpx solid transparent; background: #f4f6fa; font-size: 26rpx; color: #595959; border-radius: 999rpx; }
.cat-chip.active { border-color: #1890ff; background: #e6f7ff; font-weight: 600; color: #1890ff; }
.supp-card { display: flex; align-items: flex-start; gap: 20rpx; padding: 24rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.supp-card + .supp-card { margin-top: 20rpx; }
.supp-cover { position: relative; display: flex; flex-shrink: 0; align-items: center; justify-content: center; overflow: hidden; width: 200rpx; height: 150rpx; border-radius: 12rpx; background: linear-gradient(135deg, #53A1FF 0%, #0E5BB8 100%); }
.supp-cover.has-img { background: #FFFFFF; }
.supp-cover-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.supp-ph { font-size: 44rpx; color: rgba(255, 255, 255, 0.9); }
.supp-body { display: flex; flex: 1; flex-direction: column; gap: 8rpx; min-width: 0; }
.supp-t { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 30rpx; font-weight: 600; color: #262626; line-height: 1.4; }
.supp-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; }
.supp-meta { font-size: 24rpx; color: #8c8c8c; }
.lc-extra { display: flex; flex-direction: column; align-items: flex-start; gap: 4rpx; font-size: 24rpx; line-height: 1.5; }
.ex-line { display: flex; flex-wrap: wrap; align-items: baseline; width: 100%; }
.lc-extra .ex-k { margin-right: 12rpx; color: #8c8c8c; }
.lc-extra .ex-v { font-weight: 600; color: #262626; word-break: break-all; }
.load-all { padding: 16rpx; font-size: 24rpx; color: #8c8c8c; text-align: center; }
</style>

<template>
  <view class="supply-page">
    <view class="ds-nav">
      <view class="ds-nav-title">供求信息</view>
    </view>

    <view class="supply-content">
      <view class="cat-bar">
        <view
          class="cat-chip"
          :class="{ active: curGroup === g.name }"
          :key="g.name"
          v-for="g in groups"
          @click="switchGroup(g)"
        >
          <text>{{ g.name }}</text>
        </view>
      </view>

      <view class="cat-bar" v-if="curItems.length">
        <view
          class="cat-chip"
          :class="{ active: curKey === c.key }"
          :key="c.key"
          v-for="c in curItems"
          @click="switchCat(c)"
        >
          <text>{{ c.ico }}</text>
          <text>{{ c.name }}</text>
        </view>
      </view>

      <view class="ds-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索关键字"
          placeholder-class="s-ph"
          @confirm="applyFilter"
        >
        <text class="s-btn" @click="applyFilter">查询</text>
      </view>

      <view v-if="curList.length">
        <view
          class="supp-card"
          :key="r.id"
          v-for="r in curList"
          @click="openDetail(r)"
        >
          <view class="supp-cover" :class="{ 'has-img': !!r.cover }">
            <image
              class="supp-cover-img"
              v-if="r.cover"
              :src="r.cover"
              mode="aspectFill"
            />
            <text class="supp-ph" v-else>{{ curIco }}</text>
          </view>
          <view class="supp-body">
            <view class="supp-t">{{ r.title }}</view>
            <view class="supp-tags">
              <text class="ds-tag blue">{{ curName }}</text>
            </view>
            <view class="lc-extra" v-if="r.extras.length">
              <view class="ex-line" :key="ex.k + '-' + index" v-for="(ex, index) in previewExtras(r)">
                <text class="ex-k">{{ ex.k }}</text>
                <text class="ex-v">{{ ex.v }}</text>
              </view>
            </view>
            <view class="supp-meta">{{ r.date }}</view>
          </view>
        </view>
      </view>

      <view class="ds-empty" v-else>
        <view class="e-ico">
          <text>{{ curIco }}</text>
        </view>
        <text class="e-txt">暂无已发布信息</text>
        <text class="e-sub">换个分类或关键字试试</text>
      </view>

      <view class="load-all">{{ loadTitle }}</view>
    </view>

    <ds-tabbar active="supply" />

    <ds-aifloat />
  </view>
</template>

<script>
import '../../http/SupplyInfo.js'

/**
 * 组件名称：SupplyCenter
 * 功能说明：底部 Tab「供求信息」。版式对齐公共信息页：分组 + 分类条 + 搜索 + 文字卡片。
 *   分组为供求信息、物流信息；子分类与门户导航一致，只展示已发布记录。
 * 研发时间：2026/10/26
 * 研发人员：Marvin
 *
 * 修改时间       人员        说明
 * 2026/11/04     毛健康      补充修改记录，代码格式规范化
 * 2026/11/20     毛健康      卡片改为左图右文：显示封面（cover_image / ext_images 首图），无图时用渐变 + 分类图标占位
 *
 * 参数说明：
 * @prop {Array}  groups   - 分组（name / items）
 * @prop {String} curGroup - 当前分组名
 * @prop {String} curKey   - 当前分类标识
 * @prop {String} keyword  - 搜索关键字
 * @prop {Array}  allList  - 当前分类的全部已发布卡片
 * @prop {Array}  curList  - 按关键字过滤后的卡片
 *
 * 事件说明：
 * @event loadGroups  - 读取分类并加载第一个分类的列表
 * @event switchGroup - 切换供求 / 物流
 * @event switchCat   - 切换子分类并重新查询
 * @event applyFilter - 按关键字本地过滤
 * @event openDetail  - 打开详情
 */
export default
{
  name: 'SupplyCenter',

  data()
  {
    return {
      groups: [],
      curGroup: '',
      curKey: '',
      keyword: '',
      allList: [],
      curList: []
    }
  },

  computed:
  {
    /**
     * 当前分组下的子分类
     * @returns {Array} 分类目录项
     */
    curItems()
    {
      const g = this.groups.find((it) => it.name === this.curGroup)
      return (g && g.items) || []
    },

    /**
     * 当前子分类
     * @returns {Object} 分类项
     */
    curCat()
    {
      return this.curItems.find((it) => it.key === this.curKey) || {}
    },

    /**
     * 当前分类名称
     * @returns {String} 名称
     */
    curName()
    {
      return this.curCat.name || ''
    },

    /**
     * 当前分类图标
     * @returns {String} 图标
     */
    curIco()
    {
      return this.curCat.ico || '📋'
    },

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

  onLoad()
  {
    this.loadGroups()
  },

  methods:
  {
    /**
     * 读取分类并加载第一个子分类
     * @returns {Promise<void>}
     */
    async loadGroups()
    {
      try
      {
        const groups = await uni.$g.api.getSupplyGroups()
        this.groups = groups || []
        const first = this.groups[0]
        this.curGroup = first ? first.name : ''
        const cat = first && first.items && first.items[0]
        this.curKey = cat ? cat.key : ''
        if (this.curKey) await this.loadList()
      }
      catch (e)
      {
        console.error('加载供求信息分类失败:', e)
        uni.showToast({ title: '分类加载失败', icon: 'none' })
      }
    },

    /**
     * 查询当前分类的已发布列表
     * @returns {Promise<void>}
     */
    async loadList()
    {
      if (!this.curKey) return
      try
      {
        const res = await uni.$g.api.querySupplyCards(this.curKey, true)
        this.allList = (res && res.list) || []
        this.applyFilter()
      }
      catch (e)
      {
        console.error('加载供求信息失败:', e)
        this.allList = []
        this.curList = []
        uni.showToast({ title: '列表加载失败', icon: 'none' })
      }
    },

    /**
     * 切换供求 / 物流分组，并选中该组第一项
     * @param {Object} g - 分组
     * @returns {Promise<void>}
     */
    async switchGroup(g)
    {
      if (!g || g.name === this.curGroup) return
      this.curGroup = g.name
      this.keyword = ''
      const cat = g.items && g.items[0]
      this.curKey = cat ? cat.key : ''
      await this.loadList()
    },

    /**
     * 切换子分类
     * @param {Object} c - 分类项
     * @returns {Promise<void>}
     */
    async switchCat(c)
    {
      if (!c || c.key === this.curKey) return
      this.curKey = c.key
      this.keyword = ''
      await this.loadList()
    },

    /**
     * 按关键字本地过滤
     */
    applyFilter()
    {
      const kw = this.keyword.trim()
      if (!kw)
      {
        this.curList = this.allList
        return
      }
      this.curList = this.allList.filter(function (r) { return r.search.indexOf(kw) > -1 })
    },

    /**
     * 卡片上最多展示 3 个字段
     * @param {Object} r - 卡片
     * @returns {Array} 字段
     */
    previewExtras(r)
    {
      return (r.extras || []).slice(0, 3)
    },

    /**
     * 打开详情
     * @param {Object} r - 卡片
     */
    openDetail(r)
    {
      const title = encodeURIComponent(this.curName || '')
      uni.navigateTo({
        url: '/pages/supply/supplyDetail?key=' + encodeURIComponent(this.curKey) + '&id=' + encodeURIComponent(r.id) + '&title=' + title
      })
    }
  }
}
</script>
