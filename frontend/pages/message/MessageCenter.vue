<style lang="scss" scoped>
.msg-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.msg-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 16rpx 32rpx 32rpx; }
.cat-bar { display: flex; flex-wrap: wrap; gap: 16rpx; padding: 24rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.cat-chip { display: flex; align-items: center; gap: 8rpx; padding: 12rpx 24rpx; border: 1rpx solid transparent; background: #f4f6fa; font-size: 26rpx; color: #595959; border-radius: 999rpx; }
.cat-chip.active { border-color: #1890ff; background: #e6f7ff; font-weight: 600; color: #1890ff; }
.cat-chip .chip-ico { font-size: 26rpx; }
.sub-select { display: flex; align-items: center; gap: 16rpx; padding: 24rpx 28rpx; border: 1rpx solid #e4e9f0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.sub-select .ss-k { flex-shrink: 0; font-size: 28rpx; color: #8c8c8c; }
.sub-select .ss-v { flex: 1; overflow: hidden; min-width: 0; font-size: 28rpx; font-weight: 600; color: #262626; text-align: right; white-space: nowrap; text-overflow: ellipsis; }
.sub-select .ss-arw { flex-shrink: 0; font-size: 32rpx; line-height: 1; color: #c0c4cc; }
.ds-search { display: flex; align-items: center; gap: 20rpx; padding: 20rpx 28rpx; border: 1rpx solid #e4e9f0; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-search .s-ico { flex-shrink: 0; font-size: 30rpx; color: #8c8c8c; }
.ds-search .s-input { flex: 1; min-width: 0; font-size: 28rpx; }
.ds-search .s-btn { flex-shrink: 0; font-size: 28rpx; font-weight: 600; color: #1890ff; }
.cards-wrap { display: flex; flex-direction: column; }
.is-read .lc-t { color: #8c8c8c; }
.ds-li-card-notice { display: flex; flex-direction: column; overflow: hidden; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-li-card-notice .lc-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; padding: 8rpx 28rpx 0; }
.ds-li-card-notice .lc-tags .ds-tag { margin: 0; }
.ds-li-card-notice.has-extra .lc-meta { padding-bottom: 8rpx; }
.ds-li-card-notice .lc-extra { padding: 0 28rpx 24rpx; font-size: 26rpx; }
.ds-li-card-notice .lc-extra .ex-k { flex-shrink: 0; }
.ds-li-card-notice .lc-extra .ex-v { flex: 1; overflow: hidden; min-width: 0; margin-right: 0; word-break: break-all; }
.ds-li-card-dot { display: flex; align-items: flex-start; gap: 12rpx; overflow: hidden; padding: 32rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-li-card-dot + .ds-li-card-dot { margin-top: 32rpx; }
.ds-li-card-dot .lc-dot { flex-shrink: 0; width: 12rpx; height: 12rpx; margin-top: 16rpx; background: #1890ff; border-radius: 50%; }
.ds-li-card-dot .lc-body { display: flex; flex: 1; flex-direction: column; gap: 8rpx; min-width: 0; }
.ds-li-card-dot .lc-tag-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10rpx; }
.lc-extra { display: flex; flex-wrap: wrap; align-items: center; gap: 8rpx; font-size: 24rpx; line-height: 1.5; }
.lc-extra .ex-k { color: #8c8c8c; }
.lc-extra .ex-v { margin-right: 12rpx; font-weight: 600; color: #262626; }
.ds-li-card-media { display: flex; align-items: flex-start; gap: 24rpx; overflow: hidden; padding: 28rpx; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.ds-li-card-media + .ds-li-card-media { margin-top: 20rpx; }
.ds-li-card-media .lc-cover { position: relative; display: flex; flex-direction: column; flex-shrink: 0; align-items: center; justify-content: center; overflow: hidden; width: 240rpx; height: 160rpx; border: none; border-radius: 12rpx; }
.ds-li-card-media .cover-title { font-size: 28rpx; font-weight: 700; color: #fff; }
.ds-li-card-media .cover-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.ds-li-card-media .cover-sub { margin-top: 6rpx; font-size: 22rpx; color: rgba(255, 255, 255, 0.85); }
.ds-li-card-media .lc-preview { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.ds-li-card-media .lc-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 10rpx; }
.ds-li-card-media .lc-body { display: flex; flex: 1; flex-direction: column; gap: 10rpx; min-width: 0; }
.ds-li-card-media .cover-badge { position: absolute; left: 20rpx; top: 20rpx; margin: 0; border: none; background: rgba(0, 0, 0, 0.55); color: #fff; }
.ds-li-card-media.is-tile { flex-direction: column; align-items: stretch; gap: 0; padding: 0; }
.ds-li-card-media.is-tile .lc-cover { width: 100%; height: 360rpx; border-radius: 0; }
.ds-li-card-media.is-tile .lc-body { padding: 24rpx 28rpx 26rpx; }
.load-all { padding: 16rpx; font-size: 24rpx; color: #8c8c8c; text-align: center; }
</style>

<template>
  <view class="msg-page">
    <!-- 顶部导航（蓝渐变 · 无返回按钮） -->
    <view class="ds-nav">
      <view class="ds-nav-title">公共信息</view>
      <!-- <view
        class="ds-nav-right"
        @click="handleAllRead"
      >全部已读</view> -->
    </view>

    <view class="msg-content">
      <!-- 一级分类条：来自 cx_func 配置（信息查询），数量与顺序由数据库决定 -->
      <view class="cat-bar">
        <view
          class="cat-chip"
          :class="{ active: curCat === c.name }"
          :key="c.type"
          v-for="c in cats"
          @click="switchCat(c.name)"
        >
          <text class="chip-ico">{{ catIco(c.type) }}</text>
          <text class="chip-name">{{ c.name }}</text>
        </view>
      </view>

      <!-- 新闻分类下拉：仅新闻中心，选项来自 cx_fldvalue 的 news_category 字典 -->
      <picker
        v-if="curCfg.subCats && curCfg.subCats.length"
        :range="subCatChoices"
        range-key="text"
        @change="onSubCatChange"
      >
        <view class="sub-select">
          <text class="ss-k">新闻分类</text>
          <text class="ss-v">{{ curSubCat || '全部' }}</text>
          <text class="ss-arw">›</text>
        </view>
      </picker>

      <!-- 搜索 -->
      <view class="ds-search">
        <text class="s-ico">🔍</text>
        <input
          class="s-input"
          v-model="keyword"
          placeholder="搜索关键字"
          placeholder-class="s-ph"
          @confirm="applySearch"
        >
        <text class="s-btn" @click="applySearch">查询</text>
      </view>

      <!-- 列表内容区 -->
      <view class="cards-wrap" v-if="curList.length">
        <!-- 分支一：纯文字（通知公告） -->
        <block v-if="curCfg.layout === 'text'">
          <view
            class="ds-li-card ds-li-card-notice"
            :class="{ 'is-read': !!r.read, 'has-extra': !!r.regionText }"
            :key="r.id"
            v-for="(r, i) in curList"
            @click="openInfo(i)"
          >
            <view class="lc-head">
              <text class="lc-t">{{ r.t }}</text>
            </view>
            <view class="lc-tags">
              <text class="ds-tag red" v-if="r.hot">热</text>
              <text class="ds-tag" :class="curCfg.cls">{{ curCfg.name }}</text>
              <text class="ds-tag gray" v-if="r.categoryText || r.category">{{ r.categoryText || r.category }}</text>
            </view>
            <view class="lc-meta">{{ r.d }}</view>
            <view class="lc-extra" v-if="r.regionText">
              <text class="ex-k">影响区域</text>
              <text class="ex-v">{{ r.regionText }}</text>
            </view>
          </view>
        </block>

        <!-- 分支二：左蓝点右文（政策法规） -->
        <block v-if="curCfg.layout === 'dot'">
          <view
            class="ds-li-card-dot"
            :class="{ 'is-read': !!r.read }"
            :key="r.id"
            v-for="(r, i) in curList"
            @click="openInfo(i)"
          >
            <view class="lc-dot"></view>
            <view class="lc-body">
              <view class="lc-t">{{ r.t }}</view>
              <view class="lc-tag-row">
                <text class="ds-tag" :class="curCfg.cls">{{ curCfg.name }}</text>
                <text class="ds-tag gray" v-if="r.category">{{ r.category }}</text>
                <text
                  class="ds-tag"
                  :class="r.statusTag"
                  v-if="r.statusText"
                >{{ r.statusText }}</text>
                <text
                  class="ds-tag"
                  :class="r.mandatoryTag"
                  v-if="r.mandatoryText"
                >{{ r.mandatoryText }}</text>
              </view>
              <view class="lc-extra" v-if="r.priceText || r.areaText">
                <text class="ex-k" v-if="r.priceText">挂牌价</text>
                <text class="ex-v" v-if="r.priceText">{{ r.priceText }}</text>
                <text class="ex-k" v-if="r.areaText">面积</text>
                <text class="ex-v" v-if="r.areaText">{{ r.areaText }}</text>
              </view>
              <view class="lc-meta">
                <text v-if="r.src">{{ r.src }}</text>
                <text class="m-sep" v-if="r.src">·</text>
                <text>{{ r.d }}</text>
              </view>
            </view>
          </view>
        </block>

        <!-- 分支三：左图右文（行业资讯）；海域挂牌用 is-tile 改为上图下文 -->
        <block v-if="curCfg.layout === 'media'">
          <view
            class="ds-li-card-media"
            :class="{ 'is-read': !!r.read, 'is-tile': curCfg.type === 'MarinePlate' }"
            :key="r.id"
            v-for="(r, i) in curList"
            @click="openInfo(i)"
          >
            <view class="lc-cover" :style="{ background: r.coverImage ? '#FFFFFF' : r.coverBg }">
              <image
                class="cover-img"
                v-if="r.coverImage"
                :src="r.coverImage"
                mode="aspectFill"
              />
              <block v-else>
                <text class="cover-title">{{ r.coverTitle }}</text>
                <text class="cover-sub">{{ r.coverSub }}</text>
              </block>
              <text
                class="ds-tag cover-badge"
                :class="r.statusTag"
                v-if="r.statusText"
              >{{ r.statusText }}</text>
            </view>
            <view class="lc-body">
              <view class="lc-t">{{ r.t }}</view>
              <view class="lc-tags" v-if="r.hot">
                <text class="ds-tag red">热</text>
              </view>
              <view class="lc-extra" v-if="r.priceText || r.areaText">
                <text class="ex-k" v-if="r.priceText">挂牌价</text>
                <text class="ex-v" v-if="r.priceText">{{ r.priceText }}</text>
                <text class="ex-k" v-if="r.areaText">面积</text>
                <text class="ex-v" v-if="r.areaText">{{ r.areaText }}</text>
              </view>
              <view class="lc-meta">
                <text v-if="r.src">{{ r.src }}</text>
                <text class="m-sep" v-if="r.src">·</text>
                <text>{{ r.d }}</text>
              </view>
              <view class="lc-preview">{{ r.body }}</view>
            </view>
          </view>
        </block>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico">
          <text>{{ catIco(curCfg.type) }}</text>
        </view>
        <text class="e-txt">{{ emptyTxt }}</text>
        <text class="e-sub">{{ emptySub }}</text>
      </view>

      <!-- 底部加载提示 -->
      <view class="load-all">{{ loadTitle }}</view>
    </view>

    <!-- 底部 TabBar -->
    <ds-tabbar active="msg" />

    <ds-aifloat />
  </view>
</template>

<script>
import '../../http/PortalInfo.js'

/**
 * 组件名称：MessageCenter
 * 功能说明：「公共信息」消息中心页。**分类与数据全部由数据库配置驱动**：
 *   - 一级分类来自 cx_func（99/10）中 sys=14 且 grp='navInfoQuery' 的记录，与 web 端「信息查询」下拉一致：
 *     新闻中心 / 政务公告 / 海域挂牌 / 养殖标准 / 气象预警；
 *     每个分类的数据实体由该行的 cx_func.params（JSON）配置，形如 {"major":101,"minor":1,"layout":"media"}。
 *   - 新闻中心的二级分类来自 cx_fldvalue（99/6）的 port_news.news_category 字典，以下拉方式选择。
 *   - 顶部蓝渐变导航「公共信息」+「全部已读」
 *   - 一级分类条（chip 可换行，数量自适应）
 *   - 新闻分类下拉（仅新闻中心显示）
 *   - 关键字搜索（标题/来源/正文）
 *   - 单条点击：标记已读 + 跳转统一详情页
 *   - 批量已读：nav 右侧「全部已读」，标记当前分类全部已读并 Toast
 *   已读状态：数据库无已读字段，按本机 storage 保存。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array}  cats      - 一级分类配置（cx_func 记录：name 分类名 / type 类型 / params 实体配置）
 * @prop {String} curCat    - 当前选中的一级分类名称
 * @prop {String} curSubCat - 新闻中心二级分类（cx_fldvalue 字典值），空串表示「全部」
 * @prop {String} keyword   - 搜索关键字（标题 / 来源 / 正文）
 *
 * 事件说明：
 * @event loadData       - 读取 cx_func 分类配置并加载当前分类列表
 * @event loadTitle      - 按当前分类更新导航标题
 * @event onViewCount    - 接收详情页回传的浏览数，同步列表项「阅读 N」
 * @event catIco         - 返回一级分类图标字符
 * @event switchCat      - 切换一级分类并重新加载列表
 * @event onSubCatChange - 新闻中心二级分类下拉选择
 * @event applySearch    - 应用关键字过滤（本地过滤，不查库）
 * @event openInfo       - 打开单条信息：标记已读并跳转统一详情页
 * @event goDetail       - 跳转信息详情页
 * @event handleAllRead  - 当前分类全部标记已读
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「消息中心」页
 * 2026/10/12     毛健康      数据源由本地 mock 改为真实实体 101（公告/政策/资讯）；
 *                         详情跳转改为统一的 /pages/message/infoDetail（原 messageDetail/notice 页从未创建）；
 *                         已读状态改由本机 storage 维护
 * 2026/10/12     毛健康      分类改为 cx_func 配置驱动（信息查询 5 类）；分类宫格改为可换行 chip 条；
 *                         新闻中心按 news_category 二级分类；卡片补充分类特有字段
 * 2026/10/12     毛健康      新闻中心的二级分类由 chip 标签条改为下拉选择（picker）
 * 2026/10/12     毛健康      新闻中心封面图改为渲染 cover_image（cx_media 缩略图流，经 DocGetSvr/streamThumbnail 拼接）
 * 2026/10/20     毛健康      「查看即计数」：监听详情页回传的 portal:viewCount 事件，
 *                         同步列表项浏览数（新闻封面 coverSub「阅读 N」）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/29     毛健康      新闻分类筛选后，「共 N 条」按当前二级分类计数，与列表一致
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/20     毛健康      海域挂牌卡片改「上图下文」（is-tile，封面状态角标 + 挂牌价/面积）；
 *                         封面有图时不再铺彩色兜底渐变（透明图片边缘会透出多种颜色，看着像边框）；
 *                         新闻卡片标题与标签分行，避免长标题把标签裁掉
 * 2026/11/20     毛健康      气象预警卡片「影响区域」补左右内边距，长区域名自动换行
 */
export default
{
  name: 'MessageCenter',

  data()
  {
    return {
      cats: [],
      curCat: '',
      // 二级分类（仅新闻中心使用，来源 cx_fldvalue 字典）
      curSubCat: '',
      keyword: ''
    }
  },

  computed:
  {
    /**
     * 当前分类配置对象
     * @returns {Object} 当前分类（type/name/layout/list/subCats/emptyTxt/emptySub）
     */
    curCfg()
    {
      return this.cats.find((c) => c.name === this.curCat) || { type: '', name: '', cls: 'blue', layout: 'text', emptyTxt: '', emptySub: '', list: [], subCats: [] }
    },

    /**
     * 新闻分类下拉选项（首项为「全部」）
     * 选项来自 cx_fldvalue 的 news_category 字典（仅新闻中心有值）
     * @returns {Array<{text:String, value:String}>} 下拉选项
     */
    subCatChoices()
    {
      const subs = this.curCfg.subCats || []
      return [{ text: '全部', value: '' }].concat(subs.map((s) => ({ text: s, value: s })))
    },

    /**
     * 当前分类空状态文案
     * @returns {String} 空状态标题
     */
    emptyTxt()
    {
      return this.curCfg.emptyTxt
    },

    /**
     * 当前分类空状态副文案
     * @returns {String} 空状态副标题
     */
    emptySub()
    {
      return this.curCfg.emptySub
    },

    /**
     * 当前列表（先按二级分类过滤，再按关键字匹配标题/来源/正文）
     * @returns {Array} 过滤后的消息列表
     */
    curList()
    {
      let list = this.curCfg.list || []
      // 二级分类（仅新闻中心有值，按 news_category 过滤）
      if (this.curSubCat)
      {
        list = list.filter((r) => r.category === this.curSubCat)
      }
      const kw = (this.keyword || '').trim().toLowerCase()
      if (!kw) return list
      return list.filter((r) =>
        (r.t || '').toLowerCase().includes(kw)
        || (r.src || '').toLowerCase().includes(kw)
        || (r.body || '').toLowerCase().includes(kw))
    },

    /**
     * 底部加载提示文案
     * 「共 N 条」与当前新闻分类筛选后的列表一致；未选二级分类时仍按一级分类全量计数
     * @returns {String} 加载状态文案
     */
    loadTitle()
    {
      let scoped = this.curCfg.list || []
      if (this.curSubCat)
      {
        scoped = scoped.filter((r) => r.category === this.curSubCat)
      }

      const total = scoped.length
      const kw = (this.keyword || '').trim()
      const parts = []
      if (this.curSubCat) parts.push(`分类「${this.curSubCat}」`)
      if (kw) parts.push(`匹配 ${this.curList.length} 条`)
      parts.push(`共 ${total} 条`)
      return parts.join(' · ')
    }
  },

  onLoad()
  {
    // 详情页阅读次数 +1 后回传新值，用于同步列表展示（库里已更新，避免返回列表仍显示旧值）
    uni.$on('portal:viewCount', this.onViewCount)
    this.loadData()
  },

  /**
   * 页面卸载：注销阅读次数同步监听
   */
  onUnload()
  {
    uni.$off('portal:viewCount', this.onViewCount)
  },

  methods:
  {
    /**
     * 同步阅读次数（详情页「查看即计数」后的回传）
     * 只改本地列表项的展示值，不回写数据库（库中值已由详情接口更新）
     * @param {Object} p - 事件载荷 { type 分类标识, id 记录ID, viewCount 新阅读数 }
     */
    onViewCount(p)
    {
      if (!p)
      {
        return
      }
      const cat = this.cats.find((c) => c.type === p.type)
      const item = cat && (cat.list || []).find((r) => String(r.id) === String(p.id))
      if (!item)
      {
        return
      }
      item.viewCount = p.viewCount
      item.coverSub = '阅读 ' + p.viewCount
    },

    /**
     * 加载全部分类（真实配置 + 真实数据）
     * 一级分类来自 cx_func（信息查询分组），新闻中心的二级分类来自 cx_fldvalue 字典
     * @returns {Promise<void>}
     */
    async loadData()
    {
      try
      {
        this.cats = await uni.$g.api.getPublicInfoCategories()
        if (this.cats.length && !this.cats.some((c) => c.name === this.curCat))
        {
          this.curCat = this.cats[0].name
        }
      }
      catch (e)
      {
        console.error('加载公共信息失败:', e)
        uni.showToast({ title: '公共信息加载失败，请重试', icon: 'none' })
      }
    },

    /**
     * 分类标识 → 图标（仅作视觉点缀，不参与业务逻辑）
     * @param {String} type - 分类标识（插件名）
     * @returns {String} emoji 图标
     */
    catIco(type)
    {
      const map =
      {
        NewsCenter: '📰',
        GovAnnouncement: '📢',
        MarinePlate: '🌊',
        BreedingStd: '📋',
        WeatherAlarm: '⚠️'
      }
      return map[type] || '📄'
    },

    /**
     * 切换一级分类（切换后清空二级分类与关键字）
     * @param {String} name - 分类名
     */
    switchCat(name)
    {
      this.curCat = name
      this.curSubCat = ''
      this.keyword = ''
    },

    /**
     * 新闻分类下拉选择回调
     * @param {Object} e - picker change 事件（detail.value 为选项下标）
     */
    onSubCatChange(e)
    {
      const idx = Number((e && e.detail && e.detail.value) || 0)
      const choice = this.subCatChoices[idx]
      this.curSubCat = choice ? choice.value : ''
    },

    /**
     * 触发查询（关键字为响应式，仅用于 confirm 回调占位）
     */
    applySearch()
    {
      // 列表由 curList 计算属性自动过滤
    },

    /**
     * 点击列表项：标记已读并跳转详情
     * @param {Number} idx - 当前列表下标
     * @returns {Promise<void>}
     */
    async openInfo(idx)
    {
      const r = this.curList[idx]
      if (!r) return

      // 若未读，标记已读（本地状态）
      if (!r.read)
      {
        r.read = 1
        try
        {
          await uni.$g.api.markPortalRead(r.type, r.id)
        }
        catch (e)
        {
          console.error('标记已读失败:', e)
        }
      }

      this.goDetail(r)
    },

    /**
     * 跳转公共信息详情（统一详情页，按类型 + id 查真实数据）
     * @param {Object} r - 消息对象
     */
    goDetail(r)
    {
      uni.navigateTo(
      {
        url: `/pages/message/infoDetail?type=${encodeURIComponent(r.type)}&id=${encodeURIComponent(r.id)}&name=${encodeURIComponent(this.curCfg.name)}`,
        fail: () =>
        {
          uni.showToast({ title: '页面打开失败', icon: 'none' })
        }
      })
    },

    /**
     * 批量已读：将当前分类全部标记为已读（本地状态）
     * @returns {Promise<void>}
     */
    async handleAllRead()
    {
      const list = this.curCfg.list || []
      const unread = list.filter((r) => !r.read)
      if (!unread.length)
      {
        uni.showToast(
        {
          title: '当前分类均已读',
          icon: 'none'
        })
        return
      }
      try
      {
        const count = await uni.$g.api.markPortalAllRead(this.curCfg.type, list)
        // 更新本地已读状态
        list.forEach((r) =>
        {
          r.read = 1
        })
        uni.showToast(
        {
          title: `已将 ${count} 条标记为已读`,
          icon: 'none'
        })
      }
      catch (e)
      {
        console.error('批量已读失败:', e)
        uni.showToast(
        {
          title: '操作失败，请重试',
          icon: 'none'
        })
      }
    }
  }
}
</script>
