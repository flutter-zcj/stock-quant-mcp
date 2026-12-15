<style lang="scss" scoped>
.ledger-list-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.ledger-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 160rpx; }
.ledger-tabs { display: flex; align-items: center; gap: 16rpx; overflow-x: auto; white-space: nowrap; }
.ledger-tab { flex-shrink: 0; padding: 12rpx 30rpx; border: 1rpx solid #e5e5e5; background: #ffffff; font-size: 26rpx; color: #595959; border-radius: 32rpx; transition: all 0.2s; }
.ledger-tab.active { border-color: #1890ff; background: #e6f7ff; font-weight: 600; color: #1890ff; }
.ledger-list { display: flex; flex-direction: column; gap: 24rpx; }
.ledger-card { overflow: hidden; border-radius: 18rpx; }
</style>

<template>
  <view class="ledger-list-page">
    <!-- 顶部蓝渐变导航栏 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="goBack"><text>‹</text></view>
      <text class="ds-nav-title">生产台账</text>
      <view class="ds-nav-right"></view>
    </view>

    <!-- 内容区 -->
    <view class="ledger-content">
      <!-- 顶部搜索框 + 查询 -->
      <view class="ds-search">
        <text style="font-size: 30rpx; flex-shrink: 0;">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索加工批次 / 产品名称"
          confirm-type="search"
          @input="handleSearch"
        />
        <view class="s-btn" @tap="refreshList">
          <text>查询</text>
        </view>
      </view>

      <!-- 类别筛选横滚标签（取自 cx_fldvalue 字典 product_type：全部/速冻蚝/即食蚝） -->
      <view class="ledger-tabs">
        <view
          class="ledger-tab"
          :class="{ active: curCategory === t }"
          :key="t"
          v-for="t in tabs"
          @tap="switchCategory(t)"
        >
          <text>{{ t }}</text>
        </view>
      </view>

      <!-- 生产台账卡片列表 -->
      <view class="ledger-list" v-if="list.length">
        <cx2-ismcard
          class="ledger-card"
          :key="item.id"
          v-for="item in list"
          :attValue="item"
          :fldList="ledgerFldList"
          :comTools="ledgerTools"
          :title="item.no + '「' + item.product + '」'"
          :keyTextStyle="{ color: '#909399', fontSize: '26rpx' }"
          :valueTextStyle="{ color: '#262626', fontSize: '28rpx' }"
          :elevation="4"
          @action-click="handleCardAction($event, item)"
        >
          <template #rightTop>
            <text class="ds-tag" :class="item.tag">{{ item.state }}</text>
          </template>
        </cx2-ismcard>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>🗂</text></view>
        <text class="e-txt">暂无生产台账</text>
        <text class="e-sub">切换类别或调整搜索条件试试</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：LedgerList
 * 功能说明：大蚝产业基础信息平台移动端「生产台账」列表页，100%还原原型 生产台账.html。
 *           顶部蓝渐变导航 + 搜索框(查询) + 类别筛选标签（**取自 cx_fldvalue 字典 product_type**，
 *           库里只有 速冻蚝/即食蚝，不再写死），下方加工批次台账卡片列表
 *           （批次号「产品」/状态标签/合规标签/日期/原料/重量规格/关联养殖场/环节 + 编辑/删除操作条），
 *           点击卡片进入详情。
 *           性能约定：进页面只做**一次**全量加载，切换类别/关键词一律在内存里过滤，不再重复查库。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array} tabs - 类别筛选横滚标签（全部 + 字典 product_type）
 * @prop {String} curCategory - 当前选中的类别筛选
 * @prop {String} keyword - 搜索关键词（批次号/产品名称/原料批次）
 * @prop {Array} allList - 全量台账列表（只查一次）
 * @prop {Array} list - 当前展示的台账列表（allList 过滤后，含 tag/stTag 标签样式）
 * @prop {Array} ledgerFldList - 台账卡片的字段配置（kv 展示）
 * @prop {Array} ledgerTools - 台账卡片操作按钮（编辑/删除）
 *
 * 事件说明：
 * @event onLoad - 页面加载，取类别字典并加载一次全量
 * @event init - 取类别筛选项 + 首次加载
 * @event loadData - 全量加载台账（进页面 / 删除后）
 * @event applyFilter - 按当前类别/关键词本地过滤
 * @event goBack - 返回上一页
 * @event handleSearch - 关键词输入触发筛选
 * @event refreshList - 按当前类别/关键词刷新列表（本地）
 * @event switchCategory - 切换类别筛选（本地）
 * @event goDetail - 点击卡片跳转生产台账详情
 * @event handleCardAction - 卡片按钮点击（编辑/删除）
 * @event confirmDelete - 删除确认并重新加载
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原生产台账列表页
 * 2026/10/14     毛健康      去掉重复全量查询：onLoad 只加载一次（原 loadData+applyFilter 会查两遍），
 *                         类别切换/搜索改为本地过滤；类别标签改由字典 product_type 生成，
 *                         去掉库里不存在的「半壳蚝」
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/04     毛健康      补充列表刷新监听：新增/编辑保存返回后自动刷新列表，避免展示旧数据
 */

// 引入接口 mock 注册
import '../../http/LedgerList.js'

export default
{
  name: 'LedgerList',

  data()
  {
    return {
      // 类别筛选来自 cx_fldvalue 字典 product_type（库里只有 速冻蚝/即食蚝），不再页面写死
      tabs: ['全部'],
      curCategory: '全部',
      keyword: '',
      // 进页面只查一次全量，allList 保存全量、list 保存按类别/关键词过滤后的结果
      allList: [],
      list: [],
      // 台账卡片字段配置（kv 展示，字段来自列表记录）
      ledgerFldList: [
        { colname: 'status', namec: '质检状态' },
        { colname: 'date', namec: '日期' },
        { colname: 'ylbatch', namec: '原料批次' },
        { colname: 'spec', namec: '规格' },
        { colname: 'factory', namec: '关联养殖场' },
        { colname: 'steps', namec: '加工环节' }
      ],
      // 台账卡片操作按钮（>2 显示在卡片底部）
      ledgerTools: [
        { title: '详情', color: '#1890ff', textColor: '#1890ff', iconColor: '#1890ff' },
        { title: '编辑', color: '#1890ff', textColor: '#1890ff', iconColor: '#1890ff' },
        { title: '删除', color: '#ff4d4f', textColor: '#ff4d4f', iconColor: '#ff4d4f' }
      ]
    }
  },

  /**
   * 页面加载：取类别筛选项 + 加载一次全量台账
   */
  onLoad()
  {
    this.init()
    // 新增/编辑保存后回到本页时刷新列表
    uni.$on('refresh-ledger-list', this.loadData)
  },

  onUnload()
  {
    uni.$off('refresh-ledger-list', this.loadData)
  },

  methods:
  {
    /**
     * 初始化：类别筛选项（字典）+ 首次全量加载
     */
    async init()
    {
      this.tabs = await uni.$g.api.getLedgerCategories()
      if (this.tabs.indexOf(this.curCategory) === -1) this.curCategory = this.tabs[0] || '全部'
      await this.loadData()
    },

    /**
     * 加载全量台账（进页面/删除后各查一次），随后按当前条件本地过滤
     */
    async loadData()
    {
      this.allList = await uni.$g.api.getLedgerList()
      this.applyFilter()
    },

    /**
     * 按当前类别/关键词**本地**过滤（不查库）
     */
    applyFilter()
    {
      this.list = uni.$g.api.filterLedger(this.allList, this.curCategory, this.keyword)
    },

    /**
     * 返回上一页
     */
    goBack()
    {
      uni.navigateBack({ delta: 1 })
    },

    /**
     * 关键词输入触发筛选（本地过滤，不查库）
     */
    handleSearch()
    {
      this.applyFilter()
    },

    /**
     * 按当前类别/关键词刷新列表
     */
    refreshList()
    {
      this.applyFilter()
    },

    /**
     * 切换类别筛选（本地过滤，不查库）
     * @param {String} category - 类别（全部/速冻蚝/即食蚝）
     */
    switchCategory(category)
    {
      if (this.curCategory === category) return
      this.curCategory = category
      this.applyFilter()
    },

    /**
     * 点击卡片跳转生产台账详情
     * @param {Object} item - 台账对象
     */
    goDetail(item)
    {
      uni.navigateTo({
        url: '/pages/production/ledgerDetail?id=' + encodeURIComponent(item.id),
        fail: () => { uni.showToast({ title: '页面打开失败', icon: 'none' }) }
      })
    },

    /**
     * 卡片按钮点击：基于按钮标题分发到详情/编辑/删除
     * @param {Object} action - ismcard 按钮配置对象（title 等）
     * @param {Object} item - 当前被点击卡片对应的台账记录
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
        this.goEdit(item)
      }
      else if (action.title === '删除')
      {
        this.confirmDelete(item)
      }
    },

    /**
     * 点击编辑跳转生产台账编辑
     * @param {Object} item - 台账对象
     */
    goEdit(item)
    {
      uni.navigateTo({
        url: '/pages/production/ledgerEdit?id=' + encodeURIComponent(item.id),
        fail: () => { uni.showToast({ title: '页面打开失败', icon: 'none' }) }
      })
    },

    /**
     * 删除生产台账：确认后调用接口并刷新
     * @param {Object} item - 台账对象
     */
    confirmDelete(item)
    {
      const self = this
      uni.showModal({
        title: '提示',
        content: '确定删除生产台账「' + item.no + '」' + item.product + '吗？删除后无法恢复。',
        success: async function (res)
        {
          if (res.confirm)
          {
            const ok = await uni.$g.api.removeLedger(item.no)
            if (ok)
            {
              uni.showToast({ title: '已删除', icon: 'success' })
              // 数据变了 → 重新全量加载一次（其余场景一律本地过滤）
              self.loadData()
            }
            else
            {
              uni.showToast({ title: '删除失败', icon: 'none' })
            }
          }
        }
      })
    }
  }
}
</script>
