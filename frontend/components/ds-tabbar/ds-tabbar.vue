<style lang="scss" scoped>
.tb-item { position: relative; display: flex; flex: 1; flex-direction: column; align-items: center; gap: 6rpx; padding: 18rpx 0 20rpx; font-size: 22rpx; color: #8c8c8c; }
.tb-item.active { font-weight: 600; color: #1890ff; }
.tb-item .t-ico { display: flex; align-items: center; justify-content: center; width: 44rpx; height: 44rpx; }
.tb-item .t-svg { width: 44rpx; height: 44rpx; background-position: center; background-size: contain; background-repeat: no-repeat; }
.tb-item .t-svg.ico-msg { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c8c8c' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><path d='M3 9.6 12 4.2l9 5.4'/><path d='M5.2 10.6v7.2M9.6 10.6v7.2M14.4 10.6v7.2M18.8 10.6v7.2'/><path d='M3.6 19.4h16.8'/></svg>"); }
.tb-item .t-svg.ico-supply { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c8c8c' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><path d='M20.4 13.2 13.2 20.4a2 2 0 0 1-2.8 0L3.8 13.8V3.8h10l6.6 6.6a2 2 0 0 1 0 2.8z'/><circle cx='8.2' cy='8.2' r='1.15' fill='%238c8c8c' stroke='none'/></svg>"); }
.tb-item .t-svg.ico-home { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c8c8c' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><path d='M4 10.5 12 4l8 6.5'/><path d='M6.5 9.8V20h11V9.8'/><path d='M10 20v-5h4v5'/></svg>"); }
.tb-item .t-svg.ico-mine { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238c8c8c' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='8' r='3.2'/><path d='M5.2 19.5c1.3-3.1 3.6-4.6 6.8-4.6s5.5 1.5 6.8 4.6'/></svg>"); }
.tb-item.active .t-svg.ico-msg { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231890ff' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='M3 9.6 12 4.2l9 5.4'/><path d='M5.2 10.6v7.2M9.6 10.6v7.2M14.4 10.6v7.2M18.8 10.6v7.2'/><path d='M3.6 19.4h16.8'/></svg>"); }
.tb-item.active .t-svg.ico-supply { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231890ff' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='M20.4 13.2 13.2 20.4a2 2 0 0 1-2.8 0L3.8 13.8V3.8h10l6.6 6.6a2 2 0 0 1 0 2.8z'/><circle cx='8.2' cy='8.2' r='1.15' fill='%231890ff' stroke='none'/></svg>"); }
.tb-item.active .t-svg.ico-home { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231890ff' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><path d='M4 10.5 12 4l8 6.5'/><path d='M6.5 9.8V20h11V9.8'/><path d='M10 20v-5h4v5'/></svg>"); }
.tb-item.active .t-svg.ico-mine { background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231890ff' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'><circle cx='12' cy='8' r='3.2'/><path d='M5.2 19.5c1.3-3.1 3.6-4.6 6.8-4.6s5.5 1.5 6.8 4.6'/></svg>"); }
.tb-item .t-name { font-size: 22rpx; }
</style>

<template>
  <!--
    底部 TabBar（自定义，4 栏等高：公共信息 / 供求信息 / 工作台 / 个人中心）
    用法：<ds-tabbar active="home" />
  -->
  <view class="ds-tabbar">
    <view
      class="tb-item"
      :class="{ active: t.key === active }"
      :key="t.key"
      v-for="t in tabs"
      @click="handleTab(t)"
    >
      <view class="t-ico">
        <view class="t-svg" :class="'ico-' + t.ico"></view>
      </view>
      <view class="t-name">{{ t.text }}</view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：DsTabbar
 * 功能说明：自定义底部 TabBar（公共信息 / 供求信息 / 工作台 / 个人中心）
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} active - 当前激活 tab key（msg / supply / home / mine）
 *
 * 事件说明：
 * @event handleTab - 点击 tab 切换页面（已激活则忽略，reLaunch 失败回退 navigateTo）
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建
 * 2026/10/12     毛健康      修复图标字段名不匹配（ico/icon）导致图标不显示；公共信息、个人中心改用内联 SVG 图标，支持常态灰/选中蓝双态
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/26     Marvin      第三栏由个人中心改为供求信息，个人中心改从工作台右上角进入
 * 2026/10/30     Marvin      改为 4 栏等高：公共信息、供求信息、工作台、个人中心；去掉中间凸起按钮
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'DsTabbar',
  props:
  {
    active: { type: String, default: 'home' }
  },
  data()
  {
    return {
      tabs: [
        { key: 'msg', ico: 'msg', text: '公共信息', url: '/pages/message/messageCenter' },
        { key: 'supply', ico: 'supply', text: '供求信息', url: '/pages/supply/supplyCenter' },
        { key: 'home', ico: 'home', text: '工作台', url: '/pages/workbench/workbench' },
        { key: 'mine', ico: 'mine', text: '个人中心', url: '/pages/mine/mine' }
      ]
    }
  },
  methods:
  {
    /**
     * 切换 tab
     * @param {Object} t - tab 配置
     */
    handleTab(t)
    {
      if (t.key === this.active) return
      uni.reLaunch({ url: t.url, fail: () => uni.navigateTo({ url: t.url }) })
    }
  }
}
</script>
