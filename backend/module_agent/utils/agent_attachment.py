"""智能体附件处理工具。

把前端三端（Flutter / Vue / Web）各不相同的 files 载荷归一为附件对象，区分图片与文档：
图片以多模态方式交给模型，文档抽取正文注入提示词。

包含类:
AgentAttachment:           智能体附件
    from_payload:          由前端载荷构造附件对象
    is_image:              是否图片
    to_public:             转前端可见结构（落库 metadata / 历史消息回显 / 事件下发共用）
AgentAttachmentUtil:       智能体附件处理工具
    parse:                 解析附件列表
    load_image:            读取图片二进制
    build_image_parts:     收集可交给多模态模型的图片
    build_text_context:    构造附件上下文文本（文档抽取 + 数据文件提示）

修改记录:
26-12-08    郑朝军          按编码规范整理注释与格式
"""


import asyncio
import html
import io
import os
import re
import zipfile
from dataclasses import dataclass
from typing import Any
from urllib.parse import quote

from config.env import AgentSettings
from utils.log_util import logger


# 图片扩展名（与前端 imageFiles.isImageFile 保持一致）
G_IMAGE_EXTS: set[str] = {'.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'}

# 纯文本类文档：直接读取正文
G_TEXT_EXTS: set[str] = {'.txt', '.md', '.csv', '.tsv', '.json', '.log', '.xml', '.yml', '.yaml'}

# Office 表格：用 openpyxl 抽取单元格
G_SHEET_EXTS: set[str] = {'.xlsx', '.xlsm'}

# Office 文档：解 zip 抽 w:t 文本（避免引入 python-docx 依赖）
G_DOC_EXTS: set[str] = {'.docx'}

# Office 幻灯片：解 zip 抽 ppt/slides/slide*.xml 文本（避免引入 python-pptx 依赖）
G_SLIDE_EXTS: set[str] = {'.pptx'}

# 单张图片上限，超出则退化为「仅文件名」提示，避免撑爆模型请求
G_MAX_IMAGE_BYTES: int = 10 * 1024 * 1024

# 单个文档注入提示词的字符上限
G_MAX_DOC_CHARS: int = 12000

# 单轮注入总字符上限（多附件时按顺序截断）
G_MAX_TOTAL_CHARS: int = 30000

# 前端 type 字段归一：Flutter 传 MediaType.name（image/video/audio/file），
# Vue 传 mediaType（pic/video/...），Web 只传文件名字符串
_KIND_ALIASES: dict[str, str] = {
    'pic': 'image',
    'image': 'image',
    'img': 'image',
    'photo': 'image',
    'picture': 'image',
    'video': 'video',
    'audio': 'audio',
    'voice': 'audio',
    'file': 'document',
    'doc': 'document',
    'document': 'document',
    'data': 'data',
}


