<style lang="scss" scoped>
.login-page { position: relative; display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box; min-height: 100vh; padding: 20rpx 48rpx calc(48rpx + env(safe-area-inset-bottom)); padding: calc(20rpx + var(--status-bar-height, 0px)) 48rpx calc(48rpx + env(safe-area-inset-bottom)); background: linear-gradient(165deg, #4E8CF0 0%, #1E72DE 55%, #1058C2 100%); }
.login-header { display: flex; flex-direction: column; align-items: center; margin-bottom: 56rpx; }
.header-title { display: block; font-size: 46rpx; font-weight: 700; color: #ffffff; letter-spacing: 2rpx; }
.header-sub { margin-top: 10rpx; font-size: 24rpx; color: rgba(255, 255, 255, 0.85); letter-spacing: 1rpx; }
.login-sheet { position: relative; width: 100%; max-width: 640rpx; padding: 40rpx 36rpx 44rpx; background: #ffffff; box-shadow: 0 8rpx 32rpx rgba(10, 32, 81, 0.16); border-radius: 14rpx; }
.sheet-title { display: block; font-size: 36rpx; font-weight: 700; color: #1f2d3d; }
.sheet-sub { display: block; margin-top: 8rpx; font-size: 24rpx; color: #8c8c8c; }
.form-card { overflow: hidden; padding: 32rpx 4rpx 8rpx; }
.agree-line { margin: 4rpx 4rpx 32rpx; font-size: 24rpx; line-height: 1.6; color: #8c8c8c; }
.agree-line text.link { color: #1890ff; }
.login-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 88rpx; background: linear-gradient(180deg, #4E8CF0 0%, #1058C2 100%); font-size: 30rpx; font-weight: 600; color: #ffffff; letter-spacing: 2rpx; box-shadow: 0 6rpx 16rpx rgba(22, 88, 180, 0.22); border-radius: 18rpx; }
.login-btn.disabled { opacity: 0.6; }
.reg-line { display: flex; align-items: center; justify-content: center; margin-top: 28rpx; font-size: 26rpx; color: #8c8c8c; }
.reg-line .link { margin-left: 8rpx; color: #1890ff; }
</style>

<template>
  <view class="login-page">
    <!-- 顶部品牌区 -->
    <view class="login-header">
      <text class="header-title">大蚝产业基础信息平台</text>
      <text class="header-sub">Oyster Industry Information Platform</text>
    </view>

    <!-- 登录卡片 -->
    <view class="login-sheet">
      <text class="sheet-title">欢迎登录</text>
      <text class="sheet-sub">请输入账号信息开始使用</text>

      <!-- 底层 lg-input 登录组件：账号密码登录 -->
      <view class="form-card">
        <lg-input
          ref="loginInput"
          :ui="loginUI"
          :isPwdMode="true"
          :isPhoneMode="true"
          :customLogin="handleCustomLogin"
        />
      </view>

      <!-- 协议提示 -->
      <view class="agree-line">
        <text>登录即代表同意 </text>
        <text class="link">《用户协议》</text>
        <text> 与 </text>
        <text class="link">《隐私政策》</text>
      </view>

      <!-- 登录按钮 -->
      <view
        class="login-btn"
        :class="{ disabled: submitting }"
        @click="onSubmit"
      >
        <text>{{ submitting ? '登录中…' : '登 录' }}</text>
      </view>

      <view class="reg-line" @click="onRegister">
        <text>没有账号？</text>
        <text class="link">立即注册</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：Login
 * 功能说明：系统登录页。
 *           页面为蓝渐变品牌背景 + 居中白色登录表单卡片（简洁正式工具风）；
 *           登录输入区使用底层 lg-input 登录组件（zhpub_ap），仅账号密码登录。
 *           通过 customLogin 回调构造加密登录参数并调用底层登录服务（uni.cxapp.LoginSvr.login）。
 *           登录参数经 uni.cxapp.CxEncryptUtil.encrypt(..., 'zbcxEncrypt') 加密后提交，
 *           参数结构 account/username/password/time/type(type=1) 与后端登录契约一致。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object}  loginUI         - lg-input 界面文案（phone/account/pwd）
 * @prop {Object}  loginInput      - lg-input 组件实例（通过 $refs 调用内置 submit/customLogin）
 * @prop {Boolean} submitting      - 是否提交中，防重复提交
 *
 * 事件说明：
 * @event onSubmit         - 点击登录按钮，触发 lg-input 内置校验
 * @event onRegister       - 打开用户注册表单
 * @event handleCustomLogin- lg-input 自定义登录回调，构造加密参数并调用登录服务
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，还原登录页
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，补齐头部注释
 * 2026/10/29     Marvin      登录卡片增加注册入口
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
export default
{
  name: 'Login',

  data()
  {
    return {
      submitting: false,
      // lg-input 登录组件界面文案（账号密码模式）
      loginUI:
      {
        phone: '请输入手机号',
        account: '请输入手机号/账号',
        pwd: '请输入登录密码'
      }
    }
  },

  methods:
  {
    /**
     * 点击登录按钮：触发 lg-input 组件内置校验并回调 handleCustomLogin
     */
    onSubmit()
    {
      if (this.submitting)
      {
        return
      }
      this.$refs.loginInput.submit()
    },

    /**
     * 打开注册表单
     */
    onRegister()
    {
      uni.navigateTo({ url: '/pages/login/register' })
    },

    /**
     * lg-input 自定义登录回调（已通过手机号/密码非空校验）
     * 构造加密登录参数并调用底层登录服务（账号密码登录，type=1）
     * @param {Object} params - { cell: 手机号, code: 密码 }
     */
    handleCustomLogin(params)
    {
      const encrypt = uni.cxapp.CxEncryptUtil.encrypt
      const phone = (params && params.cell) || ''
      const pwd = (params && params.code) || ''

      // 表单校验
      if (!phone)
      {
        uni.showToast({ title: '请输入手机号/账号', icon: 'none' })
        return
      }
      if (!pwd)
      {
        uni.showToast({ title: '请输入登录密码', icon: 'none' })
        return
      }

      const time = String(Date.now())
      // 后端登录参数契约：全字段加密 + 账号密码登录标识
      const loginParams = {
        account: encrypt(phone, '_@12ZBcx'),
        username: encrypt(phone, '_@12ZBcx'),
        password: encrypt(pwd, '_@12ZBcx'),
        time: encrypt(time, '_@12ZBcx'),
        type: 1
      }

      this.submitting = true
      uni.showLoading({ title: '登录中…' })
      uni.cxapp.LoginSvr.login(loginParams)
        .then((result) =>
        {
          uni.hideLoading()
          this.submitting = false

          if (result && result.ret === 0)
          {
            // 登录成功后加载系统元数据(entity/fld/fldvalue/datafmt等)，
            // 供 cx2-form 等运行时组件使用，避免空白页
            uni.$g.init({
              user: result.user,
              Authorization: result.Authorization
            }).then(() =>
            {
              uni.showToast({ title: '登录成功', icon: 'success' })
              setTimeout(() =>
              {
                uni.reLaunch({ url: '/pages/workbench/workbench' })
              }, 600)
            }).catch(() =>
            {
              uni.showToast({ title: '初始化失败，请重试', icon: 'none' })
            })
          }
          else
          {
            uni.showToast({ title: (result && result.msg) || '账号或密码错误', icon: 'none' })
          }
        })
        .catch((e) =>
        {
          uni.hideLoading()
          this.submitting = false
          console.error('登录失败:', e)
          uni.showToast({ title: '登录失败，请检查网络', icon: 'none' })
        })
    }
  }
}
</script>
