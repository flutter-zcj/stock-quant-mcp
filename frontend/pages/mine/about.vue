<style lang="scss" scoped>
.about-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.brand-card { display: flex; flex-direction: column; align-items: center; padding: 48rpx 32rpx 40rpx; border: 1rpx solid #e9eef5; background: linear-gradient(165deg, #4e8cf0 0%, #1e72de 55%, #1058c2 100%); box-shadow: 0 8rpx 24rpx rgba(16, 88, 194, 0.24); border-radius: 18rpx; }
.brand-logo { display: flex; align-items: center; justify-content: center; width: 132rpx; height: 132rpx; border: 2rpx solid rgba(255, 255, 255, 0.36); background: rgba(255, 255, 255, 0.18); border-radius: 32rpx; }
.brand-logo .logo-img { width: 84rpx; height: 84rpx; }
.brand-name { margin-top: 24rpx; font-size: 34rpx; font-weight: 600; color: #ffffff; letter-spacing: 1rpx; }
.brand-ver { margin-top: 10rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.82); }
.info-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.info-row { position: relative; display: flex; align-items: flex-start; gap: 16rpx; padding: 26rpx 28rpx; }
.info-row + .info-row::before { position: absolute; left: 28rpx; right: 28rpx; top: 0; height: 1rpx; background: #f0f3f8; content: ''; }
.info-k { flex-shrink: 0; width: 150rpx; font-size: 26rpx; line-height: 1.7; color: #8c8c8c; }
.info-v { flex: 1; min-width: 0; font-size: 26rpx; line-height: 1.7; color: #262626; word-break: break-all; }
.desc-card { padding: 28rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.desc-title { font-size: 28rpx; font-weight: 600; color: #262626; }
.desc-p { display: block; margin-top: 12rpx; font-size: 26rpx; line-height: 1.9; color: #595959; }
.copyright { padding: 8rpx 0 0; font-size: 22rpx; line-height: 1.8; color: #b0b7c3; text-align: center; }
</style>

<template>
  <view class="about-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">关于</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <!-- 平台标识 -->
      <view class="brand-card">
        <view class="brand-logo">
          <image
            class="logo-img"
            :src="ICON_OYSTER"
            mode="aspectFit"
          />
        </view>
        <text class="brand-name">{{ APP_INFO.name }}</text>
        <text class="brand-ver">移动端 v{{ APP_INFO.version }}</text>
      </view>

      <!-- 平台信息（静态文案） -->
      <view class="info-card">
        <view
          class="info-row"
          :key="i"
          v-for="(row, i) in APP_INFO.rows"
        >
          <text class="info-k">{{ row.k }}</text>
          <text class="info-v">{{ row.v }}</text>
        </view>
      </view>

      <!-- 平台简介 -->
      <view class="desc-card">
        <view class="desc-title">平台简介</view>
        <text
          class="desc-p"
          :key="i"
          v-for="(p, i) in APP_INFO.desc"
        >{{ p }}</text>
      </view>

      <view class="copyright">
        <text>{{ APP_INFO.copyright }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：MineAbout
 * 功能说明：关于页。**内容全部为前端静态文案（写死在 APP_INFO 里，不入库、不需要建表）**：
 *   平台名称、版本、主办与建设单位、服务范围、平台简介与版权声明。
 *   版本号与「个人中心 → 系统版本」提示保持一致，改版本时两处一起改。
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} APP_INFO    - 平台静态信息（name 平台名称 / version 版本号 / rows 信息行 / copyright 版权声明）
 * @prop {String} ICON_OYSTER - 生蚝标识图标（内联 SVG data URI，白色描边适配蓝底）
 *
 * 事件说明：
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/20     毛健康      初始创建（原「关于」菜单只弹 toast，现改为独立静态页面）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

/** 生蚝标识图标（内联 SVG data URI，白色描边适配蓝底） */
const ICON_OYSTER = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6c9 0 16 7.5 16 17.5S32.5 42 24 42 8 33.5 8 23.5 15 6 24 6z"/><path d="M24 12c5 3.6 8 8.8 8 14.5 0 5.6-3 9.9-8 12.5"/><path d="M24 12c-5 3.6-8 8.8-8 14.5 0 5.6 3 9.9 8 12.5"/><path d="M16.5 20.5h15M15.5 27h17"/></svg>')

/** 平台信息（前端写死） */
const APP_INFO =
{
  name: '大蚝产业基础信息平台',
  version: '2.0.0',
  rows:
  [
    { k: '建设单位', v: '钦州市农业农村局' },
    { k: '技术支持', v: '大蚝产业基础信息平台运营中心' },
    { k: '服务范围', v: '养殖生产、加工管理、冷链物流、质量追溯、公共信息发布' },
    { k: '联系邮箱', v: 'service@qz-dahao.example' },
    { k: '服务时间', v: '工作日 08:30 - 18:00' }
  ],
  desc:
  [
    '平台面向大蚝养殖、加工、流通全链条，提供养殖场与设施台账、种苗投放、水质与生长监测、加工批次与环节记录、运输任务与交接、质量追溯以及公共信息发布等能力。',
    '平台数据由各环节业务人员按实际生产情况录入，公共信息由主管部门审核后发布；如发现数据异常，可通过「意见反馈」提交。'
  ],
  copyright: '© 2026 大蚝产业基础信息平台 · 移动端 v2.0.0'
}

export default
{
  name: 'MineAbout',

  data()
  {
    return {
      APP_INFO: APP_INFO,
      ICON_OYSTER: ICON_OYSTER
    }
  },

  methods:
  {
    /**
     * 返回上一页
     */
    handleBack()
    {
      uni.navigateBack()
    }
  }
}
</script>
