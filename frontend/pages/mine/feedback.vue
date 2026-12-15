<style lang="scss" scoped>
.feedback-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #fdfdfe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.submit-btn { display: flex; align-items: center; justify-content: center; height: 88rpx; background: linear-gradient(135deg, #4e8cf0 0%, #1e72de 100%); font-size: 30rpx; font-weight: 500; color: #ffffff; box-shadow: 0 6rpx 18rpx rgba(30, 114, 222, 0.28); border-radius: 999rpx; }
.submit-btn:active { opacity: 0.9; }
.submit-btn.is-disabled { background: #b8c7dd; box-shadow: none; }
.fb-item { padding: 26rpx 28rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.fb-item + .fb-item { margin-top: 20rpx; }
.fb-head { display: flex; align-items: flex-start; gap: 16rpx; }
.fb-title { flex: 1; min-width: 0; font-size: 30rpx; font-weight: 600; line-height: 1.5; color: #262626; word-break: break-all; }
.fb-meta { margin-top: 10rpx; font-size: 24rpx; line-height: 1.5; color: #a0a7b3; }
.fb-body { display: -webkit-box; overflow: hidden; margin-top: 14rpx; font-size: 27rpx; line-height: 1.7; color: #595959; word-break: break-all; -webkit-box-orient: vertical; -webkit-line-clamp: 3; }
.fb-reply { padding: 16rpx 20rpx; border-left: 6rpx solid #1e72de; margin-top: 18rpx; background: #f2f7ff; border-radius: 12rpx; }
.fb-reply .r-label { display: block; font-size: 24rpx; font-weight: 600; line-height: 1.5; color: #1e72de; }
.fb-reply .r-text { display: block; margin-top: 6rpx; font-size: 26rpx; line-height: 1.7; color: #3a4252; word-break: break-all; }
.fb-reply .r-time { display: block; margin-top: 6rpx; font-size: 22rpx; color: #9aa6b8; }
</style>

<template>
  <view class="feedback-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">意见反馈</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <!-- 提交反馈表单（字段来自 cx_fld：标题 / 问题 / 联系方式） -->
      <view class="ds-grp-title">提交反馈</view>
      <view class="form-card">
        <cx2-form
          :mode="7"
          :attMap="attMap"
          :fldList="fldList"
          :hintTextMap="hintTextMap"
          @fld-change="onFieldChange"
        />
      </view>

      <view
        class="submit-btn"
        :class="{ 'is-disabled': isSubmitting }"
        @click="handleSubmit"
      >
        <text>{{ isSubmitting ? '提交中…' : '提交反馈' }}</text>
      </view>

      <!-- 我的反馈 -->
      <view class="ds-grp-title">我的反馈</view>
      <block v-if="list.length">
        <view
          class="fb-item"
          :key="it.id"
          v-for="it in list"
        >
          <view class="fb-head">
            <text class="fb-title">{{ it.title }}</text>
            <text class="ds-tag" :class="it.stateTag">{{ it.stateText }}</text>
          </view>
          <view class="fb-meta">{{ it.rqText }}<text v-if="it.contact"> · {{ it.contact }}</text></view>
          <view class="fb-body">{{ it.content }}</view>
          <view class="fb-reply" v-if="it.solution">
            <text class="r-label">平台回复</text>
            <text class="r-text">{{ it.solution }}</text>
            <text class="r-time" v-if="it.replyName || it.replyText">{{ it.replyName }}<text v-if="it.replyName && it.replyText"> · </text>{{ it.replyText }}</text>
          </view>
        </view>
      </block>
      <view class="ds-empty" v-else>
        <view class="e-ico"><text>💬</text></view>
        <text class="e-txt">{{ loading ? '加载中…' : '暂无反馈记录' }}</text>
        <text class="e-sub">{{ loading ? '正在查询' : '提交后可在本页查看处理进度与回复' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：MineFeedback
 * 功能说明：意见反馈页。表单提交到真实实体 cx_feedback（99/24），并展示「我的反馈」及后台回复。
 *   - 表单字段：标题 title / 问题 content / 联系方式 contact（cx_fld 驱动，用户只填这三列）
 *   - 提交时由接口层补齐 userid / username（登录态）、rq（当天）、state=0、replyid=0
 *   - 我的反馈：按 userid 查（无 ID 退回 username），按提交日期倒序；状态 0 已提交 / 1 已关闭，
 *     有 solution 时展示「平台回复」块（含回复人与回复日期）
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {Array}  fldList  - 表单字段配置（来自 cx_fld，keep 顺序：标题/问题/联系方式）
 * @prop {Object} attMap   - 表单数据对象（键为数据库真实列）
 * @prop {Array}  list     - 我的反馈列表
 * @prop {Boolean} loading - 是否正在加载历史记录
 *
 * 事件说明：
 * @event onLoad        - 页面加载：取字段配置 + 我的反馈
 * @event onFieldChange - 同步 cx2-form 字段变化到本地
 * @event handleSubmit  - 校验并提交反馈，成功后清空表单并刷新列表
 * @event loadList      - 重新查询我的反馈
 * @event handleBack    - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/20     毛健康      初始创建（原「意见反馈」菜单指向不存在的页面，点击只提示功能建设中）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */
import '../../http/MineFeedback.js'
import { buildAttMap } from '../../utils/DbFields.js'

export default
{
  name: 'MineFeedback',

  data()
  {
    return {
      fldList: [],
      attMap: {},
      list: [],
      loading: true,
      isSubmitting: false,
      hintTextMap:
      {
        title: '一句话概括问题，如「水质录入页面无法保存」',
        content: '请描述遇到的问题、涉及的功能与期望结果，便于我们定位处理',
        contact: '手机号或邮箱，便于回复您'
      }
    }
  },

  onLoad()
  {
    this.loadPage()
  },

  methods:
  {
    /**
     * 加载字段配置与我的反馈
     * @returns {Promise<void>}
     */
    async loadPage()
    {
      try
      {
        this.fldList = await uni.$g.api.getMineFeedbackFields()
        this.attMap = buildAttMap(this.fldList)
      }
      catch (e)
      {
        console.error('加载反馈表单失败:', e)
      }
      await this.loadList()
    },

    /**
     * 查询我的反馈
     * @returns {Promise<void>}
     */
    async loadList()
    {
      this.loading = true
      try
      {
        this.list = await uni.$g.api.getMineFeedbacks()
      }
      catch (e)
      {
        console.error('加载我的反馈失败:', e)
        this.list = []
      }
      this.loading = false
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
     * 提交反馈：校验 → 落库 → 清空表单 → 刷新列表
     * @returns {Promise<void>}
     */
    async handleSubmit()
    {
      if (this.isSubmitting)
      {
        return
      }
      this.isSubmitting = true
      let success = false
      try
      {
        await uni.$g.api.addMineFeedback(this.attMap, this.fldList)
        success = true
      }
      catch (e)
      {
        console.error('提交反馈失败:', e)
      }
      this.isSubmitting = false

      if (success)
      {
        uni.showToast({ title: '提交成功，感谢反馈', icon: 'none' })
        // 清空表单（重建空表单，键与字段配置一致）
        this.attMap = buildAttMap(this.fldList)
        await this.loadList()
      }
      else
      {
        uni.showToast({ title: '提交失败，请重试', icon: 'none' })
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
