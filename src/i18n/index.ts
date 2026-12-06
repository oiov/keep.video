import { ref, computed } from 'vue'

/**
 * 轻量界面国际化：桌面中英双语，浏览器与门户共用九种语言。
 *
 * ## 为什么不用 vue-i18n
 *
 * 本项目沿用轻量词条表；当前没有复杂的复数、性别与消息格式化需求，
 * 一个 `Record` + 响应式语言标记就够了。引入 vue-i18n 会增加一个运行时依赖，
 * 而它的全部能力这里用不上——与「没有 ESLint/Prettier」是同一套理由。
 *
 * ## 为什么语言标记放在模块级（而不是 Pinia）
 *
 * 界面文案在组件 setup 里就要用，而 `t()` 必须是**响应式**的：切换语言后
 * 所有已挂载的组件要立刻重渲染。模块级 `ref` 满足这一点，且不需要任何
 * provider/inject 样板。
 *
 * ## 关键约束：`t()` 的调用点必须在 setup / computed / 模板里
 *
 * 它不是「读一次就固定」的普通函数，而是读一个 ref。**在模块顶层**调用
 * `const S = t('x')` 只会在语言切换时丢掉响应性。需要常量文案时用
 * `computed(() => t('x'))`。
 *
 * ## 主进程侧
 *
 * 主进程（`electron/`）抛出的错误文案不经过这里（那边没有 Vue、也拿不到
 * 渲染进程的语言设置）。那部分由 `main-messages.ts` 的 `translateMainMessage()`
 * 按「已知原文 → 词条」映射兜底翻译。
 */

type DesktopLocale = 'zh-CN' | 'en-US'
export type Locale = DesktopLocale | 'es' | 'pt-BR' | 'de' | 'fr' | 'ja' | 'ko' | 'ru'
export const LOCALES: Locale[] = ['zh-CN', 'en-US']

/**
 * 词条表。键名用点分层级，便于 `lint:i18n` 双向比对。
 *
 * `{name}` 占位符由 `t(key, params)` 替换；两份词条的占位符集合必须一致，
 * `lint:i18n` 会校验（漏掉占位符会让参数永远显示成 `{name}`）。
 */
