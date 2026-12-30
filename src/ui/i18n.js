// Interface copy only. Captured content, task fields and profile JSON are never translated.
const entries = `
Multica-AI · 未配置|Multica-AI · Not configured
Issues处理工作台|Issues workspace
打开 Multica|Open Multica
刷新连接|Refresh connection
关闭面板|Close panel
工作台栏目|Workspace tabs
信息捕获|Capture
AI任务创建|Create task
AI 任务看板|AI tasks
设置|Settings
站点配置|Site profiles
自动捕获已暂停，已有内容与草稿仍保留，可继续手动填写或在捕获设置中恢复。|Automatic capture is paused. Existing content and drafts are kept. You can enter details manually or resume capture in Settings.
待捕获|Ready to capture
选择崩溃记录|Select crash report
堆栈 TXT 版本|Stack trace TXT
精简版|Summary
完整版|Full
精简版优先保留符号化堆栈，最多两种堆栈、每种前 40 行；完整版会上传捕获到的全部堆栈。|Summary keeps up to 40 lines from each of two symbolicated stacks. Full uploads every captured stack.
先在网页中选中需要的可见文字，再点击捕获。仅在点击时读取选区，不监听接口或复制整页。|Select visible text on the page, then click Capture. Only your selection is read when you click.
捕获所选文字|Capture selection
任务标题草稿|Draft title
按当前页面重新生成|Regenerate from page
可直接填写，也可选择记录或捕获网页文字|Enter a title, select a record, or capture page text
任务描述草稿|Draft description
可直接填写任务描述；没有关联问题也能进入下一步。|Enter a description. You can continue without linking an issue.
已捕获附件 · 点击查看|Captured attachments · click to preview
确认问题与上下文|Review issue details
等待详情|Waiting for details
等待捕获 · 请打开一个 Bug 的详情|Waiting for capture · open a Bug detail page
选择 Bug|Select Bug
选择 Issue|Select issue
选择问题|Select issue
打开 Bug 详情后，内容会自动同步到这里。|Open a Bug detail page to sync its content here.
截图上传版本|Screenshot version
压缩版|Compressed
原图|Original
压缩版最长边不超过 2200 像素；点击下一步时生成并预览实际要上传的文件。无法压缩时请切换原图。|Compressed images are at most 2,200 px on the longest side. The upload is prepared and previewed when you continue. Choose Original if compression fails.
任务标题|Task title
可直接填写，或捕获 Bug 后自动填入|Enter a title or capture a Bug to fill it in
已生成 [BugDone] #编号 和末尾查重标记；点击下一步后可编辑，提交时不会改写。|Includes the [BugDone] number and duplicate check marker. You can edit it before submitting.
只读分享链接|Read-only share link
捕获项目 ID 和 Bug ID 后生成|Generated after capturing the project and Bug IDs
采用 BugDone 原生分享地址规则，已同步到下方预览。|Uses the BugDone share URL and appears in the preview below.
提交内容预览（可编辑）|Task content preview · editable
重新生成|Regenerate
可直接填写任务内容；捕获详情后也会自动生成。|Enter task details or capture a Bug to generate them.
手动导入 BugDone 响应|Import BugDone response
自动捕获不可用时，可导入列表或详情接口的响应。|If automatic capture is unavailable, import a list or detail API response.
BugDone 响应 JSON|BugDone response JSON
粘贴 Result / ReturnObj 格式 JSON，不要粘贴请求头或 Cookie|Paste Result / ReturnObj JSON without request headers or cookies
导入响应|Import response
快速创建|Quick create
新建空白任务|New blank task
任务描述|Task description
添加描述...|Add a description...
🔗 当前浏览页面|🔗 Current page
来源将随任务保存|The source page will be saved with this task
来源附件 · 查看或手动添加|Source attachments · preview or add
连接后可选择智能体接收任务|Connect to assign an agent
任务状态|Task status
◯ 待办|◯ To do
待整理|Backlog
进行中|In progress
待审核|In review
已完成|Done
已阻塞|Blocked
优先级|Priority
－ 无优先级|－ No priority
低|Low
中|Medium
高|High
紧急|Urgent
处理智能体|Agent
选择智能体|Select agent
项目|Project
无项目|No project
更多选项|More options
标签|Label
无标签|No label
开始日期|Start date
截止日期|Due date
添加本地附件|Add local attachment
智能体任务|Agent task
继续创建|Keep creating
创建任务 ↵|Create task ↵
更改会自动保存|Changes are saved automatically
恢复偏好默认值|Reset preferences
基础配置|Connection
API 服务根地址|API base URL
选择官方服务，或添加你自己的 Multica 服务。|Choose the official service or add your own Multica server.
添加自建服务器|Add custom server
添加|Add
访问令牌（API Token）|API token
用于连接 Multica，自动保存到脚本存储；修改后点击手动连接验证。|Used to connect to Multica. Saved automatically; click Connect to verify changes.
手动连接 / 刷新|Connect / refresh
自建服务器还需允许油猴或 Mac App 网络桥访问。|Custom servers must allow access from Tampermonkey or the Mac app network bridge.
任务默认配置|Task defaults
默认工作区|Default workspace
请先连接|Connect first
新任务使用这个工作区，可随时切换。|New tasks use this workspace. You can change it anytime.
默认项目|Default project
预先填入任务创建页，提交前仍可修改。|Prefilled when creating a task. You can change it before submitting.
默认处理智能体|Default agent
新任务默认指派给这位智能体。|New tasks are assigned to this agent by default.
默认标签|Default label
不指定标签|No label
新任务默认使用的标签，可留空。|Applied to new tasks. Leave blank for no label.
捕获设置|Capture settings
启用信息捕获|Enable capture
暂停自动捕获，保留已有内容与草稿；不改变各站点的启停状态。|Pause automatic capture while keeping content and drafts. Site switches stay unchanged.
站点捕获|Site capture
与站点配置中的开关共用状态；关闭总开关时，下面的站点不会自动捕获。|Shares switches with Site profiles. Sites do not capture while the main switch is off.
图片默认版本|Default image version
后续捕获默认使用的图片版本，单次任务仍可切换。|Used for future captures. You can change it per task.
压缩图|Compressed
日志默认版本|Default log version
后续捕获默认使用的日志版本；仅对支持日志精简的来源生效。|Used for future captures where log summaries are supported.
自动带入捕获附件|Add captured attachments
新草稿自动关联捕获的附件；关闭后仍可在任务页预览并手动添加，已有任务草稿不变。|Automatically add captured attachments to new drafts. You can still add them manually.
UI 设置|Appearance
语言/Language|语言/Language
选择工作台界面语言，立即生效。|Choose the workspace language. Changes apply immediately.
入口显示范围|Launcher visibility
隐藏入口时，仍可用快捷键或油猴菜单打开工作台。|Use the shortcut or Tampermonkey menu when the launcher is hidden.
仅匹配配置的页面（默认）|Matching pages (default)
所有 HTTPS 网页|All HTTPS pages
仅快捷键或菜单打开|Shortcut or menu only
打开／关闭任务面板快捷键|Panel shortcut
在当前网页按快捷键打开或关闭面板|Open or close the panel from the current page
当前任务面板快捷键|Current panel shortcut
修改|Change
恢复默认|Reset
主面板显示样式|Panel layout
选择工作台以侧边栏或浮窗方式显示|Choose a sidebar or floating panel.
侧边栏|Sidebar
浮窗|Floating
显示抽屉把手|Show drawer handle
仅侧边栏模式生效。打开面板后显示边缘把手，点击可收起或展开。|In sidebar mode, show a handle to collapse or expand the panel.
隐藏 BugDone 原有 AI 按钮|Hide BugDone AI button
隐藏页面内置的 AI 入口（openIntelligentTracking）|Hide the page's built-in AI button.
在 GitHub 查看项目|View project on GitHub
在 GitHub 查看 Site Multica Bridge 仓库|View Site Multica Bridge on GitHub
用于定义目标网站、适用页面和信息捕获规则，将捕获结果整理为 AI 任务的标题、内容和附件。内置配置可直接使用或调整；新增网站请先选择“新建配置”，再使用模板。|Define sites, pages, and capture rules to turn page content into task details and attachments. Edit a built-in profile or create a new one from a template.
内置站点配置|Built-in profiles
内置 · 已启用 · 查看规则|Built-in · Enabled · View rules
友盟 APM|Umeng APM
启用BugDone站点|Enable BugDone
启用友盟 APM站点|Enable Umeng APM
启用GitHub Issues站点|Enable GitHub Issues
导入声明式 JSON 配置，可为 HTTPS 网站指定列表页、详情页、接口和字段映射。配置不会执行网页脚本；保存后当前页面立即应用；其他已打开页面需刷新。|Import JSON rules for HTTPS pages, APIs, and fields. Profiles do not run page scripts. Changes apply here immediately; refresh other open tabs.
内置配置也可调整；删除内置覆盖会恢复默认。来源身份与查重键保持稳定，自定义配置保存后手动启用。|You can edit built-in profiles. Removing an override restores its default. Enable custom profiles after saving.
此站点的默认标签|Default label for this site
继承全局默认标签|Use global default
指定标签（绑定当前服务和工作区）|Choose a label for this workspace
站点指定标签|Site label
进入任务创建页时应用；用户最后的选择优先。指定标签不会跨工作区使用。修改后点击校验并保存。|Applied when creating a task. Your final selection takes priority. Save changes after editing.
配置 JSON|Profile JSON
新建配置模板类型|New profile template
接口捕获模板|API capture template
文本捕获模板|Text capture template
空白填写模板|Blank task template
使用合成模板新建|Use sample template
粘贴符合 schemaVersion: 2 的站点配置，不要包含 Token、Cookie 或私密日志|Paste a schemaVersion: 2 profile without tokens, cookies, or private logs
校验并保存|Validate and save
启用 / 停用|Enable / disable
导出配置|Export profile
回滚上一版|Restore previous version
删除所选配置|Delete selected profile
用合成响应试运行字段映射|Test field mapping with sample data
粘贴不含私密信息的合成响应 JSON；内容不会保存|Paste sample response JSON without private data; it will not be saved
试运行|Test
配置字段说明与填写规则|Profile field guide
处理列表站点|History site
刷新状态|Refresh status
共 0 条|0 records
这里记录本浏览器中已提交给 Multica-AI 的 Bug。打开本栏会查询任务状态；删除只移除本地记录，不会删除 Multica 任务。|Tasks submitted from this browser appear here. Opening History checks their status. Deleting a record does not delete its Multica task.
下一步：AI任务创建 →|Next: Create task →
尚未提交 · 请先核对 Bug 详情。|Not submitted · review the Bug details first.
恢复偏好默认值？|Reset preferences?
任务默认配置、图片和日志版本、附件默认关联、界面样式、入口位置和快捷键将恢复默认。|Task defaults, attachment options, layout, launcher position, and shortcut will be reset.
保留服务器、访问令牌、自建服务器列表、处理列表、站点配置和启停状态、捕获总开关、附件及当前任务草稿。未缓存的默认选项将在下次连接时选择首项。|Connection details, history, site profiles, capture switch, attachments, and your current draft will be kept.
取消|Cancel
附件预览|Attachment preview
附件图片|Attachment image
关闭附件预览|Close attachment preview
打开原始附件 ↗|Open original attachment ↗
创建成功|Task created
展开工作台|Expand workspace
关闭工作台|Collapse workspace
未配置|Not configured
连接中|Connecting
已连接|Connected
连接失败|Connection failed
待连接|Ready to connect
正在保存…|Saving…
已保存|Saved
保存失败，请重试|Save failed. Try again.
仅保存在当前页面|Saved for this page only
已保存到当前会话|Saved for this session
内置|Built-in
自定义|Custom
已启用|Enabled
已停用|Disabled
查看规则|View rules
新建配置|New profile
选择标签|Select label
手动捕获|Manual capture
删除|Delete
全部站点|All sites
未识别来源|Unknown source
下一步|Next
`; 

