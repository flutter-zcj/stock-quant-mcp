<style lang="scss" scoped>
.detail-page { box-sizing: border-box; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.detail-content { box-sizing: border-box; width: 100%; padding: 24rpx 32rpx 48rpx; }
.head-card,
.gallery,
.sec-card { box-sizing: border-box; width: 100%; margin-bottom: 24rpx; }
.head-card { display: flex; flex-direction: column; padding: 28rpx 32rpx 32rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.head-title { display: block; font-size: 34rpx; font-weight: 600; line-height: 1.5; color: #262626; }
.head-meta { display: flex; flex-wrap: wrap; align-items: center; margin-top: 16rpx; }
.meta-item { margin: 8rpx 20rpx 0 0; font-size: 24rpx; line-height: 1.5; color: #8c8c8c; }
.cover { overflow: hidden; width: 100%; height: 360rpx; margin-top: 24rpx; border-radius: 14rpx; background: #eef2f8; }
.cover-img { display: block; width: 100%; height: 100%; }
.gallery { display: flex; flex-wrap: wrap; padding: 24rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.gallery-img { width: 200rpx; height: 200rpx; margin: 0 16rpx 16rpx 0; border-radius: 12rpx; background: #eef2f8; }
.sec-card { overflow: hidden; padding-bottom: 8rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.sec-title { display: block; padding: 28rpx 32rpx 8rpx; font-size: 30rpx; font-weight: 600; line-height: 1.4; color: #262626; }
.sec-text { display: block; padding: 12rpx 32rpx 28rpx; font-size: 28rpx; line-height: 1.7; color: #595959; white-space: pre-wrap; word-break: break-all; }
.sec-card ::v-deep .ds-kv { box-sizing: border-box; width: 100%; padding: 22rpx 32rpx; }
.sec-card ::v-deep .ds-kv:last-child { padding-bottom: 28rpx; }
</style>

<template>
  <view class="detail-page">
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">{{ pageTitle }}</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="detail-content" v-if="detail">
      <view class="head-card">
        <view class="head-title">{{ detail.title }}</view>
        <view class="head-meta">
          <text class="ds-tag blue meta-item" v-if="pageTitle">{{ pageTitle }}</text>
          <text class="meta-item" v-if="detail.date">发布日期：{{ detail.date }}</text>
          <text class="meta-item" v-if="detail.party">{{ detail.partyLabel }}：{{ detail.party }}</text>
          <text class="meta-item" v-if="detail.viewCount != null">浏览：{{ detail.viewCount }}</text>
        </view>
        <view class="cover" v-if="detail.images.length">
          <image class="cover-img" :src="detail.images[0]" mode="aspectFill" @click="preview(0)" />
        </view>
      </view>

      <view class="gallery" v-if="moreImages.length">
        <image
          class="gallery-img"
          :key="url"
          v-for="(url, index) in moreImages"
          :src="url"
          mode="aspectFill"
          @click="preview(index + 1)"
        />
      </view>

      <view class="sec-card" :key="sec.name" v-for="sec in detail.sections">
        <view class="sec-title">{{ sec.name }}</view>
        <view class="sec-text" v-if="sec.text">{{ sec.text }}</view>
        <view class="ds-kv" :key="row.col" v-for="row in sec.rows || []">
          <text class="k">{{ row.label }}</text>
          <text class="v">{{ row.value }}</text>
        </view>
      </view>
    </view>

    <view class="ds-empty" v-else>
      <view class="e-ico"><text>📋</text></view>
      <text class="e-txt">暂无详情</text>
    </view>
  </view>
</template>

<script>
import '../../http/SupplyInfo.js'

/**
 * 组件名称：SupplyDetail
 * 功能说明：供求 / 物流信息详情。顶栏放发布日期、主体和浏览量（打开即 +1）；
 *   正文按 cx_fld.cata 分卡片；封面和附件按图片展示。信息状态、发布编号等未配 cata 的列不展示。
 * 研发时间：2026/10/26
 * 研发人员：Marvin
 *
 * 修改时间       人员        说明
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化；补充修改记录
 *
 * 参数说明：
 * @prop {String} pageTitle - 导航标题（分类名）
 * @prop {Object} detail    - 详情
 *
 * 事件说明：
 * @event loadDetail - 按 key + id 查询详情
 * @event preview    - 预览图片
 * @event goBack     - 返回上一页
 */
export default
{
  name: 'SupplyDetail',

  data()
  {
    return {
      catKey: '',
      pageTitle: '详情',
      detail: null
    }
  },

  computed:
  {
    /**
     * 封面以外的图片。附件不在这一排，封面本身也不重复。
     * @returns {Array<String>} 图片地址
     */
    moreImages()
    {
      const list = (this.detail && this.detail.images) || []
      return list.slice(1)
    }
  },

  onLoad(options)
  {
    const opt = options || {}
    this.catKey = opt.key || ''
    this.pageTitle = opt.title ? decodeURIComponent(opt.title) : '详情'
    this.loadDetail(opt.id)
  },

  methods:
  {
    /**
     * 查询详情
     * @param {String} id - 主键
     * @returns {Promise<void>}
     */
    async loadDetail(id)
    {
      if (!this.catKey || !id)
      {
        uni.showToast({ title: '缺少记录参数', icon: 'none' })
        return
      }
      try
      {
        this.detail = await uni.$g.api.getSupplyDetail(this.catKey, id)
      }
      catch (e)
      {
        console.error('加载信息详情失败:', e)
        this.detail = null
        uni.showToast({ title: '详情加载失败', icon: 'none' })
      }
    },

    /**
     * 预览图片
     * @param {Number} index - 下标
     */
    preview(index)
    {
      const urls = (this.detail && this.detail.images) || []
      if (!urls.length) return
      uni.previewImage({ current: urls[index], urls: urls })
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