const messages: Record<DesktopLocale, Record<string, string>> & Partial<Record<Locale, Record<string, string>>> = {
  'zh-CN': {
    'web.clipboardFailed': "无法读取剪贴板，请在输入框中手动粘贴或输入。",
    'web.replaceExample': "要用示例替换当前链接吗？",
    'web.expiresAt': "保存有效期至 {time}",
    'web.expired': "文件已过期，请重新解析。",
    'web.uploading': "正在保存文件",
    'web.parseAgain': "重新解析",
    'web.desktop': "使用桌面版",
    'web.cancelTask': "取消任务",
    'web.error.busy': "服务繁忙，请稍后重试。",
    'web.error.parse-quota': "本会话的累计解析额度已用完，请等待恢复。刷新或重连不会重置额度。",
    'web.error.download-quota': "本会话过去 24 小时的下载额度已用完。删除旧任务不会重置额度。",
    'web.retryAfter': "请在 {seconds} 秒后再试。",
    'web.retryIn': "{seconds} 秒后重试",
    'web.youtubeLimit': "YouTube 可能要求来源站点验证，公开链接也不保证能在线处理。",
    'web.error.queue-full': "任务已满，请等待或删除旧任务。",
    'web.error.parse-required': "解析结果已失效，请重新解析链接。",
    'web.error.timeout': "任务超时，请尝试更短的视频或较低画质。",
    'web.error.too-large': "文件超过大小限制，请选择较低画质。",
    'web.error.storage': "服务器无法保存文件，请稍后重试。",
    'web.error.stopping': "服务正在停止，请稍后重试。",
    'web.error.interrupted': "服务已重启，请重新解析。",
    'web.error.stop-failed': "任务尚未停止，请稍后重试。",
    'web.error.content-blocked': "本站不提供成人内容下载。",
    'web.error.moderation-unavailable': "内容审核暂时不可用，请稍后重新解析。文件审核通过后才能下载。",
    'web.privacy': "为改进服务，我们在本站保存最多 30 天的脱敏操作与下载结果，不记录视频链接或标题。启用内容审核时，相关文字、封面及视频抽帧会发送至 OpenAI。",
    'web.inputLabel': "视频链接",
    'web.example': "试用示例链接",
    'web.exampleHint': "已填入 X / Twitter 示例视频。可直接解析，或替换为你的链接。",
    'web.inputHint': "支持公开的视频页面和媒体链接，无需登录。",
    'web.parse': "解析链接",
    'web.connectFailed': "暂时无法连接在线服务，请稍后重试。",
    'web.disconnected': "连接已断开，正在重连；服务器任务可能仍在继续。",
    'web.requestFailed': "请求未能完成。请稍后重试或换一个公开链接。",
    'web.about': "使用 Keep Video 在浏览器中保存视频、音频与字幕。公开链接无需安装或注册即可使用；可用格式取决于来源。",
    'web.support': "帮助与联系",
    'web.supportHint': "需要帮助？查看使用指南，或通过邮件联系我们。",
    'web.guides': "使用指南",
    'web.formatHint': "选择来源提供的格式，然后开始下载。",
    'web.parse.unsupported-url': "暂不支持该网站或链接类型。",
    'web.parse.invalid-url': "请输入有效的公开链接。",
    'web.parse.runtime-unavailable': "下载服务暂不可用，请稍后重试。",
    'web.parse.format-unavailable': "未找到可下载的格式，请尝试其他公开链接。",
    'web.parse.page-reload': "来源网站未能返回视频信息，请稍后重试。",
    'web.parse.challenge-failed': "来源网站要求验证，此链接暂时无法在线使用。",
    'web.parse.verification-required': "来源网站要求真人验证，在线服务无法完成。反复重试同一链接不会解除限制。",
    'web.parse.authentication': "此内容需要登录。请使用公开链接，或在桌面版配置自己的登录状态。",
    'web.parse.access-denied': "来源网站拒绝访问，请稍后重试或尝试其他链接。",
    'web.parse.network': "连接来源网站失败或超时，请重试。",
    'web.parse.not-found': "视频不可用，可能已被删除或受到地区限制。",
    'web.parse.rate-limit': "来源网站限制了请求频率，请稍后重试。",
    'web.parse.unknown': "暂时无法解析此链接，请重试或尝试其他公开链接。",
    'web.home': '返回首页',
    'web.language': 'English',
    'web.save': '保存到设备',
    'web.tasks': '当前浏览器的任务',
    'web.status.pending': '排队中',
    'web.status.downloading': '处理中',
    'web.status.completed': '可下载',
    'web.status.error': '失败，请重新解析',
    'web.status.paused': "已取消，可重新解析",
    'web.subtitle': '在线解析并下载视频、音频与字幕',
    // ===== 通用 =====
    'common.cancel': '取消',
    'common.confirm': '确定',
    'common.save': '保存',
    'common.close': '关闭',
    'common.retry': '重试',
    'common.refresh': '刷新',
    'common.copy': '复制',
    'common.copied': '已复制',
    'common.open': '打开',
    'common.delete': '删除',
    'common.unknown': '未知',
    'common.loading': '加载中...',
    'common.select': '选择',
    'common.clear': '清除',
    'common.failed': '失败',
    'common.test': '测试',
    'common.testing': '测试中',
    'common.optional': '可选',
    'common.apply': '应用',

    // ===== 顶部导航 =====
    'nav.download': '解析下载',
    'nav.history': '下载历史',
    'nav.about': '关于软件',
    'nav.settings': '设置',

    // ===== 任务队列 =====
    'queue.title': '任务队列',
    'queue.activeCount': '{count} 进行中',
    'queue.queuedCount': '{count} 排队',
    'queue.empty': '暂无下载任务',
    'queue.emptyHint': '解析视频后点击下载按钮添加任务',
    'queue.statusPending': '等待下载...',
    'queue.statusMerging': '正在合并音视频...',
    'queue.statusDownloading': '正在下载...',
    'queue.statusPaused': '已暂停',
    'queue.tooltipPause': '暂停下载',
    'queue.tooltipResume': '继续下载',
    'queue.tooltipRetry': '重试下载',
    'queue.errorFallback': '下载失败',
    'queue.noFileToLocate': '这个任务还没有生成文件，无法定位',
    'queue.openFolderFailed': '无法打开所在文件夹，文件可能已被移动或删除',
    'queue.storage': '存储空间',

    // ===== 下载视图 =====
    'download.title': '全平台视频下载',
    'download.subtitle': '输入链接即刻解析高清数字资产',
    'download.extracting': '正在提取视频元数据...',
    'download.elapsed': '已用 {seconds} 秒',
    'download.usuallySeconds': '通常需要几秒',
    'download.invalidLink': '请输入有效的链接',
    'download.badProtocol': '不支持的协议: {protocol}',
    'download.badUrl': '无法解析的 URL: {url}',
    'download.parseFailed': '解析失败：{message}',
    'download.unknownError': '未知错误',

    // ===== 链接输入 =====
    'url.placeholder': '在此处粘贴需要解析的视频链接...',
    'url.paste': '粘贴链接',
    'url.parse': '解析视频信息',
    'url.parsing': '解析中...',
    'url.youtubeCookieTitle': 'YouTube 视频需要 Cookie 才能下载',
    'url.youtubeCookieBody': '由于 YouTube 的限制，需安装 Chrome 插件',
    'url.youtubeCookieSteps': '导出 cookies 文件命名为 cookies.txt，然后在设置中导入并且需要经常更新 cookies.txt。',
    'url.viewTutorial': '查看详细教程',
    'url.bilibiliCookieTitle': 'B站视频需要 Cookie 才能下载',
    'url.bilibiliCookieBody': '由于 B站的限制，需要导入 cookies.txt 文件才能下载完整视频。',
    'url.goImportCookie': '去设置导入 Cookie',

    // ===== 格式选择 =====
    'formats.title': '解析结果预览',
    'formats.videoHeader': '视频格式 (MP4) - 共 {count} 个',
    'formats.audioHeader': '纯音频格式 - 共 {count} 个',
    'formats.trackHeader': '音频轨道 - 共 {count} 个',
    'formats.subtitleHeader': '字幕 - 共 {count} 个',
    'formats.unknownSize': '未知大小',
    'formats.sizeUnknown': '大小未知',
    'download.startDownload': '立即下载所选资源',
    'download.downloadAudio': '下载纯音频',
    'download.downloadSubtitle': '下载字幕',
    'download.downloading': '正在下载...',

    // ===== 下载历史 =====
    'history.title': '下载历史',
    'history.subtitle': '查看和管理已下载的视频',
    'history.clearAll': '清空历史',
    'history.empty': '暂无下载记录',
    'history.emptyHint': '下载的视频将显示在这里',
    'history.fileMissing': '本地文件不存在',
    'history.playFile': '播放文件',
    'history.openFile': '打开文件',
    'history.openFolder': '打开所在文件夹',
    'history.deleteRecord': '删除记录',
    'history.confirmClear': '确定要清空所有下载历史吗？',

    // ===== 设置 =====
    'settings.title': '设置',
    'settings.language': '界面语言',
    'settings.languageHint': '选择「跟随系统」时按操作系统语言自动切换。',
    'settings.languageAuto': '跟随系统',
    'settings.downloadDir': '默认下载目录',
    'settings.filenameTemplate': '文件名模板',
    'settings.filenameTemplateHint': '%(title)s 标题 · %(id)s ID · %(uploader)s 上传者',
    'settings.quality': '画质偏好',
    'settings.qualityBest': '最佳画质（推荐）',
    'settings.quality1080': '1080P 高清',
    'settings.quality720': '720P 标清',
    'settings.quality480': '480P 流畅',
    'settings.tabDownload': '下载',
    'settings.tabAcceleration': '加速',
    'settings.tabCookies': 'Cookies',
    'settings.tabProxy': '代理',
    'settings.tabDeps': '运行依赖',
    'settings.tabUpdate': '更新',
    'settings.saved': '设置已保存',
    'settings.enterProxyFirst': '请先输入代理地址',
    'settings.proxyUnavailable': '代理不可用',
    'settings.proxyTestFailed': '测试失败: {message}',

    // ===== 加速 =====
    'accel.title': '下载加速',
    'accel.maxConnections': '每个任务的最大连接数',
    'accel.aria2Path': 'aria2c 路径',
    'accel.aria2Auto': '自动检测',
    'accel.selectAria2': '选择 aria2c',
    'accel.detectAria2': '检测 aria2c',
    'accel.detectFailed': '检测失败，使用内置下载器',

    // ===== Cookie 设置 =====
    'cookies.mode': 'Cookie 模式',
    'cookies.autoTitle': '自动读取浏览器 Cookie',
    'cookies.autoHint': '从 Chrome/Edge/Safari 自动读取登录状态',
    'cookies.manualTitle': '手动导入 Cookie 文件',
    'cookies.manualHint': '使用 Get cookies.txt 扩展导出',
    'cookies.file': 'Cookie 文件',
    'cookies.filePlaceholder': '选择 cookies.txt',
    'cookies.usage': '用于抖音、B站、YouTube 等需要登录的平台',

    // ===== 代理 =====
    'proxy.label': '代理地址',
    'proxy.hint': '支持 http/https/socks5。保存后立即生效，无需重启。',

    // ===== 更新设置 =====
    'updateSettings.autoCheck': '启动时自动检查更新',
    'updateSettings.autoCheckHint': '启动 3 秒后向 GitHub Releases 请求一次。关闭后不再自动检查，也不会在退出时自动安装；「关于」页的手动「检查更新」仍然可用。',
    'updateSettings.autoDownload': '发现新版本时自动下载',
    'updateSettings.autoDownloadHint': '开启后自动下载安装包（仍需你点「立即安装」）。关闭时只提示有新版本，下载由你决定 —— 移动网络或计费流量下建议关闭。',
    'updateSettings.manualHint': '手动检查更新在「关于软件」页 —— 那里已有入口，不在此重复。',

    // ===== 运行依赖 =====
    'deps.ready': '运行依赖已就绪',
    'deps.missing': '缺少必需的运行依赖',
    'deps.reusing': '正在复用本机已安装的组件，无需内置二进制。',
    'deps.managedCount': '其中 {count} 项由 Keep Video 下载托管。',
    'deps.willDownload': 'Keep Video 会优先使用系统已安装的版本，找不到时由你点击按钮下载。',
    'deps.recheck': '重新检测',
    'deps.checking': '检测中...',
    'deps.optional': '可选',
    'deps.notFound': '未找到',
    'deps.download': '下载',
    'deps.update': '更新',
    'deps.upToDate': '已是最新',
    'deps.system': '系统自带',
    'deps.downloading': '下载中...',
    'deps.downloadMissing': '下载缺失的依赖',
    'deps.cancelDownload': '取消下载',
    'deps.openInstallDir': '打开安装目录',
    'deps.outdatedHint': '版本过旧，将下载 {version}',
    'deps.installHint': '下载并安装到 Keep Video 托管目录',
    'deps.versionHint': '当前 {current}，清单要求 {required}',
    'deps.manualTitle': '手动指定可执行文件（进阶）',
    'deps.manualHint': '自动检测不到，或想固定使用某个版本时，可在此指定绝对路径。留空则自动检测。',
    'deps.manualPlaceholder': '留空则自动检测',
    'deps.applyAndRecheck': '应用并重新检测',

    // ===== 依赖引导弹窗 =====
    'depsPrompt.title': '需要下载运行依赖',
    'depsPrompt.body': 'Keep Video 不再内置 yt-dlp / ffmpeg，会优先使用本机已安装的版本。当前缺少：',
    'depsPrompt.downloading': '正在下载 {tool}...',
    'depsPrompt.orInstall': '也可以自行安装后点「重新检测」：',
    'depsPrompt.openDir': '打开安装目录',
    'depsPrompt.downloadAndContinue': '下载并继续',

    // ===== Cookie 引导 =====
    'cookieGuide.title': '为什么需要 Cookie',
    'cookieGuide.intro': 'YouTube 对未登录请求做了限制，带上浏览器的登录态后即可正常解析与下载。',
    'cookieGuide.recommended': '推荐',
    'cookieGuide.autoTitle': '让 Keep Video 自动读取浏览器 Cookie',
    'cookieGuide.autoStep1': '先在浏览器里登录 YouTube',
    'cookieGuide.autoStep2': '打开「设置 → Cookies」，Cookie 模式选择「自动读取浏览器 Cookie」',
    'cookieGuide.autoStep3': '然后回到这里重新解析一次即可，无需手动导出任何文件',
    'cookieGuide.autoNote': 'Keep Video 会自动尝试机器上已安装的浏览器（Chrome / Edge / Firefox / Safari / Brave），读到后导出快照并复用，解析与下载用的是同一份登录态。可在「设置 → Cookies」查看当前用的是哪个来源。',
    'cookieGuide.ifFail': '如果自动读取失败',
    'cookieGuide.failBrowserRunning': '浏览器正在运行：完全退出该浏览器后重试（Chrome / Edge 会锁住 Cookie 数据库）',
    'cookieGuide.failSafari': 'macOS 上的 Safari：需要授予 Keep Video「完全磁盘访问」权限（系统设置 → 隐私与安全性 → 完全磁盘访问）',
    'cookieGuide.failWindowsChrome': 'Windows 上的 Chrome：运行时 Cookie 被 App-Bound 加密且数据库被锁，建议改用 Firefox，或采用下方的手动方式',
    'cookieGuide.manualTitle': '手动导入 cookies.txt',
    'cookieGuide.manualStepInstall': '在浏览器中安装扩展',
    'cookieGuide.manualStepExport': '打开 youtube.com 并确保已登录，用扩展导出 Netscape 格式的 cookies.txt',
    'cookieGuide.manualStepImport': '打开「设置 → Cookies」，模式改为「手动导入 Cookie 文件」并选择刚导出的文件',
    'cookieGuide.expireNote': 'Cookie 会过期，失效后需要重新导出。如果你经常遇到失效，用自动读取会更省事。',
    'cookieGuide.openSettings': '打开 Cookie 设置',

    // ===== 错误弹窗 =====
    'error.title': '出错了',
    'error.warning': '注意',
    'error.info': '提示',
    'error.showDetail': '查看错误详情',
    'error.hideDetail': '收起错误详情',
    'error.copyDetail': '复制错误信息',
    'error.submitIssue': '提交 Issue',
    'error.acknowledge': '知道了',

    // ===== 关于 =====
    'about.title': '关于',
    'about.checkUpdate': '检查更新',
    'about.intro': '开源视频下载工具，基于 yt-dlp，支持抖音、B站、YouTube 等平台。',
    'about.feedback': '问题反馈',
    'about.feedbackHint': '提交建议或报告问题',
    'about.contributors': '贡献者',
    'about.openSource': '开源组件',
    'about.homepage': '主页',
    'about.techStack': '技术栈',
    'about.license': '开源协议',
    'about.support': '支持 Keep Video',
    'about.supportHint': '如果这个工具对你有帮助，欢迎请作者喝杯咖啡 ☕',
    'about.showDonate': '显示赞赏码',
    'about.hideDonate': '收起赞赏码',
    'about.donateAlt': '微信赞赏码',
    'about.donateCaption': '微信扫码赞赏 — 给 Black Cat 赞赏',

    // ===== 更新弹窗 =====
    'update.title': '软件更新',
    'update.available': '新版本 v{new} 可用 · 当前 v{current}',
    'update.current': '当前版本 v{current}',
    'update.checking': '正在检查更新...',
    'update.upToDate': '已是最新版本',
    'update.noUpdate': 'Keep Video v{current} 暂无更新',
    'update.manualReason': '当前安装方式不支持自动更新，请前往发布页下载',
    'update.manualSuggestion': '建议更新以获得最新功能和安全修复',
    'update.whatsNew': '更新内容',
    'update.noNotes': '暂无更新说明',
    'update.downloading': '正在下载 v{new}',
    'update.doNotClose': '下载过程中请勿关闭应用',
    'update.downloaded': '下载完成',
    'update.ready': '新版本 v{new} 已准备就绪',
    'update.readyHint': '点击“重启并安装”完成更新，应用将自动重新打开',
    'update.later': '稍后',
    'update.goToDownload': '前往下载页',
    'update.downloadUpdate': '下载更新',
    'update.restartLater': '稍后重启',
    'update.restartAndInstall': '重启并安装',
    'update.done': '完成',

    // ===== 下载错误（来自 friendlyDownloadError 与主进程文案） =====
    'err.forbiddenLogin': '站点拒绝下载（403）：该视频需要登录，请在「设置 → Cookies」配置后重试',
    'err.forbidden': '站点拒绝下载（403）：可能是访问过于频繁或需要登录。稍后重试，或在「设置 → Cookies」配置 Cookie',
    'err.rateLimited': '请求过于频繁（429）：请等待几分钟后重试',
    'err.diskFull': '磁盘空间不足',
    'err.permission': '没有写入权限，请检查下载目录',
    'err.network': '网络连接中断，请重试',
    'err.pauseFailed': '未能确认下载已停止，请再次暂停后重试',
    'err.unreachable': '无法访问该站点：请检查网络连接，或在「设置 → 代理」中配置代理',
    'err.ffmpeg': 'FFmpeg 合并失败：请检查「设置 → 运行依赖」中的 ffmpeg',
    'err.privateVideo': '该视频需要登录才能访问',
    'err.videoUnavailable': '视频不可用（可能已删除或限制地区）',

    // 右键菜单
    'ctx.cut': '剪切',
    'ctx.copy': '复制',
    'ctx.paste': '粘贴',
    'ctx.delete': '删除',
    'ctx.selectAll': '全选',

    // 依赖来源
    'deps.sourceSystem': '系统安装',
    'deps.sourceManaged': 'Keep Video 托管',
    'deps.sourceManual': '手动指定',
    'deps.sourceScanned': '扫描发现',
    'deps.downloadedSize': '已下载 {size}',
    'deps.retrying': '网络不稳定，正在重试...',
    'deps.installedNotice': '{tool} 安装完成',
    'deps.downloadFailed': '依赖下载失败',
    'deps.checkFailed': '依赖检测失败',
    'deps.readyNotice': '依赖已就绪',

    // 更新流程状态
    'update.errCheck': '检查失败',
    'update.errDownload': '下载失败',
    'update.errInstall': '安装失败',
    'update.errGeneric': '更新失败',
    'update.errCheckNetwork': '检查更新失败，请检查网络连接',
    'update.preparing': '准备下载...',

    // 关于页技术栈
    'about.techGo': '依赖边车：探测并复用系统已安装的 yt-dlp / ffmpeg',
    'about.techNotBundled': '不随安装包分发，运行时解析',
    'err.ytdlpMissing': '未找到可用的 yt-dlp',
    'err.depMissing': '未找到可用的 {kind}，请在「设置 → 运行依赖」中下载后重试',
  },
  'en-US': {
    'web.clipboardFailed': "Clipboard access failed. Paste or type directly into the field.",
    'web.replaceExample': "Replace your current link with the example?",
    'web.expiresAt': "Available until {time}",
    'web.expired': "This file has expired. Parse the link again.",
    'web.uploading': "Saving file",
    'web.parseAgain': "Parse again",
    'web.desktop': "Use desktop app",
    'web.cancelTask': "Cancel task",
    'web.error.busy': "The service is busy. Try again shortly.",
    'web.error.parse-quota': "This session's parsing allowance is used up. Wait for it to recover; refreshing or reconnecting does not reset it.",
    'web.error.download-quota': "This session's download allowance for the past 24 hours is used up. Deleting old tasks does not reset it.",
    'web.retryAfter': "Try again in {seconds} seconds.",
    'web.retryIn': "Retry in {seconds}s",
    'web.youtubeLimit': "YouTube may require source-site verification. Public links are not guaranteed to work online.",
    'web.error.queue-full': "The task limit was reached. Wait or delete old tasks.",
    'web.error.parse-required': "The parse result expired. Parse the link again.",
    'web.error.timeout': "The task timed out. Try a shorter video or lower quality.",
    'web.error.too-large': "The file exceeds the size limit. Choose lower quality.",
    'web.error.storage': "The server could not save the file. Try again later.",
    'web.error.stopping': "The service is stopping. Try again shortly.",
    'web.error.interrupted': "The service restarted. Parse the link again.",
    'web.error.stop-failed': "The task has not stopped. Try again shortly.",
    'web.error.content-blocked': "This service does not provide adult content downloads.",
    'web.error.moderation-unavailable': "Content review is temporarily unavailable. Parse again later. Files are available only after review.",
    'web.privacy': "To improve the service, we store de-identified actions and download results on this server for up to 30 days, without video links or titles. When content review is enabled, relevant text, thumbnails and sampled video frames are sent to OpenAI.",
    'web.inputLabel': "Video link",
    'web.example': "Try an example",
    'web.exampleHint': "An X / Twitter video is ready. Parse it, or paste your own link.",
    'web.inputHint': "Use a public video page or media link that does not require sign-in.",
    'web.parse': "Parse link",
    'web.connectFailed': "Cannot connect to the online service. Please try again shortly.",
    'web.disconnected': "Connection lost. Reconnecting; server tasks may still be running.",
    'web.requestFailed': "The request could not be completed. Try again later or use another public link.",
    'web.about': "Keep Video lets you save video, audio and subtitles in your browser. Use public links without installing an app or creating an account. Available formats depend on the source.",
    'web.support': "Help and contact",
    'web.supportHint': "Need a hand? Read the guides or contact us by email.",
    'web.guides': "Read the guides",
    'web.formatHint': "Choose a format from the source, then start the download.",
    'web.parse.unsupported-url': "This site or link type is not supported.",
    'web.parse.invalid-url': "Please enter a valid public link.",
    'web.parse.runtime-unavailable': "The download service is temporarily unavailable. Please try again later.",
    'web.parse.format-unavailable': "No downloadable formats were found. Try another public link.",
    'web.parse.page-reload': "The source did not return video information. Please try again later.",
    'web.parse.challenge-failed': "The source requires verification. This link is currently unavailable online.",
    'web.parse.verification-required': "The source requires a human check that the online service cannot complete. Repeated retries of the same link will not remove this restriction.",
    'web.parse.authentication': "This content requires sign-in. Use a public link, or configure your own login in the desktop app.",
    'web.parse.access-denied': "The source refused access. Try again later or use another link.",
    'web.parse.network': "The source connection failed or timed out. Please try again.",
    'web.parse.not-found': "The video is unavailable, removed or region-restricted.",
    'web.parse.rate-limit': "The source is receiving too many requests. Please try again later.",
    'web.parse.unknown': "This link could not be parsed. Retry or try another public link.",
    'web.home': 'Home',
    'web.language': '中文',
    'web.save': 'Save to device',
    'web.tasks': 'Tasks in this browser',
    'web.status.pending': 'Queued',
    'web.status.downloading': 'Processing',
    'web.status.completed': 'Ready to save',
    'web.status.error': 'Failed; parse again',
    'web.status.paused': "Cancelled; parse again",
    'web.subtitle': 'Parse and download video, audio and subtitles online',
    // ===== Common =====
    'common.cancel': 'Cancel',
    'common.confirm': 'OK',
    'common.save': 'Save',
    'common.close': 'Close',
    'common.retry': 'Retry',
    'common.refresh': 'Refresh',
    'common.copy': 'Copy',
    'common.copied': 'Copied',
    'common.open': 'Open',
    'common.delete': 'Delete',
    'common.unknown': 'Unknown',
    'common.loading': 'Loading...',
    'common.select': 'Choose',
    'common.clear': 'Clear',
    'common.failed': 'Failed',
    'common.test': 'Test',
    'common.testing': 'Testing',
    'common.optional': 'Optional',
    'common.apply': 'Apply',

    // ===== Header navigation =====
    'nav.download': 'Download',
    'queue.title': 'Task queue',
    'nav.history': 'History',
    'nav.about': 'About',
    'nav.settings': 'Settings',

    // ===== Task queue =====
    'queue.activeCount': '{count} active',
    'queue.queuedCount': '{count} queued',
    'queue.empty': 'No download tasks',
    'queue.emptyHint': 'Parse a video and hit Download to add one',
    'queue.statusPending': 'Waiting...',
    'queue.statusMerging': 'Merging audio and video...',
    'queue.statusDownloading': 'Downloading...',
    'queue.statusPaused': 'Paused',
    'queue.tooltipPause': 'Pause download',
    'queue.tooltipResume': 'Resume download',
    'queue.tooltipRetry': 'Retry download',
    'queue.errorFallback': 'Download failed',
    'queue.noFileToLocate': 'This task has no file yet, nothing to locate',
    'queue.openFolderFailed': 'Could not open the folder — the file may have been moved or deleted',
    'queue.storage': 'Storage',

    // ===== Download view =====
    'download.title': 'Download videos from anywhere',
    'download.subtitle': 'Paste a link to grab it in high quality',
    'download.extracting': 'Extracting video metadata...',
    'download.elapsed': '{seconds}s elapsed',
    'download.usuallySeconds': 'usually a few seconds',
    'download.invalidLink': 'Please enter a valid link',
    'download.badProtocol': 'Unsupported protocol: {protocol}',
    'download.badUrl': 'Could not parse URL: {url}',
    'download.parseFailed': 'Parsing failed: {message}',
    'download.unknownError': 'Unknown error',

    // ===== URL input =====
    'url.placeholder': 'Paste the video link you want to download...',
    'url.paste': 'Paste link',
    'url.parse': 'Parse video info',
    'url.parsing': 'Parsing...',
    'url.youtubeCookieTitle': 'YouTube videos need cookies to download',
    'url.youtubeCookieBody': 'YouTube limits anonymous requests, so a browser extension is needed',
    'url.youtubeCookieSteps': 'Export a cookies file named cookies.txt, import it in Settings, and refresh it often.',
    'url.viewTutorial': 'View the tutorial',
    'url.bilibiliCookieTitle': 'Bilibili videos need cookies to download',
    'url.bilibiliCookieBody': 'Bilibili requires a cookies.txt file to download the full video.',
    'url.goImportCookie': 'Import cookies in Settings',

    // ===== Format selection =====
    'formats.title': 'Parse result',
    'formats.videoHeader': 'Video formats (MP4) — {count} available',
    'formats.audioHeader': 'Audio-only formats — {count} available',
    'formats.trackHeader': 'Audio tracks — {count} available',
    'formats.subtitleHeader': 'Subtitles — {count} available',
    'formats.unknownSize': 'Size unknown',
    'formats.sizeUnknown': 'Size unknown',
    'download.startDownload': 'Download selected',
    'download.downloadAudio': 'Download audio',
    'download.downloadSubtitle': 'Download subtitles',
    'download.downloading': 'Downloading...',

    // ===== History =====
    'history.title': 'Download history',
    'history.subtitle': 'View and manage your downloads',
    'history.clearAll': 'Clear history',
    'history.empty': 'No downloads yet',
    'history.emptyHint': 'Downloaded videos show up here',
    'history.fileMissing': 'Local file missing',
    'history.playFile': 'Play file',
    'history.openFile': 'Open file',
    'history.openFolder': 'Open containing folder',
    'history.deleteRecord': 'Delete record',
    'history.confirmClear': 'Clear all download history?',

    // ===== Settings =====
    'settings.title': 'Settings',
    'settings.language': 'Interface language',
    'settings.languageHint': '“Follow system” switches automatically based on your OS language.',
    'settings.languageAuto': 'Follow system',
    'settings.downloadDir': 'Default download folder',
    'settings.filenameTemplate': 'Filename template',
    'settings.filenameTemplateHint': '%(title)s title · %(id)s ID · %(uploader)s uploader',
    'settings.quality': 'Preferred quality',
    'settings.qualityBest': 'Best quality (recommended)',
    'settings.quality1080': '1080P HD',
    'settings.quality720': '720P',
    'settings.quality480': '480P',
    'settings.tabDownload': 'Download',
    'settings.tabAcceleration': 'Speed',
    'settings.tabCookies': 'Cookies',
    'settings.tabProxy': 'Proxy',
    'settings.tabDeps': 'Dependencies',
    'settings.tabUpdate': 'Updates',
    'settings.saved': 'Settings saved',
    'settings.enterProxyFirst': 'Enter a proxy address first',
    'settings.proxyUnavailable': 'Proxy unavailable',
    'settings.proxyTestFailed': 'Test failed: {message}',

    // ===== Acceleration =====
    'accel.title': 'Download acceleration',
    'accel.maxConnections': 'Max connections per task',
    'accel.aria2Path': 'aria2c path',
    'accel.aria2Auto': 'Auto-detect',
    'accel.selectAria2': 'Choose aria2c',
    'accel.detectAria2': 'Detect aria2c',
    'accel.detectFailed': 'Detection failed, using the built-in downloader',

    // ===== Cookie settings =====
    'cookies.mode': 'Cookie mode',
    'cookies.autoTitle': 'Read browser cookies automatically',
    'cookies.autoHint': 'Reads the login state from Chrome/Edge/Safari',
    'cookies.manualTitle': 'Import a cookie file manually',
    'cookies.manualHint': 'Export with the Get cookies.txt extension',
    'cookies.file': 'Cookie file',
    'cookies.filePlaceholder': 'Choose cookies.txt',
    'cookies.usage': 'Used for Douyin, Bilibili, YouTube and other platforms that require login',

    // ===== Proxy =====
    'proxy.label': 'Proxy address',
    'proxy.hint': 'Supports http/https/socks5. Takes effect immediately after saving — no restart needed.',

    // ===== Update settings =====
    'updateSettings.autoCheck': 'Check for updates on startup',
    'updateSettings.autoCheckHint': 'Asks GitHub Releases once, 3 seconds after launch. When off, it neither checks automatically nor installs on quit; the manual “Check for updates” on the About page still works.',
    'updateSettings.autoDownload': 'Download new versions automatically',
    'updateSettings.autoDownloadHint': 'Downloads the installer automatically (you still click “Install now”). When off you are only notified — recommended on metered connections.',
    'updateSettings.manualHint': 'Manual update checks live on the About page — no need to duplicate that entry point here.',

    // ===== Runtime dependencies =====
    'deps.ready': 'Runtime dependencies ready',
    'deps.missing': 'Required runtime dependencies missing',
    'deps.reusing': 'Reusing components already installed on this machine — no bundled binaries.',
    'deps.managedCount': '{count} of them are downloaded and managed by Keep Video.',
    'deps.willDownload': 'Keep Video prefers versions already installed on your system, and only downloads when none is found.',
    'deps.recheck': 'Check again',
    'deps.checking': 'Checking...',
    'deps.optional': 'Optional',
    'deps.notFound': 'Not found',
    'deps.download': 'Download',
    'deps.update': 'Update',
    'deps.upToDate': 'Up to date',
    'deps.system': 'System install',
    'deps.downloading': 'Downloading...',
    'deps.downloadMissing': 'Download missing dependencies',
    'deps.cancelDownload': 'Cancel download',
    'deps.openInstallDir': 'Open install folder',
    'deps.outdatedHint': 'Outdated — will download {version}',
    'deps.installHint': 'Download and install into the Keep Video managed folder',
    'deps.versionHint': 'Current {current}, manifest requires {required}',
    'deps.manualTitle': 'Specify an executable manually (advanced)',
    'deps.manualHint': 'Use this to pin an absolute path when auto-detection fails or you want a specific version. Leave empty to auto-detect.',
    'deps.manualPlaceholder': 'Leave empty to auto-detect',
    'deps.applyAndRecheck': 'Apply and check again',

    // ===== Deps prompt modal =====
    'depsPrompt.title': 'Runtime dependencies needed',
    'depsPrompt.body': 'Keep Video no longer bundles yt-dlp / ffmpeg and prefers the versions installed on your machine. Currently missing:',
    'depsPrompt.downloading': 'Downloading {tool}...',
    'depsPrompt.orInstall': 'You can also install it yourself and hit “Check again”:',
    'depsPrompt.openDir': 'Open install folder',
    'depsPrompt.downloadAndContinue': 'Download and continue',

    // ===== Cookie guide =====
    'cookieGuide.title': 'Why cookies are needed',
    'cookieGuide.intro': 'YouTube restricts anonymous requests; with your browser’s login state it parses and downloads normally.',
    'cookieGuide.recommended': 'Recommended',
    'cookieGuide.autoTitle': 'Let Keep Video read browser cookies automatically',
    'cookieGuide.autoStep1': 'Sign in to YouTube in your browser first',
    'cookieGuide.autoStep2': 'Open Settings → Cookies and set the mode to “Read browser cookies automatically”',
    'cookieGuide.autoStep3': 'Come back here and parse again — no file to export by hand',
    'cookieGuide.autoNote': 'Keep Video tries the browsers installed on your machine (Chrome / Edge / Firefox / Safari / Brave), exports a snapshot and reuses it, so parsing and downloading share one login state. Check Settings → Cookies to see which source is in use.',
    'cookieGuide.ifFail': 'If automatic reading fails',
    'cookieGuide.failBrowserRunning': 'Browser is running: quit it completely and retry (Chrome / Edge lock the cookie database)',
    'cookieGuide.failSafari': 'Safari on macOS: grant Keep Video “Full Disk Access” (System Settings → Privacy & Security → Full Disk Access)',
    'cookieGuide.failWindowsChrome': 'Chrome on Windows: cookies are App-Bound encrypted and the database is locked while running — use Firefox instead, or the manual route below',
    'cookieGuide.manualTitle': 'Import cookies.txt manually',
    'cookieGuide.manualStepInstall': 'Install the extension in your browser',
    'cookieGuide.manualStepExport': 'Open youtube.com, make sure you are signed in, and export a Netscape-format cookies.txt with the extension',
    'cookieGuide.manualStepImport': 'Open Settings → Cookies, switch the mode to “Import a cookie file manually” and pick the exported file',
    'cookieGuide.expireNote': 'Cookies expire and must be re-exported. If that happens often, automatic reading is less hassle.',
    'cookieGuide.openSettings': 'Open cookie settings',

    // ===== Error modal =====
    'error.title': 'Something went wrong',
    'error.warning': 'Heads up',
    'error.info': 'Notice',
    'error.showDetail': 'Show error details',
    'error.hideDetail': 'Hide error details',
    'error.copyDetail': 'Copy error details',
    'error.submitIssue': 'Report an issue',
    'error.acknowledge': 'Got it',

    // ===== About =====
    'about.title': 'About',
    'about.checkUpdate': 'Check for updates',
    'about.intro': 'An open-source video downloader built on yt-dlp, supporting Douyin, Bilibili, YouTube and more.',
    'about.feedback': 'Feedback',
    'about.feedbackHint': 'Send a suggestion or report a problem',
    'about.contributors': 'Contributors',
    'about.openSource': 'Open source components',
    'about.homepage': 'Homepage',
    'about.techStack': 'Tech stack',
    'about.license': 'License',
    'about.support': 'Support Keep Video',
    'about.supportHint': 'If this tool helps you, consider buying the author a coffee ☕',
    'about.showDonate': 'Show donation code',
    'about.hideDonate': 'Hide donation code',
    'about.donateAlt': 'WeChat donation code',
    'about.donateCaption': 'Scan with WeChat to tip Black Cat',

    // ===== Update modal =====
    'update.title': 'Software update',
    'update.available': 'v{new} is available · you have v{current}',
    'update.current': 'Current version v{current}',
    'update.checking': 'Checking for updates...',
    'update.upToDate': 'You are up to date',
    'update.noUpdate': 'Keep Video v{current} has no updates',
    'update.manualReason': 'This installation method cannot auto-update — download it from the releases page',
    'update.manualSuggestion': 'Updating gets you the latest features and security fixes',
    'update.whatsNew': "What's new",
    'update.noNotes': 'No release notes',
    'update.downloading': 'Downloading v{new}',
    'update.doNotClose': 'Do not close the app while downloading',
    'update.downloaded': 'Download complete',
    'update.ready': 'v{new} is ready',
    'update.readyHint': 'Click “Restart and install” to finish — the app will reopen automatically',
    'update.later': 'Later',
    'update.goToDownload': 'Go to download page',
    'update.downloadUpdate': 'Download update',
    'update.restartLater': 'Restart later',
    'update.restartAndInstall': 'Restart and install',
    'update.done': 'Done',

    // ===== Download errors (from friendlyDownloadError and main-process strings) =====
    'err.forbiddenLogin': 'Site refused the download (403): this video needs a login — configure cookies under Settings → Cookies and retry',
    'err.forbidden': 'Site refused the download (403): possibly too many requests or a login is required. Retry later, or configure cookies under Settings → Cookies',
    'err.rateLimited': 'Too many requests (429): wait a few minutes and retry',
    'err.diskFull': 'Not enough disk space',
    'err.permission': 'No write permission — check the download folder',
    'err.network': 'Connection interrupted, please retry',
    'err.pauseFailed': 'Could not confirm the download has stopped. Pause it again before retrying.',
    'err.unreachable': 'Cannot reach the site: check your connection or set a proxy under Settings → Proxy',
    'err.ffmpeg': 'FFmpeg merge failed: check ffmpeg under Settings → Runtime dependencies',
    'err.privateVideo': 'This video requires a login',
    'err.videoUnavailable': 'Video unavailable (removed or region-restricted)',

    // Context menu
    'ctx.cut': 'Cut',
    'ctx.copy': 'Copy',
    'ctx.paste': 'Paste',
    'ctx.delete': 'Delete',
    'ctx.selectAll': 'Select all',

    // Dependency source
    'deps.sourceSystem': 'System install',
    'deps.sourceManaged': 'Managed by Keep Video',
    'deps.sourceManual': 'Manual path',
    'deps.sourceScanned': 'Found by scan',
    'deps.downloadedSize': '{size} downloaded',
    'deps.retrying': 'Network unstable, retrying...',
    'deps.installedNotice': '{tool} installed',
    'deps.downloadFailed': 'Dependency download failed',
    'deps.checkFailed': 'Dependency check failed',
    'deps.readyNotice': 'Dependencies ready',

    // Update flow status
    'update.errCheck': 'Check failed',
    'update.errDownload': 'Download failed',
    'update.errInstall': 'Install failed',
    'update.errGeneric': 'Update failed',
    'update.errCheckNetwork': 'Update check failed — check your network connection',
    'update.preparing': 'Preparing download...',

    // About page tech stack
    'about.techGo': 'Sidecar: detects and reuses the yt-dlp / ffmpeg already on your system',
    'about.techNotBundled': 'Not bundled — resolved at runtime',
    'err.ytdlpMissing': 'yt-dlp not found',
    'err.depMissing': '{kind} not found — download it under Settings → Runtime dependencies, then retry',
  },
}