export const translations = Object.fromEntries(entries.trim().split('\n').map(line=>{
  const index=line.indexOf('|');return [line.slice(0,index),line.slice(index+1)];
}));
const moreEntries = `
将模板填入新配置 JSON|Fill the new profile JSON with a template
仅在选择“新建配置”时可使用模板|Available only when New profile is selected
请先填写有效的配置 JSON|Enter valid profile JSON first
自动捕获已恢复。|Automatic capture resumed.
自动捕获已暂停，已有内容与草稿仍保留。|Automatic capture paused. Existing content and drafts are kept.
附件默认设置已保存，仅影响后续新草稿。|Attachment default saved for new drafts.
版本默认值已保存，当前记录和任务中的版本选择保持不变。|Format default saved. Current record and task choices are unchanged.
配置已保存；当前页面已重载捕获规则。|Profile saved. Capture rules reloaded for this page.
请先保存配置|Save the profile first
捕获配置已立即启用或停用。|Capture profile updated immediately.
没有可回滚的上一版|No previous version is available
已恢复上一版配置并重载。|Previous profile restored and reloaded.
请先选择已保存配置|Select a saved profile first
请先选择配置|Select a profile first
已恢复内置配置|Built-in profile restored
配置已删除并停止捕获|Profile deleted and capture stopped
入口显示范围已保存；快捷键仍可打开工作台。|Launcher visibility saved. The shortcut still opens the workspace.
已作为手动草稿进入任务创建；仅对本次草稿防重复，不自动修改源站问题状态。|Manual draft opened. Duplicate checking applies to this draft only; the source issue is unchanged.
正在生成压缩截图，请稍候…|Preparing compressed screenshots…
请先捕获一条记录或选取网页文字。|Capture a record or select page text first.
已新建空白任务；没有稳定来源 ID，仅对本次草稿防重复。|Blank task created. Duplicate checking applies to this draft only.
快捷键已恢复默认。|Shortcut reset.
每个附件须为 1 字节至 20 MiB。|Each attachment must be between 1 byte and 20 MiB.
已按当前页面重新生成草稿。|Draft regenerated from the current page.
当前桥接只支持智能体任务。|This bridge supports agent tasks only.
自建服务已添加并保存，请手动连接。|Custom server saved. Connect to verify it.
手动填写|Manual entry
可直接填写标题和描述；下一步按手动草稿处理。|Enter a title and description to continue with a manual draft.
默认处理智能体已保存。|Default agent saved.
默认处理智能体保存失败。|Could not save the default agent.
默认工作区已清空并保存。|Default workspace cleared and saved.
已切换工作区，相关选项已更新。|Workspace changed. Related options updated.
默认项目已保存。|Default project saved.
默认项目保存失败。|Could not save the default project.
默认标签已保存。|Default label saved.
默认标签保存失败。|Could not save the default label.
已隐藏 BugDone 原有 AI 按钮。|Built-in BugDone AI button hidden.
已显示 BugDone 原有 AI 按钮。|Built-in BugDone AI button shown.
AI 按钮显示设置保存失败。|Could not save AI button visibility.
已启用抽屉把手，仅侧边栏模式生效。|Drawer handle enabled in sidebar mode.
已隐藏抽屉把手。|Drawer handle hidden.
抽屉把手设置保存失败，请重试。|Could not save drawer handle setting. Try again.
主面板显示样式保存失败。|Could not save panel layout.
偏好已恢复默认；连接配置和用户数据已保留。|Preferences reset. Connection details and user data were kept.
未找到有效的 BugDone Bug 数据|No valid BugDone data found
响应已导入，请选择 Bug 核对预览。|Response imported. Select a Bug to review.
当前环境未能安装自动捕获。可在“Bug 详情”中使用“手动导入 BugDone 响应”继续操作。|Automatic capture is unavailable here. Use Import BugDone response to continue.
当前使用网页本地存储保存配置和处理列表。|Settings and history are stored in this website's local storage.
浏览器存储不可用，请允许当前网站保存数据后刷新。|Browser storage is unavailable. Allow this site to save data, then reload.
空白填写|Blank entry
文本模板|Text template
网页内容选取|Select page text
按文本模板组合页面标题、地址和主动选取的文字；不监听接口。|Build a draft from the page title, URL, and selected text. No API traffic is observed.
此站点使用空白填写；补充标题和内容后即可进入下一步。|Enter a title and description to continue with this blank profile.
按站点配置读取列表和详情；核对内容与附件后创建任务。|Read lists and details using this site profile. Review content and attachments before creating a task.
选取网页可见文字后创建通用 AI 任务。|Select visible page text to create a task.
选择记录|Select record
不关联问题 · 手动填写|No linked issue · enter manually
等待接口响应|Waiting for API response
详情已捕获|Details captured
仅列表摘要|List summary only
已选取|Selection captured
图片无法加载，可尝试打开原始附件。|Could not load the image. Try opening the original attachment.
正在读取文本…|Reading text…
无法在面板内读取此文本附件。可尝试打开原始附件。|Could not read this text attachment here. Try opening the original.
此文件格式暂不支持面板内预览，可打开原始附件。|Preview unavailable for this file. Open the original attachment.
此附件无法预览。|This attachment cannot be previewed.
原图 · 切换压缩|Original · use compressed
压缩 · 切换原图|Compressed · use original
已添加来源附件，提交任务时上传。|Source attachment added. It will upload when you submit.
详情已就绪|Details ready
已保存 ·|Saved ·
已捕获详情|Details captured
请打开崩溃详情|Open the crash details
仅捕获列表摘要，请进入详情页面|Only a list summary was captured. Open the detail page.
已捕获所选文字；请核对并进入 AI 任务创建。|Selection captured. Review it and continue to Create task.
仅捕获列表：请先打开此 Bug 的详情，待出现“✓详情”后提交。|Only the list was captured. Open this Bug's details before submitting.
已捕获详情。提交时会先上传截图到 Multica，再创建并指派任务。|Details captured. Screenshots will upload before the task is created and assigned.
先读取智能体|Load agents first
未设置默认智能体|No default agent selected
Multica 官方 · https://api.multica.ai|Multica official · https://api.multica.ai
选择 API 服务|Select API service
不指定项目|No project
选择工作区|Select workspace
连接成功，但此账号没有可用工作区|Connected, but this account has no available workspaces.
任务草稿只有列表摘要，请先打开详情并重新进入任务创建|This draft contains only a list summary. Open the details and start task creation again.
已找到并复用已有任务，未重复创建|Existing task reused. No duplicate was created.
任务已创建并指派|Task created and assigned
复用任务未带当前所选标签，请在 Multica 中添加。|The reused task does not have the selected label. Add it in Multica.
创建响应未包含所选标签，请在 Multica 中核对。|The selected label was missing from the response. Check it in Multica.
BugDone 状态已确认为「处理中」。|BugDone status confirmed as In progress.
处理中|In progress
待办|To do
未知|Unknown
提交时间未知|Submission time unavailable
请先选择工作区|Select a workspace first
智能体选择保存失败|Could not save agent selection
请按快捷键…|Press a shortcut…
最多保存 20 个站点配置|You can save up to 20 site profiles.
配置文件不得超过 80 KB|Profile JSON must be under 80 KB.
接口响应上限或字段规则已改变|Response limit or field rules changed
不能修改已有配置 ID；请使用新建配置|A saved profile ID cannot be changed. Create a new profile.
响应样本超过 4 MB|Sample response exceeds 4 MB.
缺少有效来源身份，请重新打开 BugDone 详情|Source identity is missing. Reopen the BugDone details.
API 地址请填写服务根地址，例如 https://api.multica.ai|Enter an API base URL such as https://api.multica.ai.
API 地址请填写服务根地址|Enter the API base URL.
远程 API 必须使用 HTTPS|Remote APIs must use HTTPS.
请填写 Token 和工作区完整 UUID|Enter a token and full workspace UUID.
Multica 项目 ID 必须是完整 UUID|The Multica project ID must be a full UUID.
请填写访问令牌|Enter an API token.
工作区 ID 必须是完整 UUID，或留空|Enter a full workspace UUID or leave it blank.
项目 ID 必须是完整 UUID，或留空|Enter a full project UUID or leave it blank.
标题和描述不能为空|Enter a title and description.
请选择处理智能体|Select an agent.
截止日期不能早于开始日期|Due date cannot be before start date.
查询已有任务失败；已停止创建以防重复|Could not check existing tasks. Creation stopped to avoid a duplicate.
搜索结果过多，无法确认是否重复；请人工核对|Too many search results to confirm uniqueness. Check in Multica.
任务响应 ID 不匹配|Task response ID does not match.
已有本地关联，但任务暂时无法核验；请检查权限、归档或标题修改，已停止重复创建|A locally linked task could not be verified. Check access, archive status, or title changes in Multica.
上次提交结果未确认，当前搜索仍未找到任务。请在 Multica 人工核对；脚本不会自动再次创建。|The previous submission is unconfirmed and search found no task. Check Multica before trying again.
缺少稳定来源键，不能执行自动查重创建|A stable source key is required for duplicate checking.
标题或描述缺少来源标记，无法可靠查重；请在信息捕获中重新生成|The source marker is missing from the title or description. Regenerate it in Capture.
本地关联任务无法核验；已停止重复创建|The locally linked task could not be verified. Creation stopped.
上次提交结果未确认；请先在 Multica 核对，脚本不会自动重发|The previous submission is unconfirmed. Check Multica; the script will not resubmit automatically.
手动草稿缺少本次捕获标识|This manual draft is missing its capture ID.
本次手动草稿的已提交任务暂时无法核验；已停止重复创建|The submitted task for this draft could not be verified. Creation stopped.
本次手动草稿的提交结果未确认；请先在 Multica 核对|Submission for this draft is unconfirmed. Check Multica first.
任务标题缺少 BugDone 查重标记，请在信息捕获中重新生成|The BugDone duplicate marker is missing. Regenerate the title in Capture.
响应不是有效 JSON，请检查 BugDone 登录状态|Invalid JSON response. Check your BugDone sign-in.
BugDone 请求超时，状态可能已改变，请刷新确认|BugDone request timed out. Refresh to confirm the status.
API 发生跨域跳转，已停止|API redirected to another origin. Request stopped.
＋ 添加自建服务器|＋ Add custom server
正在连接并读取工作区…|Connecting and loading workspaces…
连接已验证，已恢复本地选项；需要更新时点击刷新。|Connection verified. Saved options restored. Refresh to update them.
正在检查重复任务，确认不存在后上传附件并创建…|Checking for duplicates before uploading attachments and creating the task…
切换处理列表站点|Switch history site
此站点暂无处理记录，可切换其他站点或全部站点查看。|No history for this site. Choose another site or All sites.
任务 ID 未返回|Task ID unavailable
未命名任务|Untitled task
Multica 状态：待查询|Multica status: Not checked
去详情页>|Open source >
打开关联的原始问题详情页|Open the linked source detail page
旧记录未保存来源链接，且无法从来源标识恢复|The source link cannot be recovered for this older record
已从本地处理列表删除；不会删除 Multica 中的任务。|Local history record deleted. The Multica task remains.
Multica 状态：未找到对应任务|Multica status: Task not found
Multica 状态：请切换到提交时的服务和工作区|Multica status: Switch to the original server and workspace
Multica 状态：请先完成 API 和工作区配置|Multica status: Configure API and workspace first
Multica 状态：查询中…|Multica status: Checking…
请稍后重试|Try again later
api（缺省）接口捕获；text 只在主动捕获时把 pageTitle/pageUrl/selectedText 填入 draft 模板；blank 空白填写。text/blank 可省略 captures、record、dedup，不能声明自动附件或源站动作。|api captures responses by default. text uses the page title, URL, and selected text on request. blank starts with an empty draft. text and blank may omit capture fields and cannot define automatic attachments or source actions.
配置格式版本；支持 1 和 2，新配置使用 2。|Profile schema version. Versions 1 and 2 are supported; use 2 for new profiles.
站点配置唯一标识，使用小写字母、数字和连字符；不能与内置配置重复。|Unique site profile ID using lowercase letters, numbers, and hyphens. It must not duplicate a built-in ID.
此配置的修订号，修改映射时建议递增。|Profile revision number. Increase it when changing mappings.
是否自动捕获；新导入默认停用，核对后在此页启用。|Whether to capture automatically. New imports are disabled until reviewed.
允许读取的 HTTPS 站点根地址；不是页面路径，也不包含请求密钥。|Allowed HTTPS origins, without page paths or request secrets.
浏览器地址规则：kind 为 list 或 detail，path 支持单段 :参数 与 *。页面地址不等于接口地址。|Page URL rules: kind is list or detail; path supports one-segment :parameters and *. Page URLs differ from API URLs.
接口规则：id、GET/POST method、同站点 origin、path（可含 :参数）、maxResponseBytes；requestOnPage 可在当前匹配页面主动 GET JSON，可选 requestKeys 用于核对请求身份。|API rules define id, GET/POST method, same-site origin, path, and maxResponseBytes. requestOnPage may GET JSON on a matching page; requestKeys can verify request identity.
可选接口响应成功条件：有限的 JSON path 与 equals 值；若响应没有成功标志可省略。|Optional success condition using a limited JSON path and equals value.
从响应中提取列表或详情：kind、JSON path、array/object type；列表包装项可用 itemPath 指向实际记录。|Extract list or detail data using kind, JSON path, and array/object type. itemPath can point to a nested record.
记录字段路径：scopeId、recordId、title 必填；number、descriptionHtml、descriptionText、sourceUrl 可选。路径支持 $.field.subfield，或按顺序取非空值的路径数组。|Record paths require scopeId, recordId, and title. Other fields are optional. Use $.field.subfield or an ordered list of fallback paths.
任务标题模板 titleTemplate、可选正文模板 descriptionTemplate（支持 description/sourceUrl/shareUrl）；可插入 {{siteId}}、{{scopeId}}、{{recordId}}、{{number}}、{{title}}。|Task titleTemplate and optional descriptionTemplate support source fields and listed identity placeholders.
mode: inherit 继承全局、none 不带标签、fixed 指定标签；fixed 必须同时配置 id、api、workspace。用户在任务创建页可覆盖。|Label mode: inherit uses the global default, none omits a label, and fixed specifies one. fixed requires id, api, and workspace. Users can override it per task.
scopeTemplate 校验页面与记录范围，recordParam 校验详情编号，recordFormat 限制编号格式，sourceTemplate 核对规范来源链接。|scopeTemplate checks page and record scope; recordParam checks the detail number; recordFormat and sourceTemplate validate the number and source URL.
name 显示来源名称；recordLabel 记录选择标题；hideSelectors / drawerSelectors 为简单 ID 或 class 选择器；drawerPaddingSelectors 在抽屉期间保持目标左内边距的正常值，关闭后恢复，用于兼容滚动条补偿。旧内置覆盖会继承此项默认值，显式 [] 可关闭。|name is the source label; recordLabel labels the record picker. Selector fields control elements and sidebar spacing. Old built-in overrides inherit default padding selectors; [] disables them.
shareTemplate 生成只读分享链接；stack 中的 maxStacks、maxLines、maxChars 控制精简堆栈。|shareTemplate creates a read-only share link. stack limits the summary with maxStacks, maxLines, and maxChars.
来源键模板 keyTemplate，必须包含 {{scopeId}} 和 {{recordId}}，用于跨浏览器查重。|keyTemplate is the stable source key for duplicate checks and must include scopeId and recordId.
最多 8 条：kind: text 读取响应文本，需 maxChars（最多 200000）；kind: image-url 读取配置允许的 HTTPS 图片地址。两者均需 id、path、filenameTemplate；items 配置数组内 url/name/filter，allowedOrigins 单独限定下载域，transform 配置图片压缩；提交前可移除。|Up to eight attachments: text reads response text with maxChars; image-url reads allowed HTTPS images. Each needs id, path, and filenameTemplate. items and allowedOrigins control arrays and download hosts. Attachments can be removed before submission.
可信动作列表。BugDone 支持 bugdone.start-processing，可用 enabled 关闭；仅新建成功执行，复用任务不写回。禁止任意脚本或 POST。|Trusted post-creation actions. BugDone supports bugdone.start-processing after a new task succeeds. Disable it with enabled. Reused tasks do not write back. Arbitrary scripts and POST are forbidden.
`;
Object.assign(translations,Object.fromEntries(moreEntries.trim().split('\n').map(line=>{const index=line.indexOf('|');return [line.slice(0,index),line.slice(index+1)];})));

