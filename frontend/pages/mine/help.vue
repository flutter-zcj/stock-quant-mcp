<style lang="scss" scoped>
.help-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 60rpx; }
.help-search { display: flex; align-items: center; gap: 12rpx; height: 80rpx; padding: 0 24rpx; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 8rpx rgba(10, 32, 81, 0.04); border-radius: 999rpx; }
.help-search .s-icon { flex-shrink: 0; width: 32rpx; height: 32rpx; }
.help-search .s-input { flex: 1; min-width: 0; height: 80rpx; font-size: 27rpx; color: #262626; }
.cat-block { display: flex; flex-direction: column; gap: 0; }
.faq-card { overflow: hidden; border: 1rpx solid #e9eef5; background: #ffffff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.faq-item + .faq-item { border-top: 1rpx solid #f0f3f8; }
.faq-q { display: flex; align-items: center; gap: 16rpx; padding: 28rpx 28rpx; }
.faq-q:active { background: #f7fafe; }
.q-mark { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 40rpx; height: 40rpx; background: #e8f2ff; font-size: 24rpx; font-weight: 700; color: #1e72de; border-radius: 8rpx; }
.q-text { flex: 1; min-width: 0; font-size: 28rpx; font-weight: 500; line-height: 1.6; color: #262626; }
.q-arrow { display: flex; flex-shrink: 0; align-items: center; justify-content: center; width: 28rpx; height: 28rpx; font-size: 30rpx; color: #b0b7c3; transition: transform 0.2s ease-out; }
.q-arrow.is-open { color: #1e72de; transform: rotate(90deg); }
.faq-a { padding: 0 28rpx 26rpx 84rpx; font-size: 26rpx; line-height: 1.85; color: #595959; word-break: break-all; }
.faq-a .a-line { display: block; }
.no-result { padding: 60rpx 0; font-size: 26rpx; color: #b0b7c3; text-align: center; }
.contact-card { padding: 28rpx; border: 1rpx solid #e9eef5; margin-top: 8rpx; background: linear-gradient(180deg, #ffffff, #f7fafe); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04); border-radius: 18rpx; }
.contact-title { font-size: 28rpx; font-weight: 600; color: #262626; }
.contact-line { display: block; margin-top: 12rpx; font-size: 26rpx; line-height: 1.7; color: #595959; }
</style>

<template>
  <view class="help-page">
    <!-- 顶部蓝渐变导航 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="handleBack">‹</view>
      <view class="ds-nav-title">用户帮助</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="content-wrapper">
      <!-- 关键字过滤（本地过滤，不请求接口） -->
      <view class="help-search">
        <image
          class="s-icon"
          :src="ICON_SEARCH"
          mode="aspectFit"
        />
        <input
          class="s-input"
          v-model="keyword"
          placeholder="输入关键字查找问题"
          confirm-type="search"
        />
      </view>

      <!-- 分类 FAQ -->
      <view
        class="cat-block"
        :key="ci"
        v-for="(cat, ci) in filteredCats"
      >
        <view class="ds-grp-title">{{ cat.name }}</view>
        <view class="faq-card">
          <view
            class="faq-item"
            :key="ii"
            v-for="(it, ii) in cat.list"
          >
            <view class="faq-q" @click="toggle(ci, ii)">
              <text class="q-mark">Q</text>
              <text class="q-text">{{ it.q }}</text>
              <view class="q-arrow" :class="{ 'is-open': isOpen(ci, ii) }">
                <text>›</text>
              </view>
            </view>
            <view class="faq-a" v-if="isOpen(ci, ii)">
              <text
                class="a-line"
                :key="pi"
                v-for="(p, pi) in it.a"
              >{{ p }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="no-result" v-if="!filteredCats.length">
        <text>没有匹配的问题，换个关键字试试，或直接提交「意见反馈」</text>
      </view>

      <!-- 联系方式（静态文案） -->
      <view class="contact-card">
        <view class="contact-title">仍未解决？</view>
        <text class="contact-line">· 在「个人中心 → 意见反馈」提交问题，平台会在处理后在「我的反馈」中回复</text>
        <text class="contact-line">· 服务时间：工作日 08:30 - 18:00</text>
        <text class="contact-line">· 技术支持：钦州市大蚝产业基础信息平台运营中心</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：MineHelp
 * 功能说明：用户帮助页。**内容为前端静态文案（写死在 HELP_DATA 里，不入库、不需要建表）**，
 *   按业务模块分组做手风琴展示，支持关键字本地过滤（标题与答案同时匹配），
 *   底部给出反馈入口与联系方式提示。
 * 研发时间：2026/10/20
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String} keyword - 搜索关键字（本地过滤）
 * @prop {Array}  openKeys - 已展开项的键（分类下标-问题下标）
 *
 * 事件说明：
 * @event toggle     - 展开/收起某条问答
 * @event isOpen     - 判断某条问答是否展开
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 *
 * 修改时间       人员        说明
 * 2026/10/20     毛健康      初始创建（原「用户帮助」菜单指向不存在的页面，点击只提示功能建设中）
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

/** 搜索图标（内联 SVG data URI） */
const ICON_SEARCH = 'data:image/svg+xml;charset=utf-8,'
  + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#b0b7c3" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>')

/**
 * 帮助内容（前端写死，按业务模块分组）
 * 如需调整文案，直接改这里即可，不涉及数据库
 */
const HELP_DATA =
[
  {
    name: '账号与登录',
    list:
    [
      {
        q: '忘记密码怎么办？',
        a: ['进入「个人中心 → 重置密码」，输入当前密码与新密码即可修改。', '如果当前密码也忘记了，请联系平台管理员在后台重置，重置后用新密码登录。']
      },
      {
        q: '登录时提示账号或密码错误',
        a: ['请确认手机号/账号与密码是否输入正确（注意大小写与空格）。', '连续多次失败后请稍等几分钟再试；仍无法登录请联系管理员核对账号状态。']
      },
      {
        q: '如何修改手机号、邮箱？',
        a: ['进入「个人中心 → 个人资料」，手机号码、EMail、紧急联系人均可自行修改并保存。', '帐号与姓名由管理员维护，如需变更请联系平台。']
      }
    ]
  },
  {
    name: '养殖生产',
    list:
    [
      {
        q: '养殖场规模与设施怎么维护？',
        a: ['在「工作台 → 养殖场规模管理」维护浮筏、吊养、滩涂等各类面积与数量；', '在「养殖设施管理」登记设施编号、类型、规格与使用状态，新建设施需选择所属养殖场。']
      },
      {
        q: '种苗投放后设施状态为什么变了？',
        a: ['种苗投放时会占用所选设施，设施使用状态自动置为「使用中」并记录当前批次；', '批次结束（采收或转场）后释放设施，状态回到「空闲」。']
      },
      {
        q: '水质、生长、用药记录在哪里填？',
        a: ['进入对应批次详情后，在「水质监测」「生长监测」「用药记录」中按次录入，', '记录会归集到该批次的生长档案，用于追溯与统计分析。']
      }
    ]
  },
  {
    name: '加工与物流',
    list:
    [
      {
        q: '加工批次与环节记录怎么用？',
        a: ['先建加工批次（关联原料批次），再在批次详情里按清洗、开壳、净化、冷冻等环节逐条登记；', '每个环节的完成情况会汇总到加工台账，便于查看批次进度。']
      },
      {
        q: '运输任务如何做位置打卡？',
        a: ['在「司机任务」中打开任务，按点位依次「到达打卡」「出发打卡」，系统会记录时间与位置；', '需要交接时填写交接单并由双方签名，签名齐全后任务才可完成。']
      },
      {
        q: '打卡时提示提交失败？',
        a: ['请确认已允许小程序获取位置权限，并在有网络的环境下提交；', '若仍失败，请记录任务编号后通过「意见反馈」提交，便于我们排查。']
      }
    ]
  },
  {
    name: '公共信息',
    list:
    [
      {
        q: '新闻、公告的阅读次数是怎么统计的？',
        a: ['每次打开一条新闻、公告、海域挂牌或养殖标准的详情，阅读（浏览）次数自动 +1，', '并在详情页展示最新数值，与平台网站口径一致。']
      },
      {
        q: '未读红点如何消除？',
        a: ['点击查看某条信息即标记为已读；也可在「公共信息」页右上角点「全部已读」一次性清除当前分类的未读。']
      },
      {
        q: '为什么有的分类没有内容？',
        a: ['分类与数据均来自平台后台发布：仅「已发布」状态的信息会展示在移动端，', '如长期为空请联系管理员确认发布状态。']
      }
    ]
  }
]

export default
{
  name: 'MineHelp',

  data()
  {
    return {
      keyword: '',
      // 已展开项：键为「分类下标-问题下标」
      openKeys: [],
      ICON_SEARCH: ICON_SEARCH
    }
  },

  computed:
  {
    /**
     * 按关键字过滤后的帮助内容（问题或答案命中即保留）
     * @returns {Array} 过滤后的分类数组
     */
    filteredCats()
    {
      const kw = (this.keyword || '').trim().toLowerCase()
      if (!kw)
      {
        return HELP_DATA
      }
      return HELP_DATA
        .map((cat) =>
        {
          const list = cat.list.filter((it) =>
          {
            const text = (it.q + ' ' + (it.a || []).join(' ')).toLowerCase()
            return text.indexOf(kw) > -1
          })
          return { name: cat.name, list: list }
        })
        .filter((cat) => cat.list.length > 0)
    }
  },

  watch:
  {
    /**
     * 关键字变化时收起已展开项：过滤后分类下标会变，沿用旧下标会展开错条目
     */
    keyword()
    {
      this.openKeys = []
    }
  },

  methods:
  {
    /**
     * 判断某条问答是否展开
     * @param {Number} ci - 分类下标
     * @param {Number} ii - 问题下标
     * @returns {Boolean} 是否展开
     */
    isOpen(ci, ii)
    {
      return this.openKeys.indexOf(ci + '-' + ii) > -1
    },

    /**
     * 展开/收起某条问答（同一时间只展开一条，避免页面过长）
     * @param {Number} ci - 分类下标
     * @param {Number} ii - 问题下标
     */
    toggle(ci, ii)
    {
      const key = ci + '-' + ii
      this.openKeys = this.isOpen(ci, ii) ? [] : [key]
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
