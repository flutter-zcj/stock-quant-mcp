<style lang="scss" scoped>
.reset-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.pwd-card { padding: 8rpx 28rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.pwd-row { position: relative; display: flex; align-items: center; min-height: 100rpx; }
.pwd-row + .pwd-row::before { position: absolute; left: 0; right: 0; top: 0; height: 1rpx; background: #f0f3f8; content: ''; }
.pwd-label { flex-shrink: 0; width: 160rpx; font-size: 28rpx; color: #595959; }
.pwd-input { flex: 1; min-width: 0; height: 100rpx; font-size: 28rpx; color: #262626; }
.eye-btn { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 60rpx; height: 60rpx; }
.eye-icon { width: 36rpx; height: 36rpx; }
.pwd-tip { padding: 0 8rpx; font-size: 24rpx; line-height: 1.8; color: #a0a7b3; }
.pwd-tip .t-item { display: block; }
.submit-btn { display: flex; align-items: center; justify-content: center; height: 88rpx; margin-top: 8rpx; background: linear-gradient(135deg, #4e8cf0 0%, #1e72de 100%); font-size: 30rpx; font-weight: 500; color: #ffffff; box-shadow: 0 6rpx 18rpx rgba(30, 114, 222, 0.28); border-radius: 999rpx; }
.submit-btn:active { opacity: 0.9; }
.submit-btn.is-disabled { background: #b8c7dd; box-shadow: none; }
</style>

<template>
  <view class="reset-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">重置密码</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <view class="pwd-card">
        <view class="pwd-row">
          <text class="pwd-label">当前密码</text>
          <input
            class="pwd-input"
            v-model="oldPwd"
            :password="!show.old"
            placeholder="请输入当前密码"
            :maxlength="32"
          />
          <view class="eye-btn" @click="toggle('old')">
            <image
              class="eye-icon"
              :src="show.old ? ICON_EYE : ICON_EYE_OFF"
              mode="aspectFit"
            />
          </view>
        </view>

        <view class="pwd-row">
          <text class="pwd-label">新密码</text>
          <input
            class="pwd-input"
            v-model="newPwd"
            :password="!show.new"
            placeholder="请输入新密码"
            :maxlength="32"
          />
          <view class="eye-btn" @click="toggle('new')">
            <image
              class="eye-icon"
              :src="show.new ? ICON_EYE : ICON_EYE_OFF"
              mode="aspectFit"
            />
          </view>
        </view>

        <view class="pwd-row">
          <text class="pwd-label">确认新密码</text>
          <input
            class="pwd-input"
            v-model="confirmPwd"
            :password="!show.confirm"
            placeholder="请再次输入新密码"
            :maxlength="32"
          />
          <view class="eye-btn" @click="toggle('confirm')">
            <image
              class="eye-icon"
              :src="show.confirm ? ICON_EYE : ICON_EYE_OFF"
              mode="aspectFit"
            />
          </view>
        </view>
      </view>

      <view class="pwd-tip">
        <text class="t-item">· 新密码至少 {{ pwdMinLen }} 位，不能与当前密码相同</text>
        <text class="t-item">· 修改成功后请使用新密码重新登录</text>
        <text class="t-item">· 忘记当前密码请联系平台管理员重置</text>
      </view>

      <view
        class="submit-btn"
        :class="{ 'is-disabled': submitting }"
        @click="handleSubmit"
      >
        <text>{{ submitting ? '提交中…' : '确认修改' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：MineResetPwd
 * 功能说明：重置密码页。密码由登录服务维护（服务端加密存储），前端不写库、无需建表：
 *   校验通过后调用 uni.cxapp.LoginSvr.setPsw({ oldpassword, newpassword })（旧服务 cmd=setPsw，
 *   靠登录 token 识别当前用户），结果按旧服务返回格式归一化后提示。
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} oldPwd     - 当前密码
 * @prop {String} newPwd     - 新密码
 * @prop {String} confirmPwd - 确认新密码
 * @prop {Object} show       - 三个密码框的可见状态
 *
 * 事件说明：
 * @event toggle     - 切换某个密码框的明文/密文
 * @event handleSubmit - 校验并提交改密
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/20     毛健康      初始创建（原「重置密码」菜单指向不存在的页面，点击只提示功能建设中）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
// 引入即完成接口注册（registerApi），同时取密码长度常量
import { PWD_MIN_LEN } from '../../http/MineSecurity.js'

/** 眼睛图标（内联 SVG data URI：显示 / 隐藏） */
const ICON_EYE = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8c8c8c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>')
const ICON_EYE_OFF = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#b0b7c3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c6.5 0 10.5 6 10.5 6a17 17 0 0 1-3.2 3.7"/><path d="M6.3 8.3A16.6 16.6 0 0 0 1.5 12s4 6 10.5 6a10 10 0 0 0 4.2-.9"/><path d="M9.9 10.1a3 3 0 0 0 4.2 4.2"/></svg>')

export default
{
  name: 'MineResetPwd',

  data()
  {
    return {
      oldPwd: '',
      newPwd: '',
      confirmPwd: '',
      show: { old: false, new: false, confirm: false },
      submitting: false,
      pwdMinLen: PWD_MIN_LEN,
      ICON_EYE: ICON_EYE,
      ICON_EYE_OFF: ICON_EYE_OFF
    }
  },

  methods:
  {
    /**
     * 切换密码框可见状态
     * @param {String} key - old / new / confirm
     */
    toggle(key)
    {
      this.show[key] = !this.show[key]
    },

    /**
     * 提交改密：校验 → 调登录服务 → 按结果提示
     * @returns {Promise<void>}
     */
    async handleSubmit()
    {
      if (this.submitting)
      {
        return
      }
      this.submitting = true
      let res = { ok: false, msg: '修改失败，请重试' }
      try
      {
        res = await uni.$g.api.changeMinePassword(this.oldPwd, this.newPwd, this.confirmPwd)
      }
      catch (e)
      {
        console.error('修改密码异常:', e)
      }
      this.submitting = false

      if (res && res.ok)
      {
        uni.showToast({ title: '密码修改成功', icon: 'success' })
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 900)
      }
      else
      {
        uni.showToast({ title: (res && res.msg) || '修改失败，请重试', icon: 'none' })
      }
    },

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
