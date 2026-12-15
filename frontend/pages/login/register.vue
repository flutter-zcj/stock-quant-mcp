<style lang="scss" scoped>
.register-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.form-card { padding: 8rpx 28rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.form-row { position: relative; display: flex; align-items: center; min-height: 100rpx; }
.form-row + .form-row::before { position: absolute; left: 0; right: 0; top: 0; height: 1rpx; background: #f0f3f8; content: ''; }
.form-label { flex-shrink: 0; width: 160rpx; font-size: 28rpx; color: #595959; }
.form-input { flex: 1; min-width: 0; height: 100rpx; font-size: 28rpx; color: #262626; }
.form-picker { display: flex; flex: 1; align-items: center; min-width: 0; min-height: 100rpx; }
.picker-text { flex: 1; min-width: 0; font-size: 28rpx; color: #262626; }
.picker-text.is-empty { color: #b0b7c3; }
.picker-arrow { flex-shrink: 0; margin-left: 8rpx; font-size: 28rpx; color: #b0b7c3; }
.eye-btn { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 60rpx; height: 60rpx; }
.eye-icon { width: 36rpx; height: 36rpx; }
.form-tip { padding: 0 8rpx; font-size: 24rpx; line-height: 1.8; color: #a0a7b3; }
.form-tip .t-item { display: block; }
.submit-btn { display: flex; align-items: center; justify-content: center; height: 88rpx; margin-top: 8rpx; background: linear-gradient(135deg, #4e8cf0 0%, #1e72de 100%); font-size: 30rpx; font-weight: 500; color: #ffffff; box-shadow: 0 6rpx 18rpx rgba(30, 114, 222, 0.28); border-radius: 999rpx; }
.submit-btn.is-disabled { background: #b8c7dd; box-shadow: none; }
</style>

<template>
  <view class="register-page">
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">用户注册</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <view class="form-card">
        <view class="form-row">
          <text class="form-label">姓名</text>
          <input
            class="form-input"
            v-model="form.name"
            placeholder="请输入姓名"
            :maxlength="32"
          />
        </view>

        <view class="form-row">
          <text class="form-label">账号</text>
          <input
            class="form-input"
            v-model="form.no"
            placeholder="请输入登录账号"
            :maxlength="32"
          />
        </view>

        <view class="form-row">
          <text class="form-label">身份</text>
          <picker
            class="form-picker"
            mode="selector"
            :range="userTypes"
            range-key="text"
            :disabled="!userTypes.length"
            @change="onUserTypeChange"
          >
            <view class="form-picker">
              <text
                class="picker-text"
                :class="{ 'is-empty': !userTypeName }"
              >{{ userTypeName || userTypeHolder }}</text>
              <text class="picker-arrow">›</text>
            </view>
          </picker>
        </view>

        <view class="form-row">
          <text class="form-label">密码</text>
          <input
            class="form-input"
            v-model="form.password"
            :password="!show.password"
            placeholder="请输入密码"
            :maxlength="32"
          />
          <view class="eye-btn" @click="toggle('password')">
            <image
              class="eye-icon"
              :src="show.password ? ICON_EYE : ICON_EYE_OFF"
              mode="aspectFit"
            />
          </view>
        </view>

        <view class="form-row">
          <text class="form-label">确认密码</text>
          <input
            class="form-input"
            v-model="form.confirmPwd"
            :password="!show.confirm"
            placeholder="请再次输入密码"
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

      <view class="form-tip">
        <text class="t-item">· 密码至少 {{ pwdMinLen }} 位</text>
        <text class="t-item">· 注册成功后返回登录页，使用姓名或账号登录</text>
      </view>

      <view
        class="submit-btn"
        :class="{ 'is-disabled': submitting }"
        @click="handleSubmit"
      >
        <text>{{ submitting ? '提交中…' : '注 册' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：Register
 * 功能说明：用户注册表单，数据写入注册表 cx_register（99/86）。
 *   字段：姓名、账号、身份（user_type）、密码。确认密码只在前端核对，不提交。
 *   身份选项取自 cx_register.user_type 字典。
 * 研发时间：2026/10/29
 * 研发人员：Marvin
 *
 * 参数说明：
 * @prop {Object} form      - 表单值（name / no / userType / password / confirmPwd）
 * @prop {Array}  userTypes - 可选身份 { value, text }
 * @prop {Object} show      - 密码框是否明文
 * @prop {Boolean} submitting - 是否提交中
 *
 * 事件说明：
 * @event onLoad            - 加载身份列表
 * @event onUserTypeChange  - 选择身份
 * @event toggle            - 切换密码明文
 * @event handleSubmit      - 提交注册
 * @event handleBack        - 返回登录页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/29     Marvin      初始创建
 * 2026/11/03     Marvin      注册改直接写 cx_register，新增身份下拉，移除手机号与所属部门
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
import '../../http/Register.js'
import { PWD_MIN_LEN } from '../../http/MineSecurity.js'

const ICON_EYE = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#8c8c8c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>')
const ICON_EYE_OFF = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#b0b7c3" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c6.5 0 10.5 6 10.5 6a17 17 0 0 1-3.2 3.7"/><path d="M6.3 8.3A16.6 16.6 0 0 0 1.5 12s4 6 10.5 6a10 10 0 0 0 4.2-.9"/><path d="M9.9 10.1a3 3 0 0 0 4.2 4.2"/></svg>')

export default
{
  name: 'Register',

  data()
  {
    return {
      form:
      {
        name: '',
        no: '',
        userType: '',
        password: '',
        confirmPwd: ''
      },
      userTypes: [],
      userTypeHolder: '加载身份…',
      show: { password: false, confirm: false },
      submitting: false,
      pwdMinLen: PWD_MIN_LEN,
      ICON_EYE: ICON_EYE,
      ICON_EYE_OFF: ICON_EYE_OFF
    }
  },

  computed:
  {
    /**
     * 当前选中身份的名称
     * @returns {String} 身份名称，未选返回空串
     */
    userTypeName()
    {
      const userType = this.form.userType
      const hit = (this.userTypes || []).find(function (item)
      {
        return String(item.value) === String(userType)
      })
      return hit ? hit.text : ''
    }
  },

  onLoad()
  {
    this.initRegister()
  },

  methods:
  {
    /**
     * 页面初始化：加载身份选项
     * @returns {Promise<void>}
     */
    initRegister()
    {
      this.userTypeHolder = '加载身份…'
      uni.$g.api.initRegister().then((res) =>
      {
        this.userTypes = (res && res.userTypes) || []
        this.userTypeHolder = this.userTypes.length ? '请选择身份' : '暂无可选身份'
      }).catch((e) =>
      {
        console.error('注册页初始化失败:', e)
        this.userTypes = []
        this.userTypeHolder = '身份加载失败'
        uni.showToast({ title: '页面初始化失败', icon: 'none' })
      })
    },

    /**
     * 选择身份
     * @param {Object} e - picker 事件，detail.value 为选项下标
     */
    onUserTypeChange(e)
    {
      const index = Number(e.detail.value)
      const item = this.userTypes[index]
      this.form.userType = item ? item.value : ''
    },

    /**
     * 切换密码明文
     * @param {String} key - password / confirm
     */
    toggle(key)
    {
      this.show[key] = !this.show[key]
    },

    /**
     * 提交注册。成功后回到登录页。
     * @returns {Promise<void>}
     */
    async handleSubmit()
    {
      if (this.submitting) return

      this.submitting = true
      let res = { ok: false, msg: '注册失败，请重试' }
      try
      {
        res = await uni.$g.api.submitRegister(this.form)
      }
      catch (e)
      {
        console.error('注册异常:', e)
      }
      this.submitting = false

      if (res && res.ok)
      {
        uni.showToast({ title: res.msg || '注册成功，请登录', icon: 'success' })
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 900)
        return
      }
      uni.showToast({ title: (res && res.msg) || '注册失败，请重试', icon: 'none' })
    },

    /**
     * 返回登录页
     */
    handleBack()
    {
      uni.navigateBack()
    }
  }
}
</script>
