<style lang="scss" scoped>
.checkin-edit-page { position: relative; display: flex; flex-direction: column; width: 100%; min-height: 100vh; background: #f5f5f5; }
.content-wrapper { display: flex; flex: 1; flex-direction: column; gap: 24rpx; padding: 24rpx 32rpx; padding-bottom: 200rpx; }
.form-card { overflow: hidden; padding: 8rpx 8rpx 8rpx 16rpx; border: 1rpx solid #e9eef5; background: linear-gradient(180deg, #fff, #FDFDFE); box-shadow: 0 2rpx 4rpx rgba(10, 32, 81, 0.04), 0 6rpx 20rpx rgba(10, 32, 81, 0.05); border-radius: 18rpx; }
.form-card.no-pad { padding: 0; }
.ro-row { display: flex; align-items: center; min-height: 88rpx; padding: 0 16rpx 0 24rpx; font-size: 28rpx; }
.ro-row .ro-k { flex-shrink: 0; width: 176rpx; color: #8c8c8c; }
.ro-row .ro-v { flex: 1; font-weight: 600; color: #262626; text-align: right; word-break: break-all; }
.ro-row .ro-v.mono { font-family: monospace; letter-spacing: 1rpx; }
.ro-row .ro-v.plain { font-weight: 400; }
.ro-row + .ro-row { border-top: 1rpx solid #F3F5F9; }
.st-chips { display: flex; flex-wrap: wrap; gap: 12rpx; padding: 8rpx 24rpx 20rpx; }
.st-chip { display: flex; align-items: center; gap: 8rpx; padding: 8rpx 18rpx; border: 1rpx solid #e9eef5; background: #fafbfc; font-size: 23rpx; color: #8c8c8c; border-radius: 999rpx; }
.st-chip .t { font-family: monospace; }
.st-chip.done { border-color: #b7eb8f; background: #f6ffed; color: #237804; }
.st-chip.cur { border-color: #91d5ff; background: #e6f7ff; font-weight: 600; color: #1890ff; }
.st-bar { display: flex; align-items: center; gap: 16rpx; padding: 4rpx 24rpx 20rpx; }
.st-bar .bar { flex: 1; overflow: hidden; height: 12rpx; background: #eef1f6; border-radius: 6rpx; }
.st-bar .bar-in { height: 100%; background: linear-gradient(90deg, #4e8cf0, #1058c2); border-radius: 6rpx; }
.st-bar .pct { flex-shrink: 0; font-size: 23rpx; font-weight: 600; color: #1890ff; }
.gps-row { display: flex; align-items: center; gap: 16rpx; min-height: 96rpx; padding: 12rpx 16rpx 12rpx 24rpx; }
.gps-row .gps-main { flex: 1; min-width: 0; }
.gps-row .gps-k { font-size: 28rpx; color: #8c8c8c; }
.gps-row .gps-v { margin-top: 6rpx; font-family: monospace; font-size: 27rpx; color: #262626; word-break: break-all; }
.gps-row .gps-v.plain { font-family: inherit; }
.gps-row .gps-v.empty { font-family: inherit; color: #c0c4cc; }
.gps-row .gps-btn { flex-shrink: 0; padding: 12rpx 24rpx; border: 1rpx solid #d9e6fb; background: #e6f7ff; font-size: 25rpx; font-weight: 600; color: #1890ff; border-radius: 999rpx; }
.gps-row .gps-btn:active { opacity: 0.7; }
.gps-tip { display: flex; align-items: flex-start; gap: 8rpx; padding: 0 24rpx 16rpx; font-size: 24rpx; line-height: 1.5; color: #d46b08; }
.gps-tip .gt-ico { flex-shrink: 0; }
.no-doc { display: flex; align-items: flex-start; padding: 20rpx 24rpx; border: 1rpx solid rgba(245, 34, 45, 0.16); background: rgba(245, 34, 45, 0.06); font-size: 25rpx; line-height: 1.6; color: #b33a3a; border-radius: 14rpx; }
.no-doc .nd-ico { margin-right: 10rpx; }
.no-doc.info { border-color: rgba(63, 130, 255, 0.16); background: rgba(63, 130, 255, 0.06); color: #2f66c9; }
.warn-line { display: flex; align-items: flex-start; padding: 20rpx 24rpx; border: 1rpx solid rgba(63, 130, 255, 0.16); background: rgba(63, 130, 255, 0.08); font-size: 24rpx; line-height: 1.6; color: #2f66c9; border-radius: 14rpx; }
.warn-line .wl-ico { margin-right: 10rpx; font-size: 26rpx; }
.ds-btn.disabled { opacity: 0.45; }
</style>

<template>
  <view class="checkin-edit-page">
    <!-- 🚀 顶部蓝渐变导航栏：返回 + 标题 + 保存 -->
    <view class="ds-nav">
      <view class="ds-nav-bak" @tap="handleBack">‹</view>
      <text class="ds-nav-title">位置打卡</text>
      <view class="ds-nav-right" @tap="handleSave">保存</view>
    </view>

    <view class="content-wrapper">
      <!-- 任务信息（只读，来自运输任务实体 log_transport_task） -->
      <view class="ds-grp-title">任务信息</view>
      <view class="ds-card form-card no-pad">
        <view class="ro-row">
          <text class="ro-k">任务编号</text>
          <text class="ro-v mono">{{ taskNo || '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">车牌 / 司机</text>
          <text class="ro-v">{{ task ? ((task.plateNo || '—') + ' / ' + (task.driverName || '—')) : '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">路线名称</text>
          <text class="ro-v">{{ (task && task.routeName) || '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">预计到达</text>
          <text class="ro-v mono">{{ (task && task.eta) || '—' }}</text>
        </view>
      </view>

      <!-- 打卡进度：本站在整条线路中的位置、本次应打的卡、本节点各阶段打卡情况 -->
      <view class="ds-grp-title">打卡进度</view>

      <view class="no-doc" v-if="!loading && !step">
        <text class="nd-ico">⚠️</text>
        <text>未查询到该任务的行程节点，无法打卡，请联系调度处理。</text>
      </view>

      <view class="ds-card form-card no-pad" v-if="step">
        <view class="ro-row">
          <text class="ro-k">打卡节点</text>
          <text class="ro-v">{{ step.node.nodeName || '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">站点</text>
          <text class="ro-v plain">第 {{ step.nodeIndex }} 站 · 共 {{ step.nodeCount }} 站（节点顺序 {{ step.seq }}）</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">节点性质</text>
          <text class="ro-v plain">{{ nodeTypeText }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">本次打卡</text>
          <text class="ro-v">
            <text class="ds-tag" :class="step.done ? 'green' : 'blue'">{{ step.done ? '已完成' : step.phase }}</text>
          </text>
        </view>
        <!-- 本节点各阶段（一站两次打卡；首站只出发、末站只到达） -->
        <view class="st-chips">
          <view
            class="st-chip"
            :class="c.done ? 'done' : (c.phase === step.phase && !step.done ? 'cur' : '')"
            :key="c.phase"
            v-for="c in step.nodeSteps"
          >
            <text>{{ c.phase }}</text>
            <text class="t">{{ c.done ? c.time : '待打卡' }}</text>
          </view>
        </view>
        <!-- 整体打卡进度 -->
        <view class="st-bar">
          <view class="bar"><view class="bar-in" :style="{ width: step.progress + '%' }"></view></view>
          <text class="pct">{{ step.doneSteps }}/{{ step.totalSteps }} · {{ step.progress }}%</text>
        </view>
      </view>

      <view class="no-doc info" v-if="step && step.done">
        <text class="nd-ico">✅</text>
        <text>该任务各节点的打卡均已完成，任务已收口，无需再次打卡。</text>
      </view>

      <!-- 装卸货交接单（只读单头 + 属性表单） -->
      <view class="ds-grp-title">装卸货交接单</view>

      <view class="no-doc" v-if="step && step.docType != null && !doc">
        <text class="nd-ico">⚠️</text>
        <text>本节点应出装卸货交接单（{{ docNo || '—' }}），但未能查询/补建成功，请联系调度处理。</text>
      </view>

      <view class="no-doc info" v-else-if="step && step.docType == null">
        <text class="nd-ico">ℹ️</text>
        <text>本次打卡无需装卸货交接单（{{ step.phase === '到达' ? '装货站的到达' : '卸货站的出发' }}），仅记录本节点到达、出发时间与定位留痕。</text>
      </view>

      <view class="ds-card form-card no-pad" v-if="doc">
        <view class="ro-row">
          <text class="ro-k">交接单号</text>
          <text class="ro-v mono">{{ doc.doc_no }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">装卸点</text>
          <text class="ro-v">{{ doc.node_name || '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">节点顺序</text>
          <text class="ro-v plain">{{ doc.seq == null ? '—' : '第 ' + doc.seq + ' 站' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">关联订单</text>
          <text class="ro-v mono">{{ (step && step.order && step.order.orderNo) || doc.order_no || '—' }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">交接类型</text>
          <text class="ro-v plain">{{ handoverTypeText }}</text>
        </view>
        <view class="ro-row">
          <text class="ro-k">单据状态</text>
          <text class="ro-v">
            <text class="ds-tag" :class="docStatusTag">{{ doc.doc_statusText || '—' }}</text>
          </text>
        </view>
      </view>

      <view class="ds-card form-card" v-if="doc">
        <!-- 装卸货交接单属性表单（字段取自 log_handover_doc，含手写签名） -->
        <cx2-form
          :mode="formMode"
          :attMap="handoverAtt"
          :fldList="handoverFields"
          @fld-change="onHandoverChange"
        />
      </view>

      <!-- 位置信息 -->
      <view class="ds-grp-title">位置信息</view>
      <view class="ds-card form-card no-pad">
        <view class="gps-row">
          <view class="gps-main">
            <view class="gps-k">GPS 经纬度</view>
            <view class="gps-v" :class="{ empty: !gpsText }">{{ gpsText || (locating ? '定位中…' : '未获取，请点击右侧按钮') }}</view>
          </view>
          <view class="gps-btn" @tap="getCurrentLocation">{{ locating ? '定位中' : (gpsText ? '重新定位' : '获取位置') }}</view>
        </view>
        <!-- 位置说明：定位成功时取节点地址；定位失败用默认位置时取该节点地址 / 节点名 -->
        <view class="gps-row" v-if="locationText">
          <view class="gps-main">
            <view class="gps-k">位置说明</view>
            <view class="gps-v plain">{{ locationText }}</view>
          </view>
        </view>
        <!-- 定位失败兜底提示：仅在用默认位置时出现 -->
        <view class="gps-tip" v-if="isDefaultLocation">
          <text class="gt-ico">⚠️</text>
          <text>定位失败，当前为默认位置{{ defaultLocationLabel ? '（' + defaultLocationLabel + '）' : '' }}，点击「重新定位」可重试</text>
        </view>
      </view>

      <!-- 留痕提示 -->
      <view class="warn-line">
        <text class="wl-ico">📜</text>
        <text>提交后写入本节点{{ step ? step.phase : '到达/出发' }}时间与本次打卡位置{{ doc ? '、回写装卸货交接单（实际数量 / 双方签名 / 交接时间 / 经纬度）' : '' }}；提交完成后本步即视为已过，再次进入即为下一站打卡</text>
      </view>
    </view>

    <!-- 🚀 底部操作栏：提交打卡 -->
    <view class="ds-btn-bar">
      <view
        class="ds-btn primary block"
        :class="{ disabled: !canSubmit }"
        @tap="handleSave"
      >
        <text>{{ submitText }}</text>
      </view>
    </view>
  </view>
</template>

<script>
/**
 * 组件名称：driverCheckinEdit
 * 功能说明：「位置打卡」页。由「选择任务」页携带 taskNo 进入，数据全部来自真实实体：
 *   1. 任务信息：log_transport_task（_major=202 / _minor=9），按任务编号只读展示；
 *   2. 打卡节点：以「任务节点时间」log_task_node_time（202/17）的节点序列为准
 *      （task_id + seq 唯一，与交接单 seq 同口径），经 resolveCheckinStep 解析出
 *      「当前应打的卡」= 节点 + 阶段（到达 / 出发）：
 *        · 一站需打两次卡（到达 + 出发）；首站只需「出发」（车本就在此）、末站只需「到达」（送达即结束）；
 *        · 节点性质由节点信息与订单信息自动判定（log_route_node 的 is_load/is_unload →
 *          订单 send_node/recv_node → 首末站兜底），其余中间站按「中转站」；
 *        · 交接类型由「节点性质 + 打卡阶段」共同决定，故每个阶段至多一张单：
 *          装货站出发 → 装货单、卸货站到达 → 卸货单、中转站到达记卸货 / 出发记装货（两阶段都出单）；
 *        · 关联订单（关联订单 / 订单编号 / 计划数量 / 批次号）由 log_order_task + log_order 自动带入；
 *        · 装卸货交接单（log_handover_doc 202/33）按上述规则落在对应阶段上，
 *          库里缺单时由 ensureStepDoc 按本节点 + 本阶段 + 订单信息当场补建（幂等）；
 *   3. 交接单属性表单：字段集合 / 中文名 / 显示类型 / 顺序 / 必填 / 可编辑全部取自 cx_fld，
 *      承运方签名 / 对手方签名按手写签名控件渲染，签名完成后自动带入各自的签名时间；
 *   4. 位置：uni.getLocation 取 wgs84 原始坐标后本地纠偏为 GCJ-02（utils/Geo.js），
 *      不依赖 manifest 的地图 key（H5 端直接用 type='gcj02' 会因缺 key 报 translateGeo faild）；
 *      定位失败（含超时未回调）时用「本站点坐标 + 地址」兜底（取不到用固定默认坐标），
 *      保证打卡可提交、提交时拼接的数据一定带经纬度，并在页面上标明「默认位置」。
 *   提交（submitCheckinStep）：① 写本节点实际到达/出发时间与本次打卡位置（到达/出发经纬度，
 *   装货站出发时补记装货时间）；② 有交接单时回写（实际数量 / 破损 / 差异 / 双方签名及其签名时间 /
 *   交接时间 / 经纬度 / 关联订单 / 单据状态置 20 已交接）；③ 回填任务级实际装货 / 卸货时间
 *   （首站出发打卡 = 装货完成、末站到达打卡 = 送达完成）；④ 推进任务当前节点与进度，
 *   全部完成后任务置已完成——故提交后本步即已过去，再次进入位置打卡自动落到下一站/下一阶段的打卡。
 *   打卡位置不写行驶轨迹表 log_task_track（那是 GPS 采集的行驶轨迹，混入打卡点会污染轨迹线），
 *   而是记在任务点位 log_task_node_time 的到达/出发经纬度上。
 * 研发时间：2026/09/14
 * 研发人员：毛健康
 *
 * 参数说明：
 * @prop {String}  taskNo  - 运输任务编号（路由参数，如 YS20260923001）
 * @prop {Object}  task    - 运输任务信息（车牌/司机/路线/预计到达）
 * @prop {Object}  step    - 当前打卡步骤（resolveCheckinStep 返回值：节点/阶段/交接类型/订单/进度）
 * @prop {Object}  doc     - 本步对应的装卸货交接单（键为 log_handover_doc 真实列名，可为 null）
 * @prop {String}  docNo   - 本步应出的交接单号（缺单补建用）
 * @prop {Array}   handoverFields - 装卸货交接单属性字段配置（含 DISP_SIGN 签名）
 * @prop {Object}  handoverAtt    - 装卸货交接单表单数据（键为库列名）
 * @prop {Number}  lng/lat - 当前定位经纬度（GCJ-02）
 * @prop {String}  gpsText - 经纬度展示文本（如 21.6150°N, 110.1552°E）
 * @prop {String}  locationText - 位置说明（定位成功取节点地址；默认位置取节点地址/节点名）
 * @prop {Boolean} isDefaultLocation - 当前坐标是否为「定位失败兜底」的默认位置
 * @prop {String}  defaultLocationLabel - 默认位置的来源说明（节点名，如 钦州保税港区中转站）
 * @prop {Number}  formMode - 表单模式（7-新增）
 * @prop {Boolean} locating - 是否正在定位
 * @prop {Boolean} loading - 是否正在加载
 * @prop {Boolean} isSubmitting - 是否正在提交，防止重复提交
 *
 * 事件说明：
 * @event onLoad - 页面加载，解析 taskNo 并加载任务、打卡步骤、交接单表单，自动定位
 * @event loadTask - 按任务编号查询运输任务（只读展示用）
 * @event loadStep - 解析当前打卡步骤（节点/阶段/交接类型/订单），缺单时补建交接单，回填表单
 * @event applyAutoValues - 把关联订单信息与自动判定的交接类型带入表单
 * @event buildFields - 构建装卸货交接单属性字段配置（来自 cx_fld）
 * @event onHandoverChange - 同步 cx2-form 字段变化；签名完成后自动带入签名时间
 * @event getCurrentLocation - 获取当前定位并写入经纬度（失败或超时转 applyDefaultLocation）
 * @event clearLocTimer - 清除定位兜底计时器
 * @event applyDefaultLocation - 定位失败兜底：取本站点坐标与地址作为默认位置
 * @event validateForm - 校验必填字段（交接单按 cx_fld.nullable 判定 + 定位坐标）
 * @event handleSave - 提交：写节点时间 + 回写交接单 + 写轨迹点 + 推进任务当前节点
 * @event handleBack - 返回上一页
 *
 * 插槽说明：
 */

/**
 * 修改时间       人员        说明
 * 2026/09/14     毛健康      初始创建，完全还原原型布局与功能
 * 2026/10/12     毛健康      改为「位置打卡」：任务信息按 taskNo 查真实实体 202/9；
 *                         新增 uni.getLocation 自动定位；提交改为写入行驶轨迹 log_task_track
 * 2026/10/12     毛健康      打卡场景固定为「到达交货打卡」，去掉打卡类型下拉
 * 2026/10/12     毛健康      新增「装卸货交接单」属性表单：字段取自真实实体 log_handover_doc(202/33)
 * 2026/10/13     毛健康      交接单字段中文名对齐 cx_fld；交接类型 / 差异等级改由 cx_fldvalue 字典驱动
 * 2026/10/13     毛健康      交接单字段全部改用数据库真实列名，读取模型与提交载荷同步
 * 2026/10/14     毛健康      字段配置改为「数据库驱动」：字段集合 / 中文名 / 显示类型 / 顺序 / 必填 /
 *                         可编辑全部取自 cx_fld（utils/DbFields.js），页面不再手写字段表
 * 2026/10/14     毛健康      缺单兜底：加载时按当前节点自动补建交接单（幂等）
 * 2026/10/14     毛健康      定位改为「取 wgs84 + 本地纠偏」，并支持定位失败用默认位置兜底
 * 2026/10/14     毛健康      打卡模型重排（配合 cx_fld 配置调整）：
 *                         ① 初始化自动带入关联订单（订单编号 / 计划数量 / 批次号，order_id 提交时带入）；
 *                         ② 交接类型改由节点信息（log_route_node.is_load/is_unload）与订单信息
 *                         （send_node/recv_node）自动判定并带入表单；
 *                         ③ 承运方 / 对手方签名后自动带入各自的签名时间（清空签名则同步清空）；
 *                         ④ 提交后写节点时间并推进任务当前节点，再次进入即为下一站打卡；
 *                         ⑤ 一站两次打卡（到达 + 出发），首站只出发、末站只到达，
 *                         交接单只落在装货站的出发打卡与卸货站的到达打卡上
 * 2026/10/14     毛健康      交接类型改为「节点性质 + 打卡阶段」共同决定：中转站（is_load=0 且
 *                         is_unload=0 的中间站）既可能卸货也可能装货 → 到达记卸货(20)、
 *                         出发记装货(10)，两阶段都出交接单（原先中转站不出单）；
 *                         节点性质文案拆分为「装货站 / 卸货站 / 中转站」，交接类型文案独立映射
 * 2026/10/14     毛健康      签名与位置三处修复：
 *                         ① 签名值经 cx2-fld 显式回抛 fld-change 同步进表单（原先只抛 file-data，
 *                         签名与签名时间都进不了 attMap → 提交丢失）；签名删除/重签修复；
 *                         签名图导出时旋转 90° 摆正为横版；
 *                         ② 位置信息查不到时给默认信息：定位失败/超时用「本站点坐标 + 地址」兜底，
 *                         页面新增「位置说明」，并在提交前补齐，保证拼接的提交数据一定带经纬度；
 *                         ③ 打卡点节点信息缺失（log_node_info 无记录）时节点名兜底为「节点{id}」
 * 2026/10/14     毛健康      修复「签名后签名时间不自动带入」：根因在公共组件 cx2-sign 解析上传
 *                         结果的方式错误（UploadSvr.upload 的 resolve 值是单个媒体对象，
 *                         原按 res.data.data 取值恒为空数组）→ 签名值进不了表单、页面收不到
 *                         fld-change；已在 cx2-sign / cx2-fld 修正（取媒体 id，其次文件名），
 *                         本页 onHandoverChange 同时补「colName 缺省时全量校正签名时间」兜底
 * 2026/10/16     毛健康      位置打卡留痕改落「任务点位」：打卡位置不再写行驶轨迹表
 *                         log_task_track（那是 GPS 采集的行驶轨迹，混存会污染车辆轨迹监控 /
 *                         轨迹回放 / 里程统计的轨迹线），改为随节点时间一起写入
 *                         log_task_node_time 的到达/出发经纬度；并回填任务级实际装货 /
 *                         卸货时间（见 doc/sql/位置打卡-点位留痕改表.sql）
 * 2026/10/16     毛健康      修复「打卡提交报违反检查约束 ck_handover_signed」：提交即把交接单
 *                         收口为已交接(20)，库约束要求双方签名 + 各自签名时间 + 交接时间齐全，
 *                         而库配置这几列可空 ⇒ 未签名也能提交、被数据库拦下。现由
 *                         getHandoverFields 在本页把双方签名置为必填（页面即提示），
 *                         submitCheckinStep 同时兜底校验并补签名时间
 * 2026/10/21     毛健康      代码格式规范化：样式单行化 + CSS 属性排序，模板属性排序与换行，SFC 块顺序 style→template→script
 * 2026/11/04     毛健康      去除样式注释，代码格式规范化
 */

// 引入运输任务与装卸货交接单真实数据接口
import '../../http/DriverTransportTask.js'
import '../../http/DriverHandover.js'
import { validateRequired, toastRequired } from '../../utils/DbFields.js'
// WGS84 → GCJ02 纠偏（H5 端 uni.getLocation 的 gcj02 依赖地图 key，未配置会报
// getLocation:fail translateGeo faild，故改为取 wgs84 后本地纠偏）
import { wgs84ToGcj02 } from '../../utils/Geo.js'

/**
 * 时间格式化：输出 YYYY-MM-DD HH:mm:ss
 * @param {Date} d - 日期对象
 * @returns {String} 格式化后的时间
 */
function fmtNow(d)
{
  const p = function (n) { return ('0' + n).slice(-2) }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
    ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
}

/** 单据状态 → ds-tag 配色 */
const DOC_STATUS_TAG = { 10: 'org', 20: 'green', 30: 'red' }

/** 节点性质文案（10 装货站 / 20 卸货站 / 0 中转站） */
const NODE_TYPE_TEXT = { 10: '装货站', 20: '卸货站', 0: '中转站' }

/** 交接类型文案（cx_fldvalue：10 装货 / 20 卸货） */
const HANDOVER_TYPE_TEXT = { 10: '装货', 20: '卸货' }

/** 签名列 → 对应的签名时间列（签名完成后自动带入时间） */
const SIGN_TIME_COL = { driver_sign: 'driver_sign_time', counterpart_sign: 'counterpart_sign_time' }

/**
 * 定位失败时的兜底坐标（GCJ-02）
 * 现场联调环境（内网 IP 非安全上下文、浏览器未授权定位、无 GPS 设备）下定位常不可用，
 * 为避免打卡流程被卡死，定位失败时按「本站点坐标」兜底（见 applyDefaultLocation），
 * 节点坐标也取不到时再用本常量（钦州保税港区中转站附近）。
 */
const FALLBACK_LOCATION = { longitude: 108.6, latitude: 21.72, label: '钦州保税港区中转站', address: '广西钦州市钦州保税港区' }

/**
 * 定位兜底超时（毫秒）
 * 内网 http 环境下 uni.getLocation 有时既不回调 success 也不回调 fail（浏览器拦截/无 GPS 设备），
 * 超过该时长仍未拿到坐标即按定位失败处理、用默认位置补齐，避免卡在「定位中…」提交不了。
 */
const LOCATION_TIMEOUT = 8000

export default
{
  name: 'driverCheckinEdit',

  data()
  {
    return {
      taskNo: '',
      task: null,
      step: null,
      doc: null,
      docNo: '',
      formMode: 7,
      handoverFields: [],
      handoverAtt: {},
      lng: null,
      lat: null,
      locating: false,
      // 位置说明（定位失败用默认位置时，取节点的地址 / 节点名，页面展示并随提交数据带上）
      locationAddr: '',
      // 定位兜底计时器
      locTimer: null,
      // 当前坐标是否为「定位失败兜底」的默认位置（页面据此给出提示条）
      isDefaultLocation: false,
      defaultLocationLabel: '',
      loading: true,
      isSubmitting: false
    }
  },

  computed:
  {
    /**
     * 经纬度展示文本（如 21.6150°N, 110.1552°E）
     * @returns {String} 展示文本，未定位时为空串
     */
    gpsText()
    {
      if (this.lng == null || this.lat == null)
      {
        return ''
      }
      const latDir = this.lat >= 0 ? 'N' : 'S'
      const lngDir = this.lng >= 0 ? 'E' : 'W'
      return Math.abs(this.lat).toFixed(4) + '°' + latDir + ', ' +
        Math.abs(this.lng).toFixed(4) + '°' + lngDir
    },

    /**
     * 位置说明（页面展示的「位置信息」）
     * ① 定位成功：用当前节点的地址（查不到节点信息时为空，此时不展示该行）；
     * ② 用默认位置兜底时：优先节点地址，其次节点名 / 固定默认位置的名称——
     *    保证「位置信息查不到」时页面上仍有一个默认的位置说明。
     * @returns {String} 位置说明，取不到返回空串
     */
    locationText()
    {
      if (this.locationAddr)
      {
        return this.locationAddr
      }
      if (this.isDefaultLocation)
      {
        return this.defaultLocationLabel || FALLBACK_LOCATION.address || FALLBACK_LOCATION.label
      }
      return ''
    },

    /**
     * 单据状态标签配色类
     * @returns {String} ds-tag 修饰类
     */
    docStatusTag()
    {
      return (this.doc && DOC_STATUS_TAG[this.doc.doc_status]) || 'gray'
    },

    /**
     * 节点性质文案（装货站 / 卸货站 / 中转站）
     * @returns {String} 文案
     */
    nodeTypeText()
    {
      const t = this.step ? this.step.nodeType : null
      return NODE_TYPE_TEXT[t] || '—'
    },

    /**
     * 交接类型文案：优先取自动判定结果（表单实际提交值），其次取单据存量值
     * @returns {String} 文案
     */
    handoverTypeText()
    {
      const v = this.handoverAtt.handover_type
      if (v !== undefined && v !== null && String(v).trim() !== '')
      {
        return HANDOVER_TYPE_TEXT[Number(v)] || String(v)
      }
      return (this.doc && this.doc.handoverTypeText) || '—'
    },

    /**
     * 是否可提交（已解析到打卡步骤、本步未完成、需交接单时单据已就绪）
     * @returns {Boolean} 是否可提交
     */
    canSubmit()
    {
      if (!this.step || this.step.done || this.isSubmitting)
      {
        return false
      }
      return !(this.step.docType != null && !this.doc)
    },

    /**
     * 底部按钮文案（本次打卡的阶段）
     * @returns {String} 按钮文案
     */
    submitText()
    {
      if (this.step && this.step.done)
      {
        return '本任务打卡已完成'
      }
      return this.step ? ('提交' + this.step.phase + '打卡') : '提交打卡'
    }
  },

  /**
   * 页面加载：解析任务编号、加载任务与打卡步骤、构建表单并自动定位
   * 注：字段配置来自数据库（异步），必须先取到再回填交接单，否则表单拿不到字段与必填规则。
   * @param {Object} options - 路由传参对象（taskNo 运输任务编号）
   */
  async onLoad(options)
  {
    this.taskNo = (options && options.taskNo) ? decodeURIComponent(options.taskNo) : ''
    await this.buildFields()
    if (!this.taskNo)
    {
      this.loading = false
      uni.showToast({ title: '缺少任务编号，请从任务列表进入', icon: 'none' })
      return
    }
    await this.loadTask()
    await this.loadStep()
    // 自动尝试定位（失败可点「获取位置」重试）
    this.getCurrentLocation(true)
  },

  /**
   * 页面卸载：清除定位兜底计时器
   */
  onUnload()
  {
    this.clearLocTimer()
  },

  methods:
  {
    /**
     * 按任务编号加载运输任务信息（真实实体 202/9，只读展示用）
     */
    async loadTask()
    {
      try
      {
        this.task = await uni.$g.api.getTransportTaskByNo(this.taskNo)
        if (!this.task)
        {
          uni.showToast({ title: '未找到任务 ' + this.taskNo, icon: 'none' })
        }
      }
      catch (e)
      {
        console.error('加载运输任务失败:', e)
        this.task = null
        uni.showToast({ title: '任务信息加载失败', icon: 'none' })
      }
    },

    /**
     * 解析当前应打的卡（节点 + 阶段），并按需补建交接单、回填表单
     * 每提交一次打卡，节点的到达/出发时间即被写入，本方法再次解析时自然落到下一步，
     * 因此「再次进入位置打卡就是下一个节点（阶段）的打卡」。
     */
    async loadStep()
    {
      this.loading = true
      try
      {
        this.step = await uni.$g.api.resolveCheckinStep(this.taskNo)
        if (!this.step)
        {
          this.doc = null
          this.docNo = ''
          this.handoverAtt = {}
          this.locationAddr = ''
          return
        }
        this.docNo = this.step.docNo || ''
        // 本步应出交接单（按节点性质与打卡阶段判定）时，库里缺单则当场补建
        this.doc = this.step.docType == null
          ? null
          : (this.step.doc || await uni.$g.api.ensureStepDoc(this.step))
        this.handoverAtt = this.doc ? uni.$g.api.toHandoverAtt(this.doc, this.handoverFields) : {}
        // 位置说明（打卡点地址）：供页面「位置说明」展示，定位失败时同时作为默认位置说明。
        // 节点信息查不到（log_node_info 缺记录）时为空，页面自动隐藏该行。
        this.locationAddr = ''
        const nodeName = this.step.node ? this.step.node.nodeName : ''
        if (nodeName)
        {
          const node = await uni.$g.api.getTransportNodeLocation(nodeName)
          this.locationAddr = (node && node.address) || ''
        }
        this.applyAutoValues()
      }
      catch (e)
      {
        console.error('解析打卡节点失败:', e)
        this.step = null
        this.doc = null
        this.handoverAtt = {}
        uni.showToast({ title: '打卡节点加载失败', icon: 'none' })
      }
      this.loading = false
    },

    /**
     * 把「自动查询带入」的值写进表单
     * ① 关联订单信息：订单编号 / 计划数量（本任务分配数量）/ 批次号——已有值不覆盖；
     * ② 交接类型：按「节点性质 + 打卡阶段」自动判定（装货站出发=装货、卸货站到达=卸货、
     *    中转站到达=卸货 / 出发=装货），以判定结果为准写回表单
     *    （关联订单 order_id 不在表单字段里，提交时一并带上）。
     */
    applyAutoValues()
    {
      const att = this.handoverAtt
      const o = this.step && this.step.order
      const fill = (col, v) =>
      {
        if (v === undefined || v === null || v === '')
        {
          return
        }
        const old = att[col]
        if (old !== undefined && old !== null && String(old).trim() !== '')
        {
          return
        }
        this.$set(att, col, v)
      }
      if (o)
      {
        fill('order_no', o.orderNo)
        fill('plan_qty', o.planQty)
        fill('batch_no', o.batchNo)
      }
      if (this.step && this.step.docType != null)
      {
        this.$set(att, 'handover_type', this.step.docType)
      }
    },

    /**
     * 构建装卸货交接单属性字段配置
     * 字段集合 / 中文名 / 显示类型 / 顺序 / 是否必填 / 是否可编辑一律来自数据库字段配置表 cx_fld，
     * 下拉选项由 cx2-fld 按 (tabname, colname) 自动取 cx_fldvalue 字典，页面无需注册。
     */
    async buildFields()
    {
      this.handoverFields = await uni.$g.api.getHandoverFields()
    },

    /**
     * 同步 cx2-form 字段变化；签名完成后自动带入对应的签名时间
     * 平台签名为手写签名控件，值变化会经 cx2-form 的 fld-change 抛上来（第二个参数是变化的列名），
     * 承运方签名 → 承运方签名时间、对手方签名 → 对手方签名时间；签名被清空则时间同步清空。
     * colName 缺省（老实现只抛 attMap）时对全部签名列做一次校正，避免漏联动。
     * 注：写 this.handoverAtt 后，cx2-form 对 attMap 的深度监听会把新值同步进表单，
     * 故「签名时间」字段会当场刷新显示。
     * @param {Object} attMap - cx2-form 返回的表单数据
     * @param {String} [colName] - 发生变化的列名
     */
    onHandoverChange(attMap, colName)
    {
      Object.assign(this.handoverAtt, attMap)
      const cols = colName ? [colName] : Object.keys(SIGN_TIME_COL)
      cols.forEach((col) =>
      {
        const timeCol = SIGN_TIME_COL[col]
        if (!timeCol)
        {
          return
        }
        const signed = this.handoverAtt[col]
        const hasSign = signed !== undefined && signed !== null && String(signed).trim() !== ''
        const cur = this.handoverAtt[timeCol]
        const hasTimeVal = cur !== undefined && cur !== null && String(cur).trim() !== ''
        if (hasSign && !hasTimeVal)
        {
          this.$set(this.handoverAtt, timeCol, fmtNow(new Date()))
        }
        else if (!hasSign && hasTimeVal)
        {
          this.$set(this.handoverAtt, timeCol, '')
        }
      })
    },

    /**
     * 获取当前定位（GCJ-02）并写入经纬度
     * 取 wgs84 原始坐标后本地纠偏：H5 端直接用 type='gcj02' 需要地图 key 做坐标转换，
     * 未配置时会失败（getLocation:fail translateGeo faild），wgs84 则三端都必定成功。
     * @param {Boolean} [silent] - 静默模式（自动定位时失败不弹 toast）
     */
    getCurrentLocation(silent)
    {
      if (this.locating)
      {
        return
      }
      // 模板里 @tap 会把事件对象当第一个参数传进来，故严格判定为布尔 true 才算静默
      const quiet = silent === true
      this.locating = true
      this.clearLocTimer()
      // 兜底计时：内网 http 环境下 uni.getLocation 可能既不 success 也不 fail，
      // 超时后按定位失败处理并用默认位置补齐，避免一直卡在「定位中…」导致提交不了
      this.locTimer = setTimeout(() =>
      {
        if (this.lng == null || this.lat == null)
        {
          this.locating = false
          this.applyDefaultLocation(quiet)
        }
      }, LOCATION_TIMEOUT)
      uni.getLocation({
        type: 'wgs84',
        success: (res) =>
        {
          this.clearLocTimer()
          // wgs84（GPS 原始）→ GCJ-02，与后台地图（高德/腾讯）坐标系对齐
          const gcj = wgs84ToGcj02(res.longitude, res.latitude)
          this.locating = false
          if (gcj.longitude == null || gcj.latitude == null)
          {
            // 取到的坐标无效，等同定位失败处理
            this.applyDefaultLocation(quiet)
            return
          }
          this.lng = gcj.longitude
          this.lat = gcj.latitude
          this.isDefaultLocation = false
          this.defaultLocationLabel = ''
          if (!quiet)
          {
            uni.showToast({ title: '已获取当前位置', icon: 'success' })
          }
        },
        fail: (err) =>
        {
          this.clearLocTimer()
          this.locating = false
          console.error('获取定位失败:', err)
          // 定位不可用时用默认位置兜底，保证打卡能提交（页面会显示「默认位置」提示）
          this.applyDefaultLocation(quiet)
        }
      })
    },

    /**
     * 清除定位兜底计时器（定位有回调后不再需要）
     */
    clearLocTimer()
    {
      if (this.locTimer)
      {
        clearTimeout(this.locTimer)
        this.locTimer = null
      }
    },

    /**
     * 定位失败（或超时）时的兜底：给一个默认位置，保证打卡流程可提交
     * 优先取「本站点的坐标与地址」（log_node_info，GCJ-02），取不到再用 FALLBACK_LOCATION，
     * 并在页面上标明当前为默认位置，避免被误认为真实定位。
     * 提交时该默认位置的经纬度会随拼接好的数据一起写库（交接单经纬度 + 轨迹点），
     * 位置说明也会在页面「位置信息」里展示。
     * @param {Boolean} [silent] - 静默模式（自动定位时不弹 toast，仅页面提示条可见）
     */
    async applyDefaultLocation(silent)
    {
      const quiet = silent === true
      let def = FALLBACK_LOCATION
      try
      {
        const nodeName = this.step && this.step.node ? this.step.node.nodeName : ''
        const node = await uni.$g.api.getTransportNodeLocation(nodeName)
        if (node)
        {
          def = node
        }
      }
      catch (e)
      {
        console.error('读取节点坐标失败，改用固定默认位置:', e)
      }
      this.lng = def.longitude
      this.lat = def.latitude
      this.locationAddr = def.address || this.locationAddr
      this.isDefaultLocation = true
      this.defaultLocationLabel = def.nodeName || def.label || ''
      if (!quiet)
      {
        uni.showToast({
          title: '定位失败，已使用默认位置' + (this.defaultLocationLabel ? '：' + this.defaultLocationLabel : ''),
          icon: 'none'
        })
      }
    },

    /**
     * 校验：打卡步骤可提交 + 交接单必填项（按 cx_fld.nullable=0 判定）+ 定位坐标
     * @returns {Boolean} 校验是否通过
     */
    validateForm()
    {
      if (!this.step)
      {
        uni.showToast({ title: '未解析到打卡节点，请返回重进', icon: 'none' })
        return false
      }
      if (this.step.done)
      {
        uni.showToast({ title: '本任务各节点打卡均已完成', icon: 'none' })
        return false
      }
      if (this.step.docType != null && !this.doc)
      {
        uni.showToast({ title: '本节点交接单缺失，请联系调度', icon: 'none' })
        return false
      }
      if (this.doc)
      {
        const miss = validateRequired(this.handoverFields, this.handoverAtt)
        if (miss)
        {
          toastRequired(miss)
          return false
        }
      }
      if (this.lng == null || this.lat == null)
      {
        // 正常情况下 handleSave 已用默认位置补齐，这里是最后的兜底拦截
        uni.showToast({ title: '位置获取失败，请点击「获取位置」重试', icon: 'none' })
        return false
      }
      return true
    },

    /**
     * 提交打卡：写本节点到达/出发时间（+回写交接单 +写轨迹点）并推进任务当前节点
     */
    async handleSave()
    {
      if (this.isSubmitting)
      {
        return
      }
      if (!this.taskNo)
      {
        uni.showToast({ title: '缺少任务编号', icon: 'none' })
        return
      }

      this.isSubmitting = true
      // 位置兜底：定位不可用（或超时未回调）时先用默认位置补齐，保证提交时拼接的数据一定带经纬度
      if (this.lng == null || this.lat == null)
      {
        await this.applyDefaultLocation(true)
      }
      if (!this.validateForm())
      {
        this.isSubmitting = false
        return
      }
      const step = this.step
      const time = fmtNow(new Date())

      try
      {
        // 交接单表单列（按 cx_fld 字段白名单过滤后提交）；签名时间缺省补当前时间
        let docCols
        if (this.doc)
        {
          docCols = uni.$g.api.handoverCols(this.handoverAtt, this.handoverFields)
          if (this.handoverAtt.driver_sign && !docCols.driver_sign_time)
          {
            docCols.driver_sign_time = time
          }
          if (this.handoverAtt.counterpart_sign && !docCols.counterpart_sign_time)
          {
            docCols.counterpart_sign_time = time
          }
          if (!docCols.handover_time)
          {
            docCols.handover_time = time
          }
        }

        const res = await uni.$g.api.submitCheckinStep(this.taskNo, {
          seq: step.seq,
          phase: step.phase,
          docId: this.doc ? this.doc.id : undefined,
          docCols: docCols,
          // 关联订单号不在交接单表单字段里（disporder=0），由解析结果单独带入
          orderId: step.order ? step.order.orderId : undefined,
          lng: this.lng,
          lat: this.lat,
          time: time
        })

        uni.showToast({ title: this.doneTip(res), icon: 'none', duration: 2000 })
        uni.$emit('refresh-transport-task')
        setTimeout(() =>
        {
          uni.navigateBack()
        }, 1400)
      }
      catch (e)
      {
        console.error('提交打卡失败:', e)
        uni.showToast({ title: (e && e.message) || '打卡提交失败，请重试', icon: 'none' })
      }
      finally
      {
        this.isSubmitting = false
      }
    },

    /**
     * 打卡成功后的提示文案（告知已过的这一步与下一步）
     * @param {Object} res - submitCheckinStep 的返回值 { step, next, done }
     * @returns {String} 提示文案
     */
    doneTip(res)
    {
      const r = res || {}
      const s = r.step || {}
      const node = (s.node && s.node.nodeName) || ''
      const head = node + ' · ' + (s.phase || '') + '打卡已完成'
      if (r.done)
      {
        return head + '，本任务各节点已全部打卡完成'
      }
      const nx = r.next
      return head + (nx ? ('，下一步：' + nx.nodeName + ' · ' + nx.phase + '打卡') : '')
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
