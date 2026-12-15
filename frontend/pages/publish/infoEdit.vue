<style lang="scss" scoped>
.edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.edit-content { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx 180rpx; }
.form-card { overflow: visible; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: #fff; box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
</style>

<template>
  <view class="edit-page">
    <view class="ds-nav">
      <view class="ds-nav-bak" @click="goBack">‹</view>
      <view class="ds-nav-title">{{ pageTitle }}</view>
      <view class="ds-nav-right"></view>
    </view>

    <view class="edit-content">
      <view class="form-card">
        <!-- 字段和选图都交给 cx2-form。数据到齐再挂载，避免控件先按空值初始化。 -->
        <cx2-form
          v-if="formReady"
          ref="form"
          :mode="formMode"
          :major="major"
          :minor="minor"
          :attMap="attMap"
          :fldList="fldList"
          :onUploadComplete="onImageUploaded"
          :onUploadError="onImageUploadError"
          @fld-change="onFieldChange"
          @file-list-change="onFileListChange"
          @photo-deleted="onImageDeleted"
        />
      </view>
    </view>

    <view class="ds-btn-bar">
      <view class="ds-btn primary block" @click="handleSave">保存</view>
    </view>
  </view>
</template>

<script>
import '../../http/SupplyInfo.js'
import { registerFldValues } from '../../utils/CxFldValue.js'

/** 多选标签列：库里存编码，页面要显示中文 */
const TAG_COLS = ['region_tags', 'price_tags']

/** 标签列显示用字典的虚拟表名后缀（只影响本页下拉取值，不落库） */
const TAG_DICT_SUFFIX = '_tag_display'

/**
 * 标签值拆成数组（兼容逗号串、JSON 数组）
 * @param {*} value - 字段值
 * @returns {Array<String>} 编码或文案列表
 */
function splitTagText(value)
{
  if (Array.isArray(value)) return value.map(function (v) { return String(v).trim() }).filter(Boolean)
  const text = String(value === null || value === undefined ? '' : value).trim()
  if (!text) return []
  if (text.charAt(0) === '[')
  {
    try
    {
      const arr = JSON.parse(text)
      if (Array.isArray(arr)) return arr.map(function (v) { return String(v).trim() }).filter(Boolean)
    }
    catch (e)
    {
      return [text]
    }
  }
  return text.split(/[,，、]/).map(function (v) { return v.trim() }).filter(Boolean)
}

/**
 * 空值和字符串 undefined 都当成空白，避免日期框显示 undefined
 * @param {*} value - 表单值
 * @returns {String|*} 可展示的值
 */
function blankFormValue(value)
{
  if (value === undefined || value === null || value === 'undefined' || value === 'null') return ''
  return value
}

/**
 * 选图字段（拍照 32 / 历史图片 61）
 * @param {Object} fld - 字段配置
 * @returns {Boolean} 是否选图
 */
function isPhotoFld(fld)
{
  const dt = Number(fld && fld.disptype)
  return dt === 32 || dt === 61
}

/**
 * 给选图字段补 busType = 列名
 * cx2-fld 渲染选图控件时把 fld.busType 传给 cx-photo，cx-photo 再按它过滤 FileController.fileList，
 * 上传时也把它写进 fileBean.busType（最终落到 cx_media.bustype）。页面回填与保存都按同一口径取文件。
 * 不补的话控件用 '0'、页面用列名，两边对不上：编辑打开看不到已存的图，上传结果也写不回列。
 * @param {Array} fields - 表单字段配置
 */
function markPhotoBusType(fields)
{
  (fields || []).forEach(function (fld)
  {
    if (!isPhotoFld(fld)) return
    fld.busType = fld.colname
  })
}

/**
 * 图片列可能是单值、逗号分隔或 JSON 数组
 * @param {*} value - 字段值
 * @returns {Array<String>} 原始片段，保存时按这些值写回
 */
function imageTokens(value)
{
  if (value === null || value === undefined || value === '') return []
  if (Array.isArray(value)) return value.map(function (v) { return String(v).trim() }).filter(Boolean)
  const text = String(value).trim()
  if (!text) return []
  if (text.charAt(0) === '[')
  {
    try
    {
      const arr = JSON.parse(text)
      if (Array.isArray(arr)) return arr.map(function (v) { return String(v).trim() }).filter(Boolean)
    }
    catch (e)
    {
      return [text]
    }
  }
  return text.split(/[,;|]/).map(function (v) { return v.trim() }).filter(Boolean)
}

/**
 * 图片上传方式交给 zhpub 自己判定，页面不再传 enableWebSocket / wsUploadUrl：
 * FileController.isWsUploadEnabled() 取 cx_syscfg 的 WsUploadSvr（本库为
 * your-server.example.com:18765/zgis/UploadSvr，独立 WebSocket 服务），配置了就走分块上传，
 * 没配置自动回退 HTTP（UploadSvr.uploadToTemp）。
 * ⚠️ 之前页面用 Service.server 拼 '/zgis/WsUploadSvr' 传进来，路径根本不存在
 *    （开发代理指向的 python 服务只有 UploadSvr，没有 WsUploadSvr），上传必然失败。
 */

/**
 * 组件名称：InfoEdit
 * 功能说明：信息发布录入页。表单字段、中文名、必填和可编辑性全部来自对应表的 cx_fld，控件使用 cx2-form。
 * 研发时间：2026/10/26
 * 研发人员：Marvin
 *
 * 参数说明：
 * @prop {String} catKey  - 分类标识
 * @prop {String} rowId   - 记录主键，空表示新增
 * @prop {Array}  fldList - 表单字段
 * @prop {Object} attMap  - 表单值
 *
 * 事件说明：
 * @event loadPage      - 取字段配置，编辑时回填记录
 * @event onFieldChange - 同步表单变化
 * @event handleSave    - 校验并保存
 *
 * 修改时间       人员        说明
 * 2026/10/30    毛健康      编辑数据到齐后再挂载表单，下拉按字典 dbvalue 的字符串回显。
 *                         选图走字段控件（disptype=32），上传启用 WebSocket（cx_syscfg.WsUploadSvr）。
 * 2026/10/30    毛健康      修复选图后新增/编辑保存不了：
 *                         1) 选图字段补 busType=列名，与 cx2-fld 传给 cx-photo 的口径一致
 *                            （原先控件按 '0' 取文件、页面按列名取，两边对不上，图既回显不到也写不回列）；
 *                         2) 保存不再被上传状态拦截：WebSocket 上传失败/未完成时 progress 恒为 0，
 *                            原先直接 return false 会一直停在「图片还在上传」⇒ 记录提交不了；
 *                         3) 上传失败的文件从 fileList 移除，避免卡死状态不解除；
 *                         4) 列值改由「列名 → token 数组」的 imageTokenMap 维护（列里原有的 + 本次上传成功的），
 *                            不再从 FileController.fileList 反推 —— 编辑态上传后 queryMedia 会重载列表、
 *                            只剩媒体行，反推会把封面图写空；删除图片时同步摘掉对应 token；
 *                         5) 上传地址改由 cx_syscfg.WsUploadSvr 决定，不再传页面自拼的
 *                            '/zgis/WsUploadSvr'（该路径不存在，WebSocket 连不上）；
 *                         6) 保存失败提示带上服务端原因，便于定位。
 * 2026/11/19    毛健康      禅道 #79248：页面上方导航与底部各有一个「保存」，只保留底部按钮。
 * 2026/11/19    毛健康      禅道 #79244：区域/价格标签改用页面级中文虚拟字典显示（cx2-fld 多选以 dbvalue 为文案），
 *                         保存前映射回库里的编码，不改底层组件、不改 cx_fldvalue。
 */
export default
{
  name: 'InfoEdit',

  data()
  {
    return {
      catKey: '',
      rowId: '',
      pageTitle: '新增',
      major: 0,
      minor: 0,
      fldList: [],
      attMap: {},
      formReady: false,
      isSubmitting: false,
      // 正在把列里的图播种进选图控件（防止 notifyChange 回调重入）
      seeding: false,
      // 各列当前的图片值（列名 → token 数组）。这是保存时写回业务列的唯一数据源：
      // FileController.fileList 会被 queryMedia 整体替换，不能当作列的真相
      imageTokenMap: {},
      // 标签列的编码 ↔ 中文映射（列名 → { code2cn, cn2code }）
      tagDict: {}
    }
  },

  onLoad(options)
  {
    const opt = options || {}
    this.catKey = opt.key || ''
    this.rowId = opt.id || ''
    const meta = uni.$g.api.getSupplyMeta(this.catKey)
    if (meta)
    {
      const name = meta.publishName
      this.pageTitle = (this.rowId ? '编辑' : '新增') + name
      this.major = meta.major
      this.minor = meta.minor
    }
    this.loadPage()
  },

  computed:
  {
    /**
     * 表单模式：有主键是编辑(5)，否则新增(7)
     * 新增必须是 7，否则 cx2-form 不会按新增模式取字段默认值、也不会走新增的媒体保存
     * @returns {Number} 模式
     */
    formMode()
    {
      return this.rowId ? 5 : 7
    }
  },

  methods:
  {
    /**
     * 准备区域/价格标签的中文展示字典
     * 背景：cx2-fld 的多选用 dbvalue 当复选框文案，直接用库里「编码」字典会显示成 longmen / gt50。
     * 这里把中文作为 dbvalue 注册到页面级虚拟表名下，字段指向该虚拟表，控件即可显示中文；
     * 值在表单里以中文承载，保存前再由 buildTagPayload 映射回编码。不改底层组件，也不改数据库字典。
     * @param {Array} fields - 表单字段配置（会被就地修改 tabname）
     * @returns {Promise<Object>} 列名 → { code2cn, cn2code }
     */
    async prepareTagFields(fields)
    {
      const map = {}
      const list = fields || []
      for (let i = 0; i < list.length; i++)
      {
        const fld = list[i]
        if (!fld || TAG_COLS.indexOf(fld.colname) < 0) continue
        const tab = fld.tabname || fld.colname
        let dict = []
        try
        {
          dict = await uni.cxapp.fldvalue.queryFldValueListAuto({ tabname: tab, colname: fld.colname, order: true })
        }
        catch (e)
        {
          console.error('读取标签字典失败:', tab, fld.colname, e)
          dict = []
        }

        const code2cn = {}
        const cn2code = {}
        const options = []
        ;(dict || []).forEach(function (opt)
        {
          const code = String(opt.dbvalue === undefined || opt.dbvalue === null ? '' : opt.dbvalue).trim()
          if (!code) return
          const text = String(opt.dispc || opt.dbvalue).trim() || code
          if (code2cn[code] !== undefined) return
          code2cn[code] = text
          if (cn2code[text] === undefined) cn2code[text] = code
          options.push({ value: text, text: text, disporder: opt.disporder })
        })
        if (!options.length) continue

        const virtTab = tab + TAG_DICT_SUFFIX
        registerFldValues(virtTab, fld.colname, options)
        fld.tabname = virtTab
        map[fld.colname] = { code2cn: code2cn, cn2code: cn2code }
      }
      return map
    },

    /**
     * 标签列回填：编码 → 中文（控件值必须与虚拟字典的 dbvalue 一致）
     * @param {Object} attMap - 表单值（就地修改）
     */
    applyTagDisplay(attMap)
    {
      const map = attMap || {}
      const tagDict = this.tagDict || {}
      Object.keys(tagDict).forEach(function (col)
      {
        const raw = map[col]
        if (raw === undefined || raw === null || String(raw).trim() === '') return
        const dict = tagDict[col]
        map[col] = splitTagText(raw).map(function (code)
        {
          return dict.code2cn[code] || code
        }).join(',')
      })
    },

    /**
     * 保存前把标签列的中文映射回库里的编码
     * 取不到映射时原样保留，避免历史数据里未登记的编码被写丢。
     * @returns {Object} 可直接提交的表单值（不改 this.attMap）
     */
    buildTagPayload()
    {
      const payload = Object.assign({}, this.attMap || {})
      const tagDict = this.tagDict || {}
      Object.keys(tagDict).forEach(function (col)
      {
        const raw = payload[col]
        if (raw === undefined || raw === null || String(raw).trim() === '') return
        const dict = tagDict[col]
        payload[col] = splitTagText(raw).map(function (text)
        {
          return dict.cn2code[text] || text
        }).join(',')
      })
      return payload
    },

    /**
     * 加载字段配置，编辑态再回填当前行
     * 字段值和字段配置一次性赋好，再把 formReady 置真。cx2-form 在 created 里初始化控件，
     * 若先挂上再补数据，下拉和选图都会按空值定格。
     * @returns {Promise<void>}
     */
    async loadPage()
    {
      if (!this.catKey)
      {
        uni.showToast({ title: '缺少分类参数', icon: 'none' })
        return
      }
      this.formReady = false
      this.imageTokenMap = {}
      this.tagDict = {}
      try
      {
        const fields = await uni.$g.api.getSupplyFields(this.catKey)
        // 选图字段按列名区分：控件、回填、保存三处必须同一个 busType
        markPhotoBusType(fields)
        // 区域/价格标签：底层多选把 dbvalue 当文案显示，改用页面级中文虚拟字典
        this.tagDict = await this.prepareTagFields(fields)
        let row = null
        if (this.rowId)
        {
          row = await uni.$g.api.getSupplyRow(this.catKey, this.rowId)
          if (!row)
          {
            uni.showToast({ title: '记录不存在', icon: 'none' })
          }
        }
        const attMap = uni.$g.api.toSupplyFormValues(row, fields || [])
        // 标签列回填：编码 → 中文（与虚拟字典的 dbvalue 对齐）
        this.applyTagDisplay(attMap)
        // 编辑态把主键带上：选图上传按 attMap.id 关联记录，并在已有主键时立刻入库
        if (row && row.id != null) attMap.id = row.id
        // 列里原有的图先记进 token 表（原样保留，解析不出地址也不丢）
        const tokenMap = {}
        ;(fields || []).forEach(function (fld)
        {
          fld.value = blankFormValue(attMap[fld.colname])
          if (isPhotoFld(fld)) tokenMap[fld.colname] = imageTokens(attMap[fld.colname])
        })
        this.fldList = fields || []
        this.attMap = attMap
        this.imageTokenMap = tokenMap
        this.formReady = true
        this.$nextTick(() => { this.seedImageFiles() })
      }
      catch (e)
      {
        console.error('加载录入表单失败:', e)
        uni.showToast({ title: '表单加载失败', icon: 'none' })
      }
    },

    /**
     * 把列里已有的封面 / 图片 / 附件放进选图控件
     * cx-photo 只显示 FileController.fileList，不读字段值。不播种的话编辑打开是空的。
     * 该方法是幂等的：FileController 构造时会异步 queryMedia 并整体替换 fileList，
     * 播种可能被这次替换冲掉，故 file-list-change 时会再调一次，已存在的（同 token）跳过。
     */
    seedImageFiles()
    {
      const form = this.$refs.form
      const ctl = form && form.fileController
      if (!ctl || this.seeding) return

      this.seeding = true
      try
      {
        const list = ctl.fileList || (ctl.fileList = [])
        const exist = {}
        list.forEach(function (file)
        {
          if (!file) return
          if (file.source) exist[file.source] = 1
          if (file.serverToken) exist[file.serverToken] = 1
        })

        const self = this
        ;(this.fldList || []).forEach(function (fld)
        {
          if (!isPhotoFld(fld)) return
          const busType = fld.busType || fld.colname
          ;(self.imageTokenMap[fld.colname] || []).forEach(function (token)
          {
            if (exist[token]) return
            const urls = uni.$g.api.resolveSupplyImages(token)
            const url = urls && urls[0]
            if (!url) return
            list.push({
              title: fld.namec || fld.colname,
              url: url,
              busType: busType,
              mediaType: 'PIC',
              progress: 1,
              source: token,
              netId: /^\d+$/.test(token) ? Number(token) : 0
            })
            exist[token] = 1
          })
        })

        // notifyChange 会同步回调 onChange → 触发本页的 file-list-change，
        // 必须留在 seeding 保护内，否则「通知 → 再播种 → 再通知」会无限递归
        if (typeof ctl.notifyChange === 'function') ctl.notifyChange()
      }
      finally
      {
        this.seeding = false
      }
    },

    /**
     * FileController 文件列表变化（含 queryMedia 重载、上传进度）
     * queryMedia 会把 fileList 整体换掉，播种的图会跟着丢，这里补播一次（幂等，不会重复）。
     */
    onFileListChange()
    {
      this.seedImageFiles()
    },

    /**
     * 把 token 记进某一列（同一列不重复）
     * @param {String} col - 列名
     * @param {String} token - 库存值（uploadfile 路径 / 媒体 id / 原始值）
     */
    addImageToken(col, token)
    {
      const list = this.imageTokenMap[col]
      if (!list || !token || list.indexOf(token) > -1) return
      list.push(token)
    },

    /**
     * WebSocket 上传完成后，把服务端文件名记在文件对象与该列的 token 表上
     * FileController 只在 WsUploader 成功时调用这个回调。保存时按列写回业务字段。
     * @param {Object} fileBean - 选图控件里的文件
     * @param {Object} ret - 服务端返回的文件对象
     */
    onImageUploaded(fileBean, ret)
    {
      const name = ret && (ret.filename || ret.fileName)
      if (!fileBean || !name) return
      const text = String(name).replace(/\\/g, '')
      const token = /uploadfile:/i.test(text) ? text : ('uploadfile:' + text)
      fileBean.serverToken = token
      fileBean.progress = 1
      this.addImageToken(fileBean.busType, token)
    },

    /**
     * 删除图片：把该列 token 表里的对应值摘掉，保存时才不会又写回去
     * delFile 内部的 notifyChange 会先触发一次播种，可能把刚删的图又播回列表，
     * 故摘完 token 后再从 fileList 里清一次并通知刷新（此时 token 已移除，不会再播回来）。
     * @param {Object} photo - cx-photo 抛出的文件对象
     */
    onImageDeleted(photo)
    {
      if (!photo) return
      const token = photo.serverToken || photo.source || ''
      const tokens = this.imageTokenMap[photo.busType]
      if (tokens && token)
      {
        const index = tokens.indexOf(token)
        if (index > -1) tokens.splice(index, 1)
      }

      const form = this.$refs.form
      const ctl = form && form.fileController
      const files = (ctl && ctl.fileList) || []
      for (let i = files.length - 1; i >= 0; i--)
      {
        const file = files[i]
        if (!file) continue
        const hit = token
          ? (file.source === token || file.serverToken === token)
          : (file.url === photo.url && !file.netId)
        if (hit) files.splice(i, 1)
      }
      if (ctl && typeof ctl.notifyChange === 'function') ctl.notifyChange()
    },

    /**
     * 上传失败：把文件从选图控件里摘掉
     * 失败的文件永远拿不到服务端文件名，留在列表里会让「未就绪」判定一直成立，
     * 表现就是图片一直在传、保存一直被拦。
     * @param {Object} fileBean - 选图控件里的文件
     * @param {Object} error - 错误对象
     */
    onImageUploadError(fileBean, error)
    {
      console.error('图片上传失败:', error)
      // WsUploader 与 FileController 会各回调一次，只处理第一次
      if (!fileBean || fileBean.failed) return
      fileBean.failed = true

      const form = this.$refs.form
      const ctl = form && form.fileController
      const list = (ctl && ctl.fileList) || []
      const index = list.indexOf(fileBean)
      if (index > -1) list.splice(index, 1)
      if (ctl && typeof ctl.notifyChange === 'function') ctl.notifyChange()
      uni.showToast({ title: '图片上传失败，请重试', icon: 'none' })
    },

    /**
     * 文件是否还没拿到可入库的值
     * 有服务端文件名（serverToken）、有原始值（source，编辑态回填的）或已入库（netId）都算就绪
     * @param {Object} file - 选图控件里的文件
     * @returns {Boolean} 是否仍未就绪
     */
    isFilePending(file)
    {
      if (!file || file.failed) return false
      if (file.serverToken || file.source || file.netId) return false
      return !(Number(file.progress) >= 1)
    },

    /**
     * 还没上传完的图片数量
     * @returns {Number} 数量
     */
    countPendingImages()
    {
      const form = this.$refs.form
      const ctl = form && form.fileController
      const list = (ctl && ctl.fileList) || []
      const self = this
      return list.filter(function (file)
      {
        return file && file.mediaType === 'PIC' && self.isFilePending(file)
      }).length
    },

    /**
     * 等图片上传收尾（最多 timeout 毫秒）
     * 选完图立刻点保存时，WebSocket 分块上传还没回结果，直接收集会拿到空值；
     * 但也不能无限等 —— 上传失败或服务端没有 WsUploadSvr 时必须照常保存，
     * 否则会一直停在「图片还在上传」，新增/编辑都提交不了。
     * @param {Number} timeout - 最长等待毫秒数
     * @returns {Promise<Number>} 仍未就绪的图片数
     */
    async waitImageUploads(timeout)
    {
      const deadline = Date.now() + (timeout || 3000)
      let pending = this.countPendingImages()
      while (pending > 0 && Date.now() < deadline)
      {
        await new Promise(function (resolve) { setTimeout(resolve, 200) })
        pending = this.countPendingImages()
      }
      return pending
    },

    /**
     * 按列把图片值写回 attMap
     * 值来自 imageTokenMap（列里原有的 + 本次上传成功的），不再从 fileList 反推 ——
     * 编辑态上传后 FileController 会 queryMedia 重载，列表里只剩媒体行，反推会把列写空。
     * 顺手把列表里带服务端文件名、但回调没赶上（HTTP 上传分支）的图补记进去。
     */
    syncImageCols()
    {
      const form = this.$refs.form
      const ctl = form && form.fileController
      const list = (ctl && ctl.fileList) || []
      const self = this

      list.forEach(function (file)
      {
        if (!file) return
        const token = file.serverToken || ''
        if (token) self.addImageToken(file.busType, token)
      })

      ;(this.fldList || []).forEach(function (fld)
      {
        if (!isPhotoFld(fld)) return
        self.attMap[fld.colname] = (self.imageTokenMap[fld.colname] || []).join(',')
      })
    },

    /**
     * 同步 cx2-form 字段变化
     * @param {Object} attMap - 表单数据
     */
    onFieldChange(attMap)
    {
      const src = attMap || {}
      Object.keys(src).forEach(function (key)
      {
        const value = src[key]
        if (value === undefined || value === null || value === 'undefined')
        {
          this.attMap[key] = ''
          return
        }
        this.attMap[key] = value
      }, this)
    },

    /**
     * 校验并保存，成功后通知列表刷新并返回
     * 保存不再依赖上传状态：先等图片上传收尾（最多 3 秒），仍未完成的图跳过、其余内容照常入库，
     * 避免 WebSocket 上传失败时把整笔记录卡住。
     * @returns {Promise<void>}
     */
    async handleSave()
    {
      if (this.isSubmitting) return
      this.isSubmitting = true

      try
      {
        const pending = await this.waitImageUploads(3000)
        this.syncImageCols()
        // 标签列在表单里是中文，提交前换回库里编码
        const payload = this.buildTagPayload()
        if (!uni.$g.api.validateSupply(payload, this.fldList))
        {
          this.isSubmitting = false
          return
        }

        const saved = await uni.$g.api.saveSupply(this.catKey, this.rowId, payload, this.fldList)
        // 新增时图片/附件先落在 FileController 的待上传列表里（此时还没有主键），
        // 保存拿到主键后调 cx2-form 自己的提交后处理补存到媒体表
        const newId = this.rowId || (saved && saved.id)
        const form = this.$refs.form
        if (!this.rowId && newId && form && typeof form.afterCommit === 'function')
        {
          try
          {
            await form.afterCommit({ id: newId })
          }
          catch (e)
          {
            console.error('图片/附件补存失败:', e)
          }
        }
        uni.showToast({
          title: pending > 0 ? '已保存，有图片未上传完成' : '已保存',
          icon: 'none',
          duration: pending > 0 ? 2000 : 1500
        })
        uni.$emit('refresh-publish-list', this.catKey)
        setTimeout(function () { uni.navigateBack() }, 400)
      }
      catch (e)
      {
        console.error('保存信息失败:', e)
        this.isSubmitting = false
        const reason = (e && (e.message || e.errmsg || e.errinfo || e.msg || e.errcode)) || ''
        uni.showToast({
          title: reason ? ('保存失败：' + reason) : '保存失败，请重试',
          icon: 'none',
          duration: 2500
        })
      }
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