export function normalizeLanguage(value) { return value==='zh'?'zh':'en'; }
export function isDefaultProfileText(profile,defaults,field) {
  const base=defaults.find(item=>item.id===profile?.id);
  if(!base) return false;
  return field==='name' ? profile.metadata?.name===base.metadata?.name
    : field==='recordLabel' && profile.presentation?.recordLabel===base.presentation?.recordLabel;
}
export function translate(value,language='en') {
  if(language==='zh' || typeof value!=='string') return value;
  const match=value.match(/^(\s*)(.*?)(\s*)$/s);
  const body=match[2];
  if(translations[body]) return match[1]+translations[body]+match[3];
  const created=body.match(/^(已找到并复用已有任务，未重复创建|任务已创建并指派)：([^\n]*)\n任务 ID：([^\n]*)([\s\S]*)$/);
  if(created) return match[1]+`${translations[created[1]]}: ${created[2]}\nTask ID: ${created[3]}${created[4].split('\n').map((line,index)=>index?translate(line,'en'):line).join('\n')}`+match[3];
  const count=body.match(/^共 (\d+) 条$/);
  if(count) return match[1]+`${count[1]} records`+match[3];
  const badge=body.match(/^Multica-AI · (未配置|连接中|已连接|连接失败|待连接)$/);
  if(badge) return match[1]+`Multica-AI · ${translations[badge[1]]}`+match[3];
  const profile=body.match(/^内置 · (已启用|已停用) · 查看规则$/);
  if(profile) return match[1]+`Built-in · ${translations[profile[1]]} · View rules`+match[3];
  const dynamic=[
    [/^(未配置|连接中|已连接|连接失败|待连接) · 脚本 v(.+)；点击查看详情$/,m=>`${translations[m[1]]} · Script v${m[2]}; click for details`],
    [/^启用(.+)捕获$/,m=>`Enable ${m[1]==='友盟 APM'?'Umeng APM':m[1]} capture`],
    [/^(.+) · 保存后立即应用。来源身份与查重键不可改；回滚可恢复上一版。$/,m=>`${m[1]} · Changes apply when saved. Source identity and duplicate key cannot change. Restore the previous version if needed.`],
    [/^已保存并应用。读取规则变更：(.+)。请核对后启用。$/,m=>`Saved. Capture rules changed: ${m[1].split('；').map(part=>part.replace(/^站点 /,'Site ').replace(/^页面 /,'Page ').replace(/^接口 /,'API ').replace('接口响应上限或字段规则已改变',translations['接口响应上限或字段规则已改变'])).join('; ')}. Review before enabling.`],
    [/^已保存并应用。$/,()=>`Saved and applied.`],
    [/^试运行 (.+)：匹配 (\d+) 条，有效 (\d+) 条，详情 (\d+) 条，缺少身份 (\d+) 条。样本未保存。$/,m=>`Test ${m[1]}: ${m[2]} matched, ${m[3]} valid, ${m[4]} details, ${m[5]} missing identity. Sample not saved.`],
    [/^在当前网页按 (.+) 打开或关闭面板$/,m=>`Press ${m[1]} on this page to open or close the panel`],
    [/^友盟堆栈：(精简版|完整版) TXT$/,m=>`Umeng stack: ${translations[m[1]]} TXT`],
    [/^BugDone 截图：(压缩版|原图)$/,m=>`BugDone screenshot: ${translations[m[1]]}`],
    [/^友盟已加载 (\d+)\/(\d+) 条日志详情；未打开的明细不会包含在任务中。$/,m=>`Loaded ${m[1]}/${m[2]} Umeng log details. Unopened details will not be included.`],
    [/^快捷键已保存：(.+)$/,m=>`Shortcut saved: ${m[1]}`],
    [/^已切换为(侧边栏|浮窗)模式。$/,m=>`Switched to ${translations[m[1]]} mode.`],
    [/^连接成功，已读取 (\d+) 个工作区及当前工作区的选项。$/,m=>`Connected. Loaded ${m[1]} workspaces and options for the current workspace.`],
    [/^当前 (\d+) 条 · 总计 (\d+)\/100$/,m=>`${m[1]} shown · ${m[2]}/100 total`],
    [/^已保存的智能体 · (.+)$/,m=>`Saved agent · ${m[1]}`],
    [/^已保存 · (.+)$/,m=>`Saved · ${m[1]}`],
    [/^(.+)（(\d+)）$/,m=>`${m[1]==='全部站点'?'All sites':m[1]==='未识别来源'?'Unknown source':m[1]} (${m[2]})`],
    [/^Multica 状态：查询失败（(.+)）$/,m=>`Multica status: Check failed (${translations[m[1]]||m[1]})`],
    [/^Multica 状态：(.+)（提交时）$/,m=>`Multica status: ${translations[m[1]]||m[1]} (at submission)`],
    [/^Multica 状态：(.+)$/,m=>`Multica status: ${translations[m[1]]||m[1]}`],
    [/^(.+) · 提交于 (.+?)( · .+)?$/,m=>`${m[1]==='手动捕获'?'Manual capture':m[1]} · Submitted ${m[2]}${m[3]||''}`],
    [/^提交于 (.+)$/,m=>`Submitted ${m[1]}`],
    [/^接口捕获失败：(.+)$/,m=>`API capture failed: ${translations[m[1]]||m[1]}`],
    [/^可能重复：本地处理列表已有相同网页和选取内容（(.+)）。请核对后再创建。$/,m=>`Possible duplicate: this page and selection are already in local history (${m[1]}). Review before creating.`],
    [/^原始记录有 (\d+) 个附件，目前仅捕获 (\d+) 个；请核对附件是否完整。$/,m=>`The source has ${m[1]} attachments, but only ${m[2]} were captured. Check that none are missing.`],
    [/^连接验证失败（HTTP (\d+)），请检查地址和令牌$/,m=>`Connection verification failed (HTTP ${m[1]}). Check the server and token.`],
    [/^连接失败（HTTP (\d+)），请检查地址和令牌$/,m=>`Connection failed (HTTP ${m[1]}). Check the server and token.`],
    [/^读取 (.+) 列表失败：响应结构不受支持$/,m=>`Could not load ${m[1]}: unsupported response format.`],
    [/^读取(.+)失败（HTTP (\d+)）$/,m=>`Could not load ${m[1]} (HTTP ${m[2]}).`],
    [/^任务状态查询失败（HTTP (\d+)）$/,m=>`Could not check task status (HTTP ${m[1]}).`],
    [/^创建未确认（HTTP (\d+)）：(.+)$/,m=>`Task creation is unconfirmed (HTTP ${m[1]}): ${translations[m[2]]||m[2]}`],
    [/^创建未确认（HTTP (\d+)）；请在 Multica 核对后再操作$/,m=>`Task creation is unconfirmed (HTTP ${m[1]}). Check Multica before trying again.`],
    [/^(查看|添加|移除) (.+)$/,m=>`${({查看:'View',添加:'Add',移除:'Remove'})[m[1]]} ${m[2]}`],
    [/^BugDone 状态同步未确认：(.+)。Multica 任务已创建，请到 BugDone 核对。$/,m=>`BugDone status update unconfirmed: ${m[1]}. The Multica task was created; check BugDone.`],
    [/^BugDone 当前为「(.+)」，未自动修改。$/,m=>`BugDone status is ${translations[m[1]]||m[1]}; no automatic change was made.`],
    [/^#(.+) ✓详情 (.*)$/,m=>`#${m[1]} ✓ Details ${m[2].replace('· 已提交 Multica-AI 处理 ·','· Submitted to Multica-AI ·')}`],
    [/^#(.+) 列表 (.*)$/,m=>`#${m[1]} List ${m[2].replace('· 已提交 Multica-AI 处理 ·','· Submitted to Multica-AI ·')}`],
    [/^已捕获 (\d+) 个 Bug · (\d+) 个详情$/,m=>`${m[1]} Bugs captured · ${m[2]} with details`],
    [/^(已捕获详情|请打开崩溃详情) · 行为日志 (\d+) 条 · 堆栈 (\d+) 份(.*)$/,m=>`${translations[m[1]]} · ${m[2]} behavior logs · ${m[3]} stacks${m[4] ? m[4].replace(/尚未捕获错误明细列表/,'error detail list not captured').replace(/明细列表 (\d+)\/(\d+)，已加载详情 (\d+)\/(\d+)（点击其他明细以继续捕获）/,(_,a,b,c,d)=>`detail list ${a}/${b}, loaded ${c}/${d} (open more details to capture them)`) : ''}`],
    [/^(已捕获详情|仅捕获列表摘要，请进入详情页面) · (.+) · 文本附件 (\d+) 份(.*)$/,m=>`${translations[m[1]]} · ${m[2]} · ${m[3]} text attachments${m[4]}`],
    [/^(内置|自定义) · (.+) · (.+) · (已启用|已停用)$/,m=>`${translations[m[1]]} · ${m[1]==='内置'&&m[2]==='友盟 APM'?'Umeng APM':m[2]} · ${m[3]} · ${translations[m[4]]}`],
  ];
  for(const [pattern,format] of dynamic) {const found=body.match(pattern);if(found) return match[1]+format(found)+match[3];}
  return value;
}

export function createLocalizer(root,initialLanguage='en') {
  let language=normalizeLanguage(initialLanguage);
  const originalText=new WeakMap(),originalAttrs=new WeakMap(),lastText=new WeakMap(),lastAttrs=new WeakMap();
  const attributes=['aria-label','title','placeholder','alt'];
  const skip=element=>element?.closest?.('[data-i18n-ignore],style,svg,textarea,pre,code,.processing-title,.processing-identifier,#profile-json,#profile-sample,#json,#capture-description,#description,#task-description');
  function translateNode(node) {
    if(node.nodeType===3) {
      if(skip(node.parentElement)) return;
      const current=node.nodeValue;
      if(current!==lastText.get(node)) originalText.set(node,current);
      const next=translate(originalText.get(node)??current,language);
      lastText.set(node,next);
      if(current!==next) node.nodeValue=next;
      return;
    }
    if(node.nodeType!==1 && node.nodeType!==11) return;
    if(node.nodeType===1 && skip(node) && node.tagName!=='TEXTAREA') return;
    for(const attr of node.nodeType===1?attributes:[]) {
      if(!node.hasAttribute(attr)) continue;
      const current=node.getAttribute(attr),previous=lastAttrs.get(node)?.[attr];
      if(current!==previous) originalAttrs.set(node,{...originalAttrs.get(node),[attr]:current});
      const next=translate(originalAttrs.get(node)?.[attr]??current,language);
      lastAttrs.set(node,{...lastAttrs.get(node),[attr]:next});
      if(current!==next) node.setAttribute(attr,next);
    }
    if(node.nodeType===1 && skip(node)) return;
    for(const child of node.childNodes) translateNode(child);
  }
  let queued=false;
  const observer=new MutationObserver(()=>{
    if(queued) return;
    queued=true;queueMicrotask(()=>{queued=false;translateNode(root);});
  });
  translateNode(root);
  observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
  return {setLanguage(next){language=normalizeLanguage(next);translateNode(root);},getLanguage(){return language;},disconnect(){observer.disconnect();}};
}