@dataclass
class AgentAttachment:
    '''智能体附件

    收敛三端（Flutter / Vue / Web）各不相同的 files 结构：
    * Flutter: {name, filename, url, type, path}
    * Vue:     {name, filename, url, type, path}
    * Web:     ['文件名', ...]（仅文件名，无上传结果）
    '''

    id: str
    name: str
    filename: str
    url: str
    kind: str
    ext: str
    size: int = 0
    local_path: str = ''

    @classmethod
    def from_payload(cls, raw: Any, index: int = 0) -> 'AgentAttachment | None':
        """由前端载荷构造附件对象

        参数:
            raw (Any): 单个附件（dict / 文件名字符串）
            index (int): 序号（用于生成稳定 id）

        返回:
            附件对象；无法识别时返回 None
        """
        if isinstance(raw, str):
            # Web 端只传文件名：保留占位，让模型知道用户提过这个文件
            name = raw.strip()
            if not name:
                return None
            return cls(
                id=f'attach-{index}',
                name=name,
                filename=name,
                url='',
                kind='document',
                ext=os.path.splitext(name)[1].lower(),
            )
        if not isinstance(raw, dict):
            return None

        url = str(raw.get('url') or '').strip()
        filename = str(raw.get('filename') or '').strip()
        if not url and filename and (filename.startswith(('file://', 'minio://', 'http://', 'https://', '/'))):
            url = filename
        name = str(raw.get('name') or raw.get('title') or filename or url).strip()
        if not name and not url:
            return None
        if not name:
            name = os.path.basename(url.split('?')[0]) or filename or f'附件{index + 1}'

        ext = (
            os.path.splitext(name)[1].lower()
            or os.path.splitext(filename.split('?')[0])[1].lower()
            or os.path.splitext(url.split('?')[0])[1].lower()
        )
        kind = cls._resolve_kind(raw.get('type'), ext)
        try:
            size = int(raw.get('size') or 0)
        except (TypeError, ValueError):
            size = 0
        return cls(
            id=str(raw.get('id') or f'attach-{index}'),
            name=name,
            filename=filename,
            url=url,
            kind=kind,
            ext=ext,
            size=size,
            local_path=str(raw.get('path') or ''),
        )

    @staticmethod
    def _resolve_kind(raw_type: Any, ext: str) -> str:
        """归一媒体类型

        有扩展名时优先按扩展名判定，防止前端误把非图片文件标为 pic/image 后
        送入视觉模型导致报错。

        参数:
            raw_type (Any): 前端 type 字段
            ext (str): 扩展名（含点）

        返回:
            image / video / audio / document / data / other
        """
        if ext:
            return AgentAttachment._kind_by_ext(ext)
        text = str(raw_type or '').strip().lower()
        if text in _KIND_ALIASES:
            return _KIND_ALIASES[text]
        return 'other'

    @staticmethod
    def _kind_by_ext(ext: str) -> str:
        """按扩展名推断类型

        参数:
            ext (str): 扩展名（含点）

        返回:
            类型
        """
        if ext in G_IMAGE_EXTS:
            return 'image'
        if ext in {'.mp4', '.avi', '.mov', '.mkv', '.webm'}:
            return 'video'
        if ext in {'.mp3', '.wav', '.m4a', '.amr', '.aac'}:
            return 'audio'
        if ext in {'.csv', '.xlsx', '.xlsm', '.xls', '.gpkg', '.shp', '.zip'}:
            return 'data'
        if ext in G_TEXT_EXTS or ext in G_SHEET_EXTS or ext in G_DOC_EXTS or ext in G_SLIDE_EXTS or ext in {'.pdf', '.doc', '.ppt'}:
            return 'document'
        return 'other'

    @property
    def is_image(self) -> bool:
        """是否图片"""
        return self.kind == 'image'

    def to_public(self) -> dict[str, Any]:
        """转前端可见结构（落库 metadata / 历史消息回显 / 事件下发共用）

        返回:
            附件字典
        """
        return {
            'id': self.id,
            'name': self.name,
            'filename': self.filename,
            'url': self.url,
            'type': self.kind,
            'ext': self.ext,
            'size': self.size,
        }


