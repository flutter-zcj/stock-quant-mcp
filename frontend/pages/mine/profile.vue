<style lang="scss" scoped>
.profile-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 180rpx; }
.user-head { display: flex; align-items: center; padding: 32rpx 28rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #ffffff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.u-avatar { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 112rpx; height: 112rpx; border: 4rpx solid #ffffff; background: linear-gradient(135deg, #53a1ff 0%, #0e5bb8 100%); font-size: 48rpx; font-weight: 600; color: #ffffff; box-shadow: 0 4rpx 12rpx rgba(14, 91, 184, 0.22); border-radius: 50%; }
.u-main { flex: 1; min-width: 0; margin-left: 24rpx; }
.u-name { font-size: 34rpx; font-weight: 600; line-height: 1.4; color: #262626; }
.u-sub { margin-top: 8rpx; font-size: 26rpx; line-height: 1.5; color: #8c8c8c; }
.u-no { margin-top: 6rpx; font-size: 24rpx; line-height: 1.5; color: #b0b7c3; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.tip-text { padding: 0 8rpx; font-size: 24rpx; line-height: 1.7; color: #a0a7b3; }
</style>

<template>
  <view class="profile-page">
    <!-- 顶部蓝渐变导航：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">个人资料</view>
      <view class="ds-nav-right" @click="handleSave">保存</view>
    </view>

    <view class="content-wrapper">
      <!-- 用户概览 -->
      <view class="user-head">
        <view class="u-avatar">
          <text>{{ avatarText }}</text>
        </view>
        <view class="u-main">
          <view class="u-name">{{ user.name || '未登录' }}</view>
          <view class="u-sub">{{ depText }}</view>
          <view class="u-no" v-if="user.no">帐号：{{ user.no }}</view>
        </view>
      </view>

      <!-- 基本信息表单（字段全部来自 cx_fld：帐号/姓名只读，手机/邮箱/紧急联系人可改） -->
      <view class="ds-grp-title">基本信息</view>
      <view class="form-card">
        <cx2-form
          :mode="5"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
      </view>

      <view class="tip-text">
        手机号与邮箱用于接收平台通知与找回密码；帐号、姓名及所属机构由管理员维护，如需变更请联系平台。
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">
        <text>保存修改</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：MineProfile
 * 功能说明：个人资料页。展示当前登录用户（真实实体 cx_user 99/13）并允许修改联系方式。
 *   - 顶部概览：姓名首字头像 + 姓名 + 「机构 · 职位」+ 帐号
 *   - 基本信息表单：字段集合/中文名/顺序/必填/可编辑性全部由 cx_fld 驱动
 *     （帐号 no、姓名 name 库中不可编辑 ⇒ 置灰只读；EMail、手机号码、紧急联系人、紧急联系电话可改）
 *   - 保存：只提交「库配置可编辑」的列，成功后同步刷新概览与登录态缓存
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Object} user    - 用户行（cx_user 原样，含 id/no/name/email/cell/jjlxr/jjlxdh）
 * @prop {Object} dep     - 部门记录（cx_userdep：organname 机构 / position 职位）
 * @prop {Array}  fldList - 表单字段配置（来自 cx_fld）
 * @prop {Object} attMap  - 表单数据对象（键为数据库真实列）
 *
 * 事件说明：
 * @event onLoad        - 页面加载：取字段配置 + 用户资料并回填
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSave    - 校验并保存个人资料
 * @event handleBack    - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/20     毛健康      初始创建（原「个人资料」菜单指向不存在的页面，点击只提示功能建设中）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
import '../../http/MineProfile.js'
import { buildAttMap, toFormValues } from '../../utils/DbFields.js'

export default
{
  name: 'MineProfile',

  data()
  {
    return {
      // cx_user 行（原样保留，便于取 id / no / name）
      user: {},
      // cx_userdep 行（机构 / 职位，只读）
      dep: null,
      fldList: [],
      attMap: {},
      hintTextMap:
      {
        cell: '用于接收平台通知与找回密码',
        email: '选填，用于接收邮件通知',
        jjlxr: '选填，紧急情况联系人',
        jjlxdh: '选填，紧急情况联系电话'
      },
      isSubmitting: false
    }
  },

  computed:
  {
    /**
     * 头像文字：姓名首字（无姓名时用「蚝」兜底）
     * @returns {String} 头像文字
     */
    avatarText()
    {
      const n = (this.user && this.user.name) ? String(this.user.name).trim() : ''
      return n ? n.slice(0, 1) : '蚝'
    },

    /**
     * 机构 · 职位（为空时给出提示文案）
     * @returns {String} 概览副标题
     */
    depText()
    {
      const d = this.dep || {}
      const parts = [d.organname, d.position].filter((s) => !!s)
      return parts.length ? parts.join(' · ') : '暂未归属机构'
    }
  },

  onLoad()
  {
    this.loadPage()
  },

  methods:
  {
    /**
     * 加载字段配置与用户资料
     * 字段来自 cx_fld，值来自 cx_user（查询失败时接口层回退登录态字段）
     * @returns {Promise<void>}
     */
    async loadPage()
    {
      try
      {
        const fields = await uni.$g.api.getMineProfileFields()
        const res = await uni.$g.api.getMineProfile()
        this.user = (res && res.row) || {}
        this.dep = (res && res.dep) || null
        // 字段配置与表单值一次性赋值：cx2-form 对 attMap 是浅监听，分两次赋值会丢掉第一次的值
        this.fldList = fields
        this.attMap = Object.assign(buildAttMap(fields), toFormValues(this.user, fields))
      }
      catch (e)
      {
        console.error('加载个人资料失败:', e)
        uni.showToast({ title: '资料加载失败', icon: 'none' })
      }
    },

    /**
     * 同步 cx2-form 字段变化到本地
     * @param {Object} attMap - cx2-form 返回的表单数据
     */
    onFieldChange(attMap)
    {
      Object.assign(this.attMap, attMap)
    },

    /**
     * 校验并保存个人资料
     * @returns {Promise<void>}
     */
    async handleSave()
    {
      if (this.isSubmitting)
      {
        return
      }
      if (!uni.$g.api.validateMineProfile(this.attMap, this.fldList))
      {
        return
      }
      if (this.user.id === null || this.user.id === undefined)
      {
        uni.showToast({ title: '未获取到登录用户', icon: 'none' })
        return
      }

      this.isSubmitting = true
      let success = false
      try
      {
        await uni.$g.api.updateMineProfile(this.user.id, this.attMap, this.fldList)
        success = true
      }
      catch (e)
      {
        console.error('保存个人资料失败:', e)
      }
      this.isSubmitting = false

      if (success)
      {
        // 本地概览与登录态同步，避免返回个人中心仍显示旧手机号
        this.user = Object.assign({}, this.user, this.attMap)
        this.syncLoginUser()
        uni.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 800)
      }
      else
      {
        uni.showToast({ title: '保存失败，请重试', icon: 'none' })
      }
    },

    /**
     * 把改后的联系方式同步回登录态缓存（uni.cxapp.UserMethod），
     * 让个人中心等页面无需重新登录即可看到新值
     * 只合并「库配置可编辑」的列，避免只读列（帐号/姓名）被空值覆盖
     */
    syncLoginUser()
    {
      try
      {
        const mgr = uni.cxapp && uni.cxapp.UserMethod
        if (!mgr || typeof mgr.getUser !== 'function' || typeof mgr.setUser !== 'function')
        {
          return
        }
        const u = mgr.getUser() || {}
        if (!u || u.id == null)
        {
          return
        }
        const patch = {}
        ;(this.fldList || []).forEach((fld) =>
        {
          if (Number(fld.editable) === 1 && this.attMap[fld.colname] !== undefined)
          {
            patch[fld.colname] = this.attMap[fld.colname]
          }
        })
        mgr.setUser(Object.assign({}, u, patch))
      }
      catch (e)
      {
        console.error('同步登录态用户信息失败:', e)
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
