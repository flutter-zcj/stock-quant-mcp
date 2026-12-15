<style lang="scss" scoped>
.info-detail-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.id-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.id-card { padding: 32rpx 28rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.id-title { font-size: 38rpx; font-weight: 700; line-height: 1.5; color: #262626; }
.id-tags { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; margin-top: 20rpx; }
.id-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10rpx; padding-bottom: 20rpx; border-bottom: 1rpx solid #f0f3f8; margin-top: 16rpx; font-size: 24rpx; color: #8c8c8c; }
.id-meta .m-sep { color: #d9d9d9; }
.id-summary { padding: 20rpx 24rpx; border-left: 6rpx solid #1890ff; margin-top: 24rpx; background: #f7f9fc; font-size: 27rpx; line-height: 1.7; color: #595959; border-radius: 8rpx; }
.id-body { margin-top: 24rpx; font-size: 29rpx; line-height: 1.9; color: #2a2e37; white-space: pre-wrap; word-break: break-all; }
.id-body.is-empty { padding: 30rpx 0; font-size: 26rpx; color: #b0b7c3; text-align: center; }
.id-rich { display: block; margin-top: 24rpx; font-size: 29rpx; line-height: 1.9; color: #2a2e37; word-break: break-all; }
.id-rich :deep(._a) { color: #1890ff; text-decoration: underline; }
.np-cover { position: relative; overflow: hidden; width: 100%; padding-top: 66.67%; margin-top: 24rpx; background: #eef2f8; border-radius: 14rpx; }
.np-cover-img { position: absolute; display: block; left: 0; top: 0; width: 100%; height: 100%; }
.id-kv { display: flex; gap: 16rpx; margin-top: 16rpx; font-size: 26rpx; line-height: 1.6; }
.id-kv .k { flex-shrink: 0; width: 140rpx; color: #8c8c8c; }
.id-kv .v { flex: 1; min-width: 0; color: #262626; word-break: break-all; }
.id-kv .v.mono { font-family: monospace; }
.lp-meta { display: flex; flex-wrap: wrap; gap: 8rpx 28rpx; margin-top: 16rpx; font-size: 24rpx; line-height: 1.6; color: #8c8c8c; }
.lp-cover { position: relative; display: flex; align-items: center; justify-content: center; overflow: hidden; width: 100%; height: 320rpx; margin-top: 22rpx; border-radius: 14rpx; }
.lp-cover-img { display: block; width: 100%; height: 100%; }
.lp-cover-ph { font-size: 30rpx; font-weight: 600; color: rgba(255, 255, 255, 0.92); letter-spacing: 4rpx; }
.lp-badge { position: absolute; right: 16rpx; top: 16rpx; padding: 6rpx 18rpx; background: #2979ff; font-size: 22rpx; font-weight: 600; color: #ffffff; border-radius: 8rpx; }
.lp-badge.gray { background: #707a8c; }
.lp-badge.green { background: #30b87a; }
.lp-badge.red { background: #e04a4a; }
.lp-info { display: flex; flex-wrap: wrap; padding: 6rpx 0; border: 1rpx solid #e9eef5; margin-top: 22rpx; background: #fafbfe; border-radius: 14rpx; }
.lp-info-row { display: flex; align-items: baseline; gap: 12rpx; box-sizing: border-box; width: 50%; padding: 14rpx 18rpx; font-size: 26rpx; line-height: 1.55; }
.lp-info-row .k { flex-shrink: 0; color: #8c8c8c; }
.lp-info-row .v { min-width: 0; font-weight: 500; color: #262626; word-break: break-all; }
.lp-info-row .v.is-price { font-weight: 600; color: #e04a4a; }
</style>

<template>
  <view class="info-detail-page">
    <!-- 顶部蓝渐变导航：返回 + 标题 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <text class="ds-nav-title">{{ navTitle }}</text>
      <view class="ds-nav-right"></view>
    </view>

    <view class="id-content">
      <view class="id-card" v-if="detail">
        <!-- ===== 分支一：海域挂牌详情（卡片 + 正文，对齐门户 web 端） ===== -->
        <block v-if="isListing">
          <view class="id-title">{{ detail.t }}</view>

          <!-- 挂牌关键信息 -->
          <view class="lp-meta">
            <text class="lp-meta-item" v-if="detail.codeText">海域编号：{{ detail.codeText }}</text>
            <text class="lp-meta-item" v-if="detail.listingDate">挂牌日期：{{ detail.listingDate }}</text>
            <text class="lp-meta-item" v-if="detail.deadline">报名截止：{{ detail.deadline }}</text>
            <text class="lp-meta-item">浏览：{{ detail.viewCount == null ? 0 : detail.viewCount }}</text>
          </view>

          <!-- 用途 / 所在区域标签 -->
          <view class="id-tags" v-if="listingTags.length">
            <text
              class="ds-tag teal"
              :key="i"
              v-for="(tg, i) in listingTags"
            >{{ tg }}</text>
          </view>

          <!-- 封面 + 状态角标 -->
          <view class="lp-cover" :style="coverStyle">
            <image
              class="lp-cover-img"
              v-if="detail.coverImage"
              :src="detail.coverImage"
              mode="aspectFill"
            />
            <text class="lp-cover-ph" v-else>海域挂牌</text>
            <text
              class="lp-badge"
              :class="badgeCls"
              v-if="detail.statusText"
            >{{ detail.statusText }}</text>
          </view>

          <!-- 关键信息格 -->
          <view class="lp-info" v-if="listingRows.length">
            <view
              class="lp-info-row"
              :key="i"
              v-for="(row, i) in listingRows"
            >
              <text class="k">{{ row.label }}</text>
              <text class="v" :class="{ 'is-price': row.price }">{{ row.value }}</text>
            </view>
          </view>

          <!-- 简介 -->
          <view class="id-summary" v-if="detail.body">{{ detail.body }}</view>

          <!-- 正文（富文本，含图片/表格） -->
          <u-parse
            class="id-rich"
            v-if="richNodes"
            :content="richNodes"
            @linktap="onRichLinkTap"
          />
          <view class="id-body" v-else-if="detail.content">{{ detail.content }}</view>
          <view class="id-body is-empty" v-else>暂无正文内容</view>
        </block>

        <!-- ===== 分支二：其他分类（新闻 / 公告 / 标准 / 预警）通用详情 ===== -->
        <block v-else>
          <!-- 标题 -->
          <view class="id-title">{{ detail.t }}</view>

          <!-- 标签：热 / 分类 -->
          <view class="id-tags">
            <text class="ds-tag red" v-if="detail.hot">热</text>
            <text
              class="ds-tag"
              :class="detail.categoryTag || tagCls"
              v-if="categoryLabel"
            >{{ categoryLabel }}</text>
          </view>

          <!-- 元信息 -->
          <view class="id-meta">
            <text v-if="detail.src">{{ detail.src }}</text>
            <text class="m-sep" v-if="detail.src">·</text>
            <text>{{ detail.d }}</text>
            <template v-if="detail.viewCount != null">
              <text class="m-sep">·</text>
              <text>阅读 {{ detail.viewCount }}</text>
            </template>
          </view>

          <!-- 封面图（新闻中心：cover_image / 正文首图解析结果；取不到或加载失败时不占位） -->
          <view class="np-cover" v-if="detail.coverImage && !coverErr">
            <image
              class="np-cover-img"
              :src="detail.coverImage"
              mode="aspectFill"
              @error="onCoverError"
            />
          </view>

          <!-- 文号 / 编号 -->
          <view class="id-kv" v-if="detail.docNo">
            <text class="k">文号</text>
            <text class="v mono">{{ detail.docNo }}</text>
          </view>

          <!-- 分类 -->
          <view class="id-kv" v-if="detail.category && detail.category !== categoryLabel">
            <text class="k">分类</text>
            <text class="v">{{ detail.category }}</text>
          </view>

          <!-- 标准属性（养殖标准） -->
          <view class="id-kv" v-if="detail.mandatoryText">
            <text class="k">标准属性</text>
            <text class="v">
              <text class="ds-tag" :class="detail.mandatoryTag">{{ detail.mandatoryText }}</text>
            </text>
          </view>

          <!-- 影响区域（气象预警） -->
          <view class="id-kv" v-if="detail.regionText">
            <text class="k">影响区域</text>
            <text class="v">{{ detail.regionText }}</text>
          </view>

          <!-- 摘要 -->
          <view class="id-summary" v-if="detail.body && detail.body !== detail.content">
            {{ detail.body }}
          </view>

          <!-- 正文（富文本，含图片/表格） -->
          <u-parse
            class="id-rich"
            v-if="richNodes"
            :content="richNodes"
            @linktap="onRichLinkTap"
          />
          <view class="id-body" v-else-if="detail.content">{{ detail.content }}</view>
          <view class="id-body is-empty" v-else>暂无正文内容</view>
        </block>
      </view>

      <!-- 空状态 -->
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>📄</text></view>
        <text class="e-txt">{{ loading ? '加载中…' : '暂无内容' }}</text>
        <text class="e-sub">{{ loading ? '正在查询' : '未查询到该条信息' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：InfoDetail
 * 功能说明：公共信息统一详情页。按路由参数 type（分类标识，取自 cx_func 的 plugin 名，如 NewsCenter）
 *           与 id，从真实实体查询并展示详情（实体映射由 cx_func.params 配置驱动）。
 *           导航标题优先取路由传入的 name（分类中文名）。
 *           正文 content 为门户编辑器产出的富文本 HTML，统一经 utils/RichHtml.js 改写后交给 u-parse 渲染（正文链接可点击）；
 *           新闻中心（NewsCenter）在标题区块下方渲染封面图（3:2，无封面图时不占位）；
 *           海域挂牌（MarinePlate）额外渲染一张挂牌信息卡（对齐门户 web 端「海域挂牌详情」）。
 * 研发时间：2026/10/12
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String}  type    - 分类标识（插件名：NewsCenter / GovAnnouncement / MarinePlate / BreedingStd / WeatherAlarm）
 * @prop {Number}  id      - 记录ID
 * @prop {String}  catName - 分类中文名（用于导航标题）
 * @prop {Object}  detail  - 详情对象（t/d/hot/src/body/content/contentHtml/docNo/category 及分类特有字段）
 * @prop {Boolean} loading - 是否正在加载
 *
 * 事件说明：
 * @event onLoad     - 页面加载，解析参数并查询详情
 * @event loadDetail - 按分类标识 + id 查询详情
 * @event onCoverError - 封面图加载失败，收起封面块（不留空白占位）
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/12     毛健康      初始创建：公共信息统一详情页（原 messageDetail / notice 页从未创建，点击列表恒失败）
 * 2026/10/12     毛健康      分类改为 cx_func 配置驱动，type 由 notice/policy/news 改为插件名；
 *                         补充海域挂牌 / 养殖标准 / 气象预警的分类特有字段展示
 * 2026/10/12     毛健康      正文改富文本渲染（rich-text + RichHtml 地址改写）：修复正文图片被拼上
 *                         页面路由前缀（/pages/message/zgis/DocGetSvr/...）导致 404 的问题；
 *                         海域挂牌详情补挂牌信息卡（海域编号/挂牌日期/报名截止/浏览/封面+状态角标/
 *                         所在区域·用途·面积·挂牌价·保证金·挂牌期限·使用年限·海域位置）
 * 2026/10/13     毛健康      新闻封面图不显示：标题区块下方补封面（3:2 满宽圆角，对齐门户 web 端
 *                         ArticleDetail.vue 的 .cx-article-detail__cover）；地址由 PortalInfo.js
 *                         统一解析（cover_image 媒体缩略图 / 已随包内置的门户本地配图 / 正文 HTML
 *                         首图兜底），取不到时不占位（其他分类无封面字段，展示不受影响）
 * 2026/10/20     毛健康      「查看即计数」：详情接口已把 view_count +1 并返回新值（新闻/公告/挂牌/标准），
 *                         本页只负责用 portal:viewCount 事件回传，供列表页同步展示
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/11/20     毛健康      正文改用 uview-plus 的 u-parse（mp-html）渲染：正文里的 <a> 可直接点击跳转，
 *                         站内页面走 navigateTo，外链 App 用系统浏览器打开 / H5 新窗口打开
 */
import '../../http/PortalInfo.js'
import { rewriteRichHtml, hasHtmlTag } from '../../utils/RichHtml.js'

/** 分类标识（插件名）→ 标签配色（导航标题优先取路由传入的分类名） */
const PLUGIN_CLS =
{
  NewsCenter: 'teal',
  GovAnnouncement: 'blue',
  MarinePlate: 'teal',
  BreedingStd: 'org',
  WeatherAlarm: 'org'
}

/** 挂牌状态标签配色 → 封面角标配色（角标为实底色块，需另配修饰类） */
const BADGE_CLS =
{
  blue: '',
  green: 'green',
  gray: 'gray',
  red: 'red',
  teal: 'green',
  org: 'red'
}

/** 封面兜底渐变（封面图为门户 web 端本地路径时，移动端无对应资源，用渐变兜底） */
const COVER_GRAD = 'linear-gradient(135deg, #53A1FF 0%, #0E5BB8 100%)'

export default
{
  name: 'InfoDetail',

  data()
  {
    return {
      type: '',
      id: '',
      catName: '',
      detail: null,
      loading: true,
      // 封面图加载失败标记（如个别端不支持 svg）→ 隐藏封面块，避免留下空白占位
      coverErr: false
    }
  },

  computed:
  {
    /**
     * 导航标题（优先取路由传入的分类中文名）
     * @returns {String} 标题
     */
    navTitle()
    {
      return this.catName || '详情'
    },

    /**
     * 分类标签配色类（兜底）
     * @returns {String} ds-tag 修饰类
     */
    tagCls()
    {
      return PLUGIN_CLS[this.type] || 'gray'
    },

    /**
     * 分类标签文本（各分类的 categoryText 优先，如气象预警的「橙色预警」）
     * @returns {String} 标签文本
     */
    categoryLabel()
    {
      if (!this.detail)
      {
        return ''
      }
      return this.detail.categoryText || this.detail.category || ''
    },

    /**
     * 是否海域挂牌详情（走挂牌专用卡片布局）
     * @returns {Boolean} 是否挂牌
     */
    isListing()
    {
      return this.type === 'MarinePlate'
    },

    /**
     * 挂牌标签（用途 + 所在区域）
     * @returns {Array<String>} 标签数组
     */
    listingTags()
    {
      return (this.detail && this.detail.tags) ? this.detail.tags : []
    },

    /**
     * 挂牌关键信息格（有值才展示，顺序对齐门户 web 端）
     * @returns {Array<Object>} [{ label, value, price }]
     */
    listingRows()
    {
      const d = this.detail || {}
      const rows = [
        { label: '所在区域', value: d.regionText2 },
        { label: '用途', value: d.useTypeText },
        { label: '面积', value: d.areaText },
        { label: '挂牌价', value: d.priceText, price: true },
        { label: '保证金', value: d.depositText },
        { label: '挂牌期限', value: d.periodText },
        { label: '使用年限', value: d.usageYearsText },
        { label: '海域位置', value: d.seaLocation }
      ]
      return rows.filter(function (r) { return String(r.value || '').trim() })
    },

    /**
     * 封面角标配色类
     * @returns {String} lp-badge 修饰类
     */
    badgeCls()
    {
      const tag = this.detail ? this.detail.statusTag : ''
      return BADGE_CLS[tag] == null ? '' : BADGE_CLS[tag]
    },

    /**
     * 封面兜底样式（无封面图时用渐变 + 占位文案）
     * @returns {Object} 内联样式
     */
    coverStyle()
    {
      if (this.detail && this.detail.coverImage)
      {
        return {}
      }
      return { background: COVER_GRAD }
    },

    /**
     * 正文富文本（地址改写 + 内联样式注入）；无 HTML 标签时返回空串走纯文本兜底
     * @returns {String} rich-text nodes
     */
    richNodes()
    {
      const html = (this.detail && this.detail.contentHtml) ? this.detail.contentHtml : ''
      if (!hasHtmlTag(html))
      {
        return ''
      }
      return rewriteRichHtml(html)
    }
  },

  /**
   * 页面加载：解析路由参数并查询详情
   * @param {Object} options - 路由传参对象（type 分类标识 / id 记录ID / name 分类中文名）
   */
  onLoad(options)
  {
    this.type = (options && options.type) ? decodeURIComponent(options.type) : ''
    this.id = (options && options.id) ? decodeURIComponent(options.id) : ''
    this.catName = (options && options.name) ? decodeURIComponent(options.name) : ''
    if (!this.id || !this.type)
    {
      this.loading = false
      uni.showToast({ title: '缺少信息编号', icon: 'none' })
      return
    }
    this.loadDetail()
  },

  methods:
  {
    /**
     * 按类型 + id 查询详情（真实实体 101）
     */
    async loadDetail()
    {
      this.loading = true
      this.coverErr = false
      try
      {
        this.detail = await uni.$g.api.getPublicInfoDetail(this.type, this.id)
        // 详情接口已把浏览数 +1（新闻/公告/挂牌/标准）并回传新值 → 通知列表页同步，避免返回后仍显示旧值
        if (this.detail && this.detail.viewCount != null)
        {
          uni.$emit('portal:viewCount', { type: this.type, id: this.id, viewCount: this.detail.viewCount })
        }
      }
      catch (e)
      {
        console.error('加载详情失败:', e)
        this.detail = null
        uni.showToast({ title: '详情加载失败', icon: 'none' })
      }
      this.loading = false
    },

    /**
     * 封面图加载失败（地址失效 / 端上不支持该图格式）→ 收掉封面块，不留空白占位
     */
    onCoverError()
    {
      this.coverErr = true
    },

    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack()
    },

    /**
     * 富文本组件（u-parse）的链接点击：补足各端默认行为
     * - 外链：App 端组件内部已用 plus.runtime.openWeb 打开，H5 需这里新窗口打开
     * - 站内 /pages 路径：组件内部已 navigateTo，无需重复
     * - 带 # 的站内路由、tel/mailto、门户相对路径：这里统一处理
     * @param {Object} e - { href, innerText, ... }
     */
    onRichLinkTap(e)
    {
      const url = String((e && e.href) || '').trim()
      if (!url)
      {
        return
      }
      // 页内锚点（#section）交给组件自身滚动定位
      if (url.charAt(0) === '#' && url.charAt(1) !== '/')
      {
        return
      }
      if (/^\/?#\//.test(url))
      {
        this.openLink({ url: url })
        return
      }
      if (/^(https?:)?\/\//i.test(url))
      {
        // #ifdef H5
        this.openExternal(url)
        // #endif
        return
      }
      if (/^(tel|mailto):/i.test(url))
      {
        this.openExternal(url)
        return
      }
      if (!/^\/?pages\//.test(url))
      {
        this.openLink({ url: url })
      }
    },

    /**
     * 打开正文中的链接：站内页面走 uni 路由，http(s)/文件地址交给系统浏览器
     * @param {Object} link - { text, url }
     */
    openLink(link)
    {
      const url = String((link && link.url) || '').trim()
      if (!url)
      {
        return
      }
      const route = url.replace(/^\/?#/, '')
      if (/^\/?pages\//.test(route))
      {
        uni.navigateTo({ url: route.charAt(0) === '/' ? route : '/' + route })
        return
      }
      if (/^(https?:)?\/\//i.test(url) || /^(tel|mailto):/i.test(url))
      {
        this.openExternal(url)
        return
      }
      // 门户站内的相对路径（如 /article/1），移动端无法直接路由 → 复制给用户
      uni.setClipboardData({
        data: url,
        success: function () { uni.showToast({ title: '链接已复制', icon: 'none' }) }
      })
    },

    /**
     * 外部链接打开（App 走系统浏览器，H5 新窗口）
     * @param {String} url - 目标地址
     */
    openExternal(url)
    {
      // #ifdef APP-PLUS
      plus.runtime.openURL(url, function ()
      {
        uni.setClipboardData({
          data: url,
          success: function () { uni.showToast({ title: '链接已复制', icon: 'none' }) }
        })
      })
      // #endif
      // #ifdef H5
      if (/^(tel|mailto):/i.test(url))
      {
        window.location.href = url
      }
      else
      {
        window.open(url, '_blank')
      }
      // #endif
    }
  }
}
</script>