/** 供 lint:i18n 与测试使用的只读词条表 */
export function allMessages() {
  return messages
}

/** 探测系统语言：只有明确是中文时才用中文，其余一律英文 */
export function detectSystemLocale(): Locale {
  const langs = [
    ...(typeof navigator !== 'undefined' ? navigator.languages || [] : []),
    typeof navigator !== 'undefined' ? navigator.language : '',
  ].filter(Boolean) as string[]
  for (const lang of langs) {
    const lower = lang.toLowerCase()
    if (lower.startsWith('zh')) return 'zh-CN'
    if (lower.startsWith('en')) return 'en-US'
  }
  // 默认英文：README 以英文为默认、官网双语、有海外用户，
  // 让中文用户看到英文界面的代价，小于让海外用户看到纯中文界面。
  return 'en-US'
}

const currentLocale = ref<Locale>('zh-CN')

/** 当前语言（只读，改语言请用 setLocale） */
export const locale = computed(() => currentLocale.value)

/** 设置界面语言 */
export function setLocale(next: Locale): void {
  currentLocale.value = next
}

/**
 * 取词条。
 *
 * 缺失时先回退英文，再回退中文与键名，避免显示 `queue.title`
 * 这种原始键名——后者会让用户以为界面坏了。
 */
export function t(key: string, params?: Record<string, string | number | undefined>): string {
  const table = messages[currentLocale.value] || {}
  let text = table[key] ?? messages['en-US'][key] ?? messages['zh-CN'][key] ?? key
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      // undefined 渲染成空串而不是字面量 "undefined"——版本号缺失时
      // 界面上出现 "当前 undefined" 比留空更糟。
      text = text.split(`{${name}}`).join(value === undefined ? '' : String(value))
    }
  }
  return text
}

/**
 * 解析「跟随系统」设置。
 *
 * `AppSettings.language` 存 'auto' | 'zh-CN' | 'en-US'；
 * 'auto' 时按系统语言决定。返回具体的 locale 供 setLocale 使用。
 */
export function resolveLocale(setting: string | undefined): Locale {
  if (setting === 'zh-CN' || setting === 'en-US') return setting
  return detectSystemLocale()
}

/** 浏览器构建注册额外七种语言，桌面构建无需携带这些词条。 */
export function registerWebMessages(tables: Partial<Record<Locale, Record<string, string>>>): void {
  Object.assign(messages, tables)
}
