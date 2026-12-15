<style lang="scss" scoped>
.mine-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; padding-bottom: 180rpx; background: #f5f5f5; }
.pc-banner { position: relative; display: flex; align-items: flex-start; justify-content: center; overflow: hidden; width: 100%; height: 360rpx; padding-top: 100rpx; padding-top: calc(var(--status-bar-height, 0px) + 100rpx); background: linear-gradient(165deg, #4E8CF0 0%, #1E72DE 55%, #1058C2 100%); }
.pc-banner .banner-mark { position: absolute; right: -30rpx; bottom: -40rpx; font-size: 220rpx; color: #fff; opacity: 0.16; }
.pc-banner .banner-title { position: relative; font-size: 34rpx; font-weight: 600; color: #fff; letter-spacing: 2rpx; text-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.12); }
.user-card { position: relative; display: flex; align-items: center; z-index: 2; padding: 32rpx 40rpx; border: 1rpx solid #e9eef5; margin: -120rpx 32rpx 32rpx; background: #fff; box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.06); border-radius: 24rpx; }
.user-avatar { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 120rpx; height: 120rpx; border: 4rpx solid #fff; background: linear-gradient(135deg, #53A1FF, #97C6FF); font-size: 64rpx; color: #fff; border-radius: 50%; }
.user-info { flex: 1; min-width: 0; margin-left: 24rpx; }
.user-name { display: flex; align-items: center; gap: 16rpx; font-size: 36rpx; font-weight: 500; line-height: 1.4; color: #262626; }
.user-dept { margin-top: 8rpx; font-size: 28rpx; line-height: 1.4; color: #8c8c8c; }
.user-org { display: flex; align-items: center; gap: 8rpx; margin-top: 12rpx; }
.user-org .org-dot { flex-shrink: 0; width: 12rpx; height: 12rpx; background: #1890ff; border-radius: 50%; }
.user-org .org-txt { font-size: 26rpx; line-height: 1.4; color: #595959; }
.menu-group { overflow: hidden; border: 1rpx solid #e9eef5; margin: 0 32rpx 24rpx; background: #fff; box-shadow: 0 4rpx 16rpx rgba(10, 42, 120, 0.06); border-radius: 24rpx; }
.menu-item { position: relative; display: flex; align-items: center; padding: 28rpx 32rpx; transition: background 0.15s ease-out; }
.menu-item:active { background: #e6f7ff; }
.menu-item + .menu-item::before { position: absolute; left: 32rpx; right: 32rpx; top: 0; height: 1rpx; background: #f0f0f0; content: ''; }
.menu-ico { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 56rpx; height: 56rpx; font-size: 32rpx; color: #fff; border-radius: 50%; }
.menu-ico-01 { background: linear-gradient(135deg, #80B8FF, #4D95F0); }
.menu-ico-02 { background: linear-gradient(135deg, #7AC7FF, #3D7BFF); }
.menu-ico-04 { background: linear-gradient(135deg, #F5A590, #E8745E); }
.menu-ico-06 { background: linear-gradient(135deg, #5FD49E, #30B87A); }
.menu-ico-07 { background: linear-gradient(135deg, #F5CC60, #E8A820); }
.menu-ico-08 { background: linear-gradient(135deg, #B49AFF, #8E6EF0); }
.menu-ico-03 { background: linear-gradient(135deg, #6DD4CD, #3CB8B0); }
.menu-label { flex: 1; overflow: hidden; min-width: 0; margin-left: 24rpx; font-size: 30rpx; font-weight: 400; color: #262626; white-space: nowrap; text-overflow: ellipsis; }
.menu-extra { flex-shrink: 0; margin-right: 8rpx; font-size: 26rpx; color: #8c8c8c; }
.menu-arrow { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 28rpx; height: 28rpx; font-family: sans-serif; font-size: 28rpx; color: #8c8c8c; }
.logout-btn { display: flex; align-items: center; justify-content: center; height: 88rpx; border: 1rpx solid #e9eef5; margin: 16rpx 32rpx 32rpx; background: #fff; font-size: 30rpx; font-weight: 500; color: #f5222d; text-align: center; box-shadow: 0 4rpx 16rpx rgba(10, 42, 120, 0.06); border-radius: 999rpx; }
.logout-btn:active { background: #fff1f0; }
</style>

<template>
  <view class="mine-page">
    <!-- 顶部 banner -->
    <view class="pc-banner">
      <text class="banner-title">个人中心</text>
      <text class="banner-mark">🦪</text>
    </view>

    <!-- 个人信息卡 -->
    <view class="user-card">
      <view class="user-avatar">
        <text>👤</text>
      </view>
      <view class="user-info">
        <view class="user-name">
          <text>{{ user.name }}</text>
          <text class="ds-tag blue" v-if="auth.authed">{{ auth.authType }}</text>
        </view>
        <view class="user-dept">
          <text>{{ user.dept }}</text>
        </view>
        <view class="user-org">
          <view class="org-dot"></view>
          <text class="org-txt">当前主体：{{ user.currentOrg }}</text>
        </view>
      </view>
    </view>

    <!-- 服务入口分组 -->
    <view
      class="menu-group"
      :key="gi"
      v-for="(group, gi) in menuGroups"
    >
      <view
        class="menu-item"
        :key="ii"
        v-for="(item, ii) in group.list"
        @click="handleItem(item)"
      >
        <view class="menu-ico" :class="item.iconCls">
          <text>{{ item.icon }}</text>
        </view>
        <text class="menu-label">{{ item.label }}</text>
        <text class="menu-extra" v-if="item.extra">{{ item.extra }}</text>
        <view class="menu-arrow">
          <text>›</text>
        </view>
      </view>
    </view>

    <!-- 退出登录 -->
    <view class="logout-btn" @click="handleLogout">退出登录</view>

    <ds-tabbar active="mine" />

    <ds-aifloat />
  </view>
</template>

<script>
import '../../http/Mine.js'

/**
 * 组件名称：Mine
 * 功能说明：个人中心页，底部 Tab 第 4 项进入。
 *   - 顶部蓝渐变 banner + 个人信息卡（头像/姓名/身份/当前主体）
 *   - 服务入口分组（个人资料/重置密码/用户帮助/意见反馈/系统版本/关于）
 *   - 退出登录（确认弹窗 → 清缓存 → 重定向登录页）
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} user       - 当前登录用户信息（name 姓名 / dept 职位·手机号 / currentOrg 所属机构）
 * @prop {Object} auth       - 主体认证状态（authed 是否已认证 / authType 认证文案）
 * @prop {Array}  menuGroups - 服务入口分组配置（group 分组名 / list 菜单项：icon/iconCls/label/path/extra/toast）
 *
 * 事件说明：
 * @event loadUser     - 加载当前登录用户信息（cx_user + cx_userdep）
 * @event loadAuth     - 加载主体认证状态
 * @event handleItem   - 处理菜单项点击（跳转或轻提示）
 * @event handleLogout - 退出登录二次确认
 * @event doLogout     - 执行退出：清理缓存、调用退出接口并重定向登录页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原原型「我的」页
 * 2026/10/12     毛健康      用户信息与认证状态改取真实数据（登录态 cx_user + 用户部门 cx_userdep）；
 *                         职位/手机号为空时拼接跳过，避免出现「员工 · 」残留分隔符；
 *                         菜单跳转补 fail 回调（子页面尚未创建时提示「功能建设中」而非静默失败）
 * 2026/10/20     毛健康      用户信息加载由 onLoad 改到 onShow：从「个人资料」保存手机号返回后
 *                         立即显示新值；「个人资料」「意见反馈」两个子页面已落地（真实库表读写）
 * 2026/10/20     毛健康      补齐剩余菜单：重置密码（LoginSvr.setPsw）、用户帮助（前端静态 FAQ）、
 *                         关于平台（前端静态页）均已落地，不再有「功能建设中」提示；
 *                         分组「账号与存储」改为「账号与安全」
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/10/30     Marvin      个人中心改回底部 Tab，去掉返回按钮，底部留出 TabBar 高度
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 * 2026/12/07     毛健康      业务功能分组新增「AI 助手」入口，跳转 pages/aichat/aichat（底层 chat 组件页）
 */
export default
{
  name: 'Mine',

  data()
  {
    return {
      user:
      {
        name: '',
        dept: '',
        currentOrg: ''
      },
      auth:
      {
        authed: false,
        authType: ''
      },
      menuGroups:
      [
        {
          group: '业务功能',
          list:
          [
            { icon: '👤', iconCls: 'menu-ico-01', label: '个人资料', path: '/pages/mine/profile' },
            { icon: '🤖', iconCls: 'menu-ico-02', label: 'AI 助手', path: '/pages/aichat/aichat' }
          ]
        },
        {
          group: '账号与安全',
          list:
          [
            { icon: '🔒', iconCls: 'menu-ico-04', label: '重置密码', path: '/pages/mine/resetPwd' }
          ]
        },
        {
          group: '支持与系统',
          list:
          [
            { icon: '💡', iconCls: 'menu-ico-06', label: '用户帮助', path: '/pages/mine/help' },
            { icon: '💬', iconCls: 'menu-ico-07', label: '意见反馈', path: '/pages/mine/feedback' },
            { icon: 'ℹ️', iconCls: 'menu-ico-08', label: '系统版本', path: '', extra: 'v2.0.0', toast: '大蚝产业基础信息平台 · 移动端 v2.0.0' }
          ]
        },
        {
          group: '关于',
          list:
          [
            { icon: '🌐', iconCls: 'menu-ico-03', label: '关于平台', path: '/pages/mine/about' }
          ]
        }
      ]
    }
  },

  onLoad()
  {
    this.loadAuth()
  },

  /**
   * 每次显示都刷新用户信息：从「个人资料」改完手机号返回时，
   * 个人中心能立即显示新值（onLoad 只执行一次，返回不会触发）
   */
  onShow()
  {
    this.loadUser()
  },

  methods:
  {
    /**
     * 加载当前用户信息
     * @returns {Promise<void>}
     */
    async loadUser()
    {
      try
      {
        const data = await uni.$g.api.getMineUser()
        // 职位与手机号可能为空，拼接时跳过空值，避免出现「员工 · 」这样的残留分隔符
        const dept = [data.role, data.cell].filter((s) => !!s).join(' · ')
        this.user =
        {
          name: data.name || '未登录',
          dept: dept,
          currentOrg: data.currentOrg || '—'
        }
      }
      catch (e)
      {
        console.error('加载用户信息失败:', e)
      }
    },

    /**
     * 加载主体认证状态
     * @returns {Promise<void>}
     */
    async loadAuth()
    {
      try
      {
        this.auth = await uni.$g.api.getMineAuthStatus()
      }
      catch (e)
      {
        console.error('加载认证状态失败:', e)
      }
    },

    /**
     * 处理菜单项点击（跳转或轻提示）
     * @param {Object} item - 当前菜单项配置
     */
    handleItem(item)
    {
      if (item.toast)
      {
        uni.showToast(
        {
          title: item.toast,
          icon: 'none',
          duration: 1800
        })
        return
      }
      if (item.path)
      {
        uni.navigateTo(
        {
          url: item.path,
          fail: () =>
          {
            uni.showToast(
            {
              title: item.label + '功能建设中',
              icon: 'none'
            })
          }
        })
      }
    },

    /**
     * 退出登录：确认后清缓存并回到登录页
     */
    handleLogout()
    {
      uni.showModal(
      {
        title: '提示',
        content: '确定退出登录吗？',
        success: (res) =>
        {
          if (res.confirm)
          {
            this.doLogout()
          }
        }
      })
    },

    /**
     * 执行退出：清理缓存、调用接口并重定向登录页
     * @returns {Promise<void>}
     */
    async doLogout()
    {
      try
      {
        uni.clearStorageSync()
        await uni.$g.api.logout()
        uni.reLaunch(
        {
          url: '/pages/login/login'
        })
      }
      catch (e)
      {
        console.error('退出登录失败:', e)
        uni.showToast(
        {
          title: '退出失败，请重试',
          icon: 'none'
        })
      }
    }
  }
}
</script>