class AgentAttachmentUtil:
    '''智能体附件处理工具

    职责：把前端 files 载荷转成「模型可消费的上下文」与「前端可回显的元数据」。
    * 图片 → 取二进制交给多模态模型（vision）
    * 文档/表格 → 抽取正文注入提示词（避免把文件塞给不支持的模型）
    * 数据文件 → 只给路径与列信息提示，真正的读取交给 MCP 工具
    '''

    @classmethod
    def parse(cls, files: Any) -> list[AgentAttachment]:
        """解析附件列表

        参数:
            files (Any): 前端 files 字段

        返回:
            附件对象列表
        """
        items: list[AgentAttachment] = []
        if not files:
            return items
        raw_list = files if isinstance(files, list) else [files]
        for index, raw in enumerate(raw_list):
            try:
                attachment = AgentAttachment.from_payload(raw, index)
            except Exception as exc:
                logger.warning(f'[Agent] 附件解析失败：{exc}')
                continue
            if attachment is not None:
                items.append(attachment)
        return items

    @classmethod
    async def load_image(
        cls, attachment: AgentAttachment, *, auth_token: str = ''
    ) -> tuple[bytes, str] | None:
        """读取图片二进制

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            (二进制内容, 图片格式)；失败返回 None
        """
        if not attachment.is_image or (attachment.ext and attachment.ext not in G_IMAGE_EXTS):
            return None
        data = await cls._read_bytes(attachment, G_MAX_IMAGE_BYTES, auth_token=auth_token)
        if not data:
            return None
        fmt = attachment.ext.lstrip('.') or 'png'
        if fmt == 'jpg':
            fmt = 'jpeg'
        return data, fmt

    @classmethod
    async def _read_bytes(
        cls, attachment: AgentAttachment, limit: int, *, auth_token: str = ''
    ) -> bytes | None:
        """读取附件二进制（本地路径 → 绝对 URL → 文件服务 uri 三路兜底）

        参数:
            attachment (AgentAttachment): 附件对象
            limit (int): 大小上限
            auth_token (str): ZGIS 鉴权令牌

        返回:
            二进制内容；失败返回 None
        """
        if attachment.local_path and os.path.isfile(attachment.local_path):
            try:
                if os.path.getsize(attachment.local_path) <= limit:
                    with open(attachment.local_path, 'rb') as fp:
                        return fp.read()
            except OSError as exc:
                logger.warning(f'[Agent] 本地附件读取失败 {attachment.local_path}：{exc}')
        if not attachment.url:
            return None

        candidates = cls._url_candidates(attachment.url, auth_token=auth_token)
        for url in candidates:
            try:
                # 延迟导入：httpx 由 fastapi[all]/openai 间接提供，
                # 若部署环境裁剪了依赖，也只让「远程附件」这一条路径失效，不影响整个模块加载
                import httpx

                async with httpx.AsyncClient(
                    timeout=AgentSettings.FILE_FETCH_TIMEOUT_SECONDS, trust_env=False
                ) as client:
                    response = await client.get(url)
                if response.status_code != 200:
                    continue
                content_type = str(response.headers.get('content-type') or '').lower()
                if 'application/json' in content_type and attachment.ext != '.json':
                    try:
                        err_body = response.json()
                    except Exception:
                        err_body = None
                    if isinstance(err_body, dict) and err_body.get('ret') not in (None, 0):
                        logger.warning(f'[Agent] 附件流鉴权或读取失败 {attachment.name}：{err_body}')
                        continue
                if len(response.content) > limit:
                    logger.warning(f'[Agent] 附件超过大小上限，已跳过：{attachment.name}')
                    return None
                return response.content
            except Exception as exc:
                logger.debug(f'[Agent] 附件拉取失败 {url}：{exc}')
                continue
        logger.warning(f'[Agent] 附件无法读取：{attachment.name}（url={attachment.url}）')
        return None

    @staticmethod
    def _url_candidates(url: str, *, auth_token: str = '') -> list[str]:
        """生成候选下载地址

        前端给的 url 可能是：绝对地址、文件服务 uri（file://temp:/...）、或 /profile 前缀的静态路径。

        参数:
            url (str): 原始 url
            auth_token (str): ZGIS 鉴权令牌

        返回:
            候选地址列表
        """
        url = url.strip()
        if not url:
            return []
        token = str(auth_token or '').strip()
        if url.startswith(('http://', 'https://')):
            if token and '/file/api/stream' in url and '_auth=' not in url:
                sep = '&' if '?' in url else '?'
                return [f'{url}{sep}_auth={quote(token, safe="")}']
            return [url]
        encoded = quote(url, safe='')
        candidates: list[str] = []
        base = AgentSettings.FILE_STREAM_BASE.rstrip('/')
        if base:
            stream_url = f'{base}?uri={encoded}'
            if token:
                stream_url += f'&_auth={quote(token, safe="")}'
            candidates.append(stream_url)
        origin = AgentSettings.FILE_STREAM_ORIGIN.rstrip('/')
        if origin and '://' not in url:
            candidates.append(f'{origin}/{url.lstrip("/")}')
        return candidates

    @classmethod
    async def build_image_parts(
        cls, attachments: list[AgentAttachment], *, auth_token: str = ''
    ) -> list[tuple[bytes, str]]:
        """收集可交给多模态模型的图片

        并发拉取：附件读取位于模型调用之前，属首字延迟关键路径；
        串行等待会让「多图 + 文件服务抖动」直接把首字拖到十几秒。

        参数:
            attachments (list[AgentAttachment]): 附件列表
            auth_token (str): ZGIS 鉴权令牌

        返回:
            [(二进制, 格式), ...]
        """
        loaded = await cls.load_image_map(attachments, auth_token=auth_token)
        return [loaded[item.id] for item in attachments if item.is_image and item.id in loaded]

    @classmethod
    async def load_image_map(
        cls, attachments: list[AgentAttachment], *, auth_token: str = ''
    ) -> dict[str, tuple[bytes, str]]:
        """并发加载图片附件并返回 id -> (二进制, 格式) 映射。"""
        targets = [item for item in attachments if item.is_image]
        if not targets:
            return {}
        results = await asyncio.gather(
            *(cls.load_image(item, auth_token=auth_token) for item in targets), return_exceptions=True
        )
        loaded: dict[str, tuple[bytes, str]] = {}
        for item, result in zip(targets, results, strict=False):
            if isinstance(result, tuple):
                loaded[item.id] = result
        return loaded

    @classmethod
    async def build_text_context(
        cls,
        attachments: list[AgentAttachment],
        *,
        auth_token: str = '',
        loaded_image_ids: set[str] | None = None,
    ) -> str:
        """构造附件上下文文本（文档抽取 + 数据文件提示）

        产出形如：
            <attachments>
            <attachment name="a.xlsx" type="data" url="...">前若干行内容</attachment>
            </attachments>

        参数:
            attachments (list[AgentAttachment]): 附件列表
            auth_token (str): ZGIS 鉴权令牌
            loaded_image_ids (set[str] | None): 已成功加载的图片附件 ID 集合

        返回:
            上下文文本；无内容时返回空串
        """
        if not attachments:
            return ''
        # 并发抽取、按原顺序拼装（gather 保序）
        results = await asyncio.gather(
            *(cls._describe(item, auth_token=auth_token, loaded_image_ids=loaded_image_ids) for item in attachments),
            return_exceptions=True,
        )
        blocks: list[str] = []
        total = 0
        for result in results:
            if not isinstance(result, str) or not result:
                continue
            if total + len(result) > G_MAX_TOTAL_CHARS:
                blocks.append('<attachment truncated="true">附件过多，后续内容已省略</attachment>')
                break
            total += len(result)
            blocks.append(result)
        if not blocks:
            return ''
        return '<attachments>\n' + '\n'.join(blocks) + '\n</attachments>'

    @classmethod
    async def _describe(
        cls,
        attachment: AgentAttachment,
        *,
        auth_token: str = '',
        loaded_image_ids: set[str] | None = None,
    ) -> str:
        """生成单个附件的描述块

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌
            loaded_image_ids (set[str] | None): 已成功加载的图片附件 ID 集合

        返回:
            描述文本
        """
        head = f'<attachment name="{attachment.name}" type="{attachment.kind}"'
        if attachment.url:
            head += f' url="{attachment.url}"'
        if attachment.size:
            head += f' size="{attachment.size}"'
        # 图片走 vision 通道，正文里只留一句占位，避免重复占上下文
        if attachment.is_image:
            if loaded_image_ids is not None and attachment.id not in loaded_image_ids:
                return f'{head}>（图片下载失败或鉴权未通过，暂时无法查看图像内容）</attachment>'
            return f'{head}>（图片已随消息附上，请直接查看图像内容）</attachment>'
        if attachment.kind == 'video':
            return f'{head}>（视频附件，暂不支持内容解析）</attachment>'

        text = await cls._extract_text(attachment, auth_token=auth_token)
        if text is None:
            return f'{head}>（该文件类型暂不支持内容抽取，如需读取请使用数据/文件类工具）</attachment>'
        if not text.strip():
            return f'{head}>（文件为空）</attachment>'
        return f'{head}>\n{text.strip()}\n</attachment>'

    @classmethod
    async def _extract_text(cls, attachment: AgentAttachment, *, auth_token: str = '') -> str | None:
        """抽取附件正文

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            正文；不支持或失败返回 None
        """
        ext = attachment.ext
        if attachment.kind == 'data' and ext in {'.xlsx', '.xlsm', '.xls'}:
            return await cls._extract_sheet(attachment, auth_token=auth_token)
        if ext in G_TEXT_EXTS:
            return await cls._extract_plain(attachment, auth_token=auth_token)
        if ext in G_SHEET_EXTS:
            return await cls._extract_sheet(attachment, auth_token=auth_token)
        if ext in G_DOC_EXTS:
            return await cls._extract_docx(attachment, auth_token=auth_token)
        if ext in G_SLIDE_EXTS:
            return await cls._extract_pptx(attachment, auth_token=auth_token)
        if ext == '.pdf':
            # 未引入 PDF 解析依赖：给出明确提示，引导走文件工具
            return None
        return None

    @classmethod
    async def _extract_plain(cls, attachment: AgentAttachment, *, auth_token: str = '') -> str | None:
        """读取纯文本类附件

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            文本
        """
        if not attachment.is_image or (attachment.ext and attachment.ext not in G_IMAGE_EXTS):
            return None
        data = await cls._read_bytes(attachment, G_MAX_IMAGE_BYTES, auth_token=auth_token)
        if data is None:
            return None
        for encoding in ('utf-8', 'utf-8-sig', 'gb18030'):
            try:
                return data.decode(encoding)[:G_MAX_DOC_CHARS]
            except UnicodeDecodeError:
                continue
        return data.decode('utf-8', errors='replace')[:G_MAX_DOC_CHARS]

    @classmethod
    async def _extract_sheet(cls, attachment: AgentAttachment, *, auth_token: str = '') -> str | None:
        """抽取 Excel 前若干行

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            表格文本
        """
        if not attachment.is_image or (attachment.ext and attachment.ext not in G_IMAGE_EXTS):
            return None
        data = await cls._read_bytes(attachment, G_MAX_IMAGE_BYTES, auth_token=auth_token)
        if data is None:
            return None
        try:
            from openpyxl import load_workbook

            workbook = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        except Exception as exc:
            logger.warning(f'[Agent] 表格解析失败 {attachment.name}：{exc}')
            return None
        try:
            lines: list[str] = []
            for sheet in workbook.worksheets[: AgentSettings.SHEET_MAX_ROWS_SHEETS]:
                lines.append(f'# sheet: {sheet.title}')
                for row_index, row in enumerate(sheet.iter_rows(values_only=True)):
                    if row_index >= AgentSettings.SHEET_MAX_ROWS:
                        lines.append(f'... 仅预览前 {AgentSettings.SHEET_MAX_ROWS} 行')
                        break
                    cells = ['' if cell is None else str(cell) for cell in row]
                    if any(cells):
                        lines.append('\t'.join(cells))
                if sum(len(line) for line in lines) > G_MAX_DOC_CHARS:
                    break
            return '\n'.join(lines)[:G_MAX_DOC_CHARS]
        finally:
            try:
                workbook.close()
            except Exception:
                pass

    @classmethod
    async def _extract_docx(cls, attachment: AgentAttachment, *, auth_token: str = '') -> str | None:
        """抽取 docx 正文（解 zip 读 word/document.xml，无需额外依赖）

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            文本
        """
        if not attachment.is_image or (attachment.ext and attachment.ext not in G_IMAGE_EXTS):
            return None
        data = await cls._read_bytes(attachment, G_MAX_IMAGE_BYTES, auth_token=auth_token)
        if data is None:
            return None
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                xml = archive.read('word/document.xml').decode('utf-8', errors='replace')
        except Exception as exc:
            logger.warning(f'[Agent] 文档解析失败 {attachment.name}：{exc}')
            return None
        # 段落结束补换行，避免整篇挤成一行
        xml = xml.replace('</w:p>', '\n')
        text = html.unescape(re.sub(r'<[^>]+>', '', xml))
        text = re.sub(r'\n{3,}', '\n\n', text)
        return text[:G_MAX_DOC_CHARS]

    @classmethod
    async def _extract_pptx(cls, attachment: AgentAttachment, *, auth_token: str = '') -> str | None:
        """抽取 pptx 幻灯片正文（解 zip 按页序读 ppt/slides/slide*.xml）

        参数:
            attachment (AgentAttachment): 附件对象
            auth_token (str): ZGIS 鉴权令牌

        返回:
            幻灯片文本
        """
        data = await cls._read_bytes(attachment, G_MAX_IMAGE_BYTES, auth_token=auth_token)
        if data is None:
            return None
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as archive:
                slide_entries: list[tuple[int, str]] = []
                for name in archive.namelist():
                    matched = re.match(r'^ppt/slides/slide(\d+)\.xml$', name)
                    if matched:
                        slide_entries.append((int(matched.group(1)), name))
                slide_entries.sort(key=lambda item: item[0])
                pages: list[str] = []
                total = 0
                for page_no, entry_name in slide_entries:
                    xml = archive.read(entry_name).decode('utf-8', errors='replace')
                    xml = xml.replace('</a:p>', '\n')
                    body = html.unescape(re.sub(r'<[^>]+>', '', xml))
                    lines = [line.strip() for line in body.splitlines() if line.strip()]
                    if not lines:
                        continue
                    block = f'# 第 {page_no} 页\n' + '\n'.join(lines)
                    pages.append(block)
                    total += len(block)
                    if total >= G_MAX_DOC_CHARS:
                        break
                return '\n\n'.join(pages)[:G_MAX_DOC_CHARS]
        except Exception as exc:
            logger.warning(f'[Agent] 幻灯片解析失败 {attachment.name}：{exc}')
            return None
