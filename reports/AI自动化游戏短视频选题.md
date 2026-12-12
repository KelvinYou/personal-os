# 自建 AI 对局，别再挂机第三方游戏

**结论：建议第一个做"自建 AI 社交博弈模拟"（多个大模型扮演角色，玩狼人杀、生存或投票淘汰），整局在后台自动跑完，再自动剪成 30–60 秒竖屏高光。主发 YouTube Shorts 和 TikTok，长版放 B 站国际版。物理模拟（弹珠赛跑、小球逃脱、国家/州属对战）做第二条系列，作为低成本流量补充。RL"AI 学会玩"和第三方游戏挂机延时都不适合起步。** 选第一项有三个理由。第一，它有中文市场的实证：B 站 AI 狼人杀头部 UP 主单条播放 4 万到 270 万，最高的几条都靠"大模型品牌当角色"和"生死局"标题撑起来。第二，每局对话都是模型现场生成，天然带"原创性"，正好对上 TikTok 和 YouTube 2025–2026 年收紧的"非原创/批量模板"规则。第三，它直接用到你的 AI 工程能力，还能当作品集。它的最大风险必须先说清楚：这个形式的硬数据几乎全是 30–50 分钟的 B 站长视频，**真正 60 秒内短视频版本的播放数据，研究里一条都没找到**。泛泛的"AI 玩狼人杀"在 B 站已经饱和，后来者单条只有一两千播放。平台方面有三个硬约束。马来西亚**不在** TikTok Creator Rewards 的合格国家名单里，TikTok 对你只是曝光渠道。抖音实名认证不接受马来西亚护照，基本进不去。YouTube Shorts 是唯一确认对马来西亚开放分成的短视频平台，门槛是 1,000 订阅加 90 天 1,000 万次 Shorts 观看。（直播方向的结论见前一份报告《AI互动游戏直播可行性》：全自动挂机直播行不通。本报告不再重复。）

文中凡是平台官方文本、平台页面快照或可核对的报道，直接引用；凡是来自厂商博客、代理商或二手汇总的数字，标"二手"；凡是本报告自己的判断，标"推断"。

## 六种形式里，只有两种有可核对的观众规模

下表把六种候选形式放在一起比较。"证据等级"指研究里能找到的最硬数据属于哪一类，"开发量"和"单条成本"是推断值，前提是一名熟悉 TypeScript/Python 和 LLM API 的开发者业余投入。

| 形式 | 最强已知证据 | 证据等级 | 短视频原生性 | 全自动程度 | 首版开发量（推断） | 主要风险 | 排名 |
|---|---|---|---|---|---|---|---|
| A. AI 社交博弈 / AI 小镇 | B 站十月枫林尽染单条 270.8 万、201.9 万；OpenHex"暗黑丛林" 105.4 万 | 平台页面快照（长视频） | 弱：数据几乎全是 30–50 分钟长片 | 高：模拟、对话全自动，选段可交给 LLM 打分 | 2–4 周（引擎 1–3 周 + 自动剪辑 1 周） | 泛狼人杀饱和；短视频版无数据；前沿模型推高成本 | 1 |
| C. 弹珠赛跑 / 小球逃脱 / 国家对战 | Jammable 联盟账号合计 10 亿+ TikTok 播放；@satisfyingshape 约 390 万粉（未证实） | 二手厂商数据 | 强：10–60 秒原生 | 很高：现成工具可直接导出 9:16 MP4 | 3–7 天 | 已被称作"brainrot"，免费生成器泛滥；新号首周 1.6 万播放、6 粉 | 2 |
| F. 问答 / 猜国旗 | @quizxtreme 160 万粉；@mind.mingle 单条 780 万 | 二手列表 | 强 | 很高 | 2–4 天 | 同质化最重，模板化最容易被判"非原创" | 3 |
| B. AI 学会玩（强化学习） | AI Warehouse 约 82.9 万订阅，21 条视频共 9,680 万播放；Code Bullet 单条约 203 万 | 第三方统计站 | 中：有 TikTok/Shorts 切片 | 低：训练要工程投入，爆款靠旁白和人格 | 每条数周 | 产量低，不适合日更 | 4 |
| D. AI 解谜（数独、魔方、2048） | 只有学术和新闻报道，没有找到任何账号数据 | 无 | 未知 | 高 | 3–7 天 | 需求未经验证 | 5 |
| E. 第三方游戏挂机延时 | 没有找到任何账号数据 | 无 | 未知 | 中 | 视游戏而定 | 封号、视频下架、非原创三重风险 | 不建议 |

A 的数据来自 B 站页面快照。十月枫林尽染约有 6 万粉丝，《DeepSeek狼人杀封神之战》270.8 万播放，《DeepSeek狼人杀，9款AI神仙打架》201.9 万，《AI大逃杀：10个AI被困赌命人狼游戏》83.8 万，而普通的"新模型首战"只有 6 万到 9 万，回顾集 2.9 万到 4.7 万（[Bilibili BV1dXAQeuEP5](https://www.bilibili.com/video/BV1dXAQeuEP5/)；[Bilibili BV12LbW6HEL2](https://www.bilibili.com/video/BV12LbW6HEL2/)）。同赛道的其他标题也能破十万：OpenHex《5个AI暗黑丛林》105.4 万，《囚徒困境：在利益面前AI也是囚徒》39.2 万，《鱿鱼游戏，但是AI！中美八大顶尖模型血战到底》32.7 万（[Bilibili BV12LbW6HEL2](https://www.bilibili.com/video/BV12LbW6HEL2/)）。反面例子同样清楚。2026 年 9 月入场的汲数实验室，阵容用上了 GPT-6 Astra、Fable 5.1 等最新前沿模型，单条最高也只有 **3.4 万**，系列其余各集 1.6 千到 6.7 千（[Bilibili BV12LbW6HEL2](https://www.bilibili.com/video/BV12LbW6HEL2/)）。可见光堆顶级模型不够，播放差距几乎全由"玩法新不新、标题有没有戏"决定。还有一点值得注意：6 万粉丝对应多条两百万播放，说明爆款不太转粉（推断）。

C 的规模数字最大，但都是二手数据。分析厂商 Shortimize 称，AI 翻唱 App Jammable 把 AI 歌曲叠加在弹珠赛跑画面上，做"谁唱得最好"的对决，**180 多个联盟账号几个月内累计超过 10 亿 TikTok 播放**，单个联盟账号做到 6,000 万到 1.2 亿（[Shortimize](https://www.shortimize.com/blog/this-app-has-100-affiliate-accounts-and-more-than-1bn-views-on-tiktok)）。这笔钱来自 App 推广和联盟佣金，不是播放分成，规模也来自账号矩阵，不是单个账号爆红。小球逃脱已经被 Know Your Meme 收录为"brainrot"类梗（[Know Your Meme](https://knowyourmeme.com/memes/will-the-ball-escape-ball-bouncing-brainrot)）。免费浏览器工具能无限量导出无水印 9:16 视频（[WaveSpeed](https://wavespeed.ai/zh-CN/free-tools/bouncing-ball-simulator)）。另有一则二手转述称，一名程序员新开小球模拟号，TikTok 首周只有 16,216 次播放、6 个粉丝（[Recapio](https://recapio.com/digest/i-used-code-to-go-viral-on-social-media-by-green-code)）。所以门槛低的代价是竞争者多，纯物理画面已经很难起量。

B 是少数西方大号的天下。AI Warehouse 只发了 21 条视频，累计约 9,680 万播放（[developereducators](https://developereducators.com/channel/aiwarehouse/)）。Code Bullet 2026 年 2 月的《A.I. Learns To Play HAPPY WHEELS》约 203 万播放（[youtubers.me](https://us.youtubers.me/code-bullet/youtube-videos-stats)）。研究里没找到中文原生的 RL 短视频头部账号，可能说明有空白，也可能说明需求弱，无法区分。不过这类视频高度依赖创作者本人的旁白和人格，和"全自动"的目标正好相反。D 和 E 两类，研究里都没有找到带数字的账号。

另有一个相邻现象需要知道：2026 年 11 月起在 TikTok 爆红的"扎啤小镇"（#inthistown）属于 AI 生成的 Roblox 风格短剧，是写好的剧本，不是模拟。用 AI 流程做一集不到 40 分钟、成本不到 10 元人民币，但**大约一个月内就冒出数万部仿作**，被称为"AI 泔水"，教程视频的表现反而比正片好（[虎嗅, 2026-12-07](https://www.huxiu.com/article/4911428.html)）。这对所有低门槛 AI 形式都是警告：生产越容易，红利期越短。

## 观众买账的是"站队"和"戏剧性"，不是技术本身

几种形式的成功案例有一个共同点：画面本身只是载体，真正留住人的是让观众"选一边"或"等结局"。在 B 站 AI 狼人杀里，能把播放从四到九万拉到六十万以上的有三类元素：**大模型品牌当角色**（DeepSeek、Grok、"中美 AI"），**流行文化人设**（柯南 82.9 万、哪吒 2 72.9 万、原神纳西妲 61.8 万），以及**生死局包装**（大逃杀、鱿鱼游戏、食物链）（[Bilibili BV1dXAQeuEP5](https://www.bilibili.com/video/BV1dXAQeuEP5/)）。西方爆款的钩子同理，是给模型贴道德标签，比如"Grok 四天烧光整个小镇""Gemini 犯了 600 多起罪"（[36Kr EN](https://eu.36kr.com/en/p/3830290559756161)）。Jammable 的弹珠视频靠的是"Who Did It The Best?"式对决（[Shortimize](https://www.shortimize.com/blog/this-app-has-100-affiliate-accounts-and-more-than-1bn-views-on-tiktok)）。问答号靠的是"你能答对 30 题吗"（[@quizxtreme](https://www.tiktok.com/@quizxtreme/video/7489900419951512854)）。要注意两点：这些机制没有任何平台级的完播率或评论率数据，只是创作者和厂商的说法；夸大"AI 背叛"结果也已经招来批评，标题过火会损伤可信度（[Medium](https://medium.com/@hardik.goel214/does-claude-lie-96-of-the-time-what-the-viral-test-misses-e3c27dc97660)）。流行文化人设虽然提升明显，但有版权风险，不建议照搬。

马来西亚本地的盘子够大，但关于"本地化能提升多少互动"，研究里没有严格数据。可核对的规模数字如下：TikTok 在马来西亚的 18 岁以上广告覆盖为 **3,070 万，占网民 86.8%**，YouTube 为 2,360 万（[DataReportal 2026](https://datareportal.com/reports/digital-2026-malaysia)）。Kearney 2026 年 8 月的调查（n=1,003）显示，85% 的马来西亚 TikTok 用户认为平台让学习更容易，65% 看重归属感和社群（[The Star, 2026-08-21](https://www.thestar.com.my/news/nation/2026/08/21/approximately-80-of-malaysian-users-turn-to-tiktok-for-learning-culture-and-well-being)）。小红书官方称 2023 年 2 月在马来西亚有超过 250 万用户（[The Star](https://www.thestar.com.my/aseanplus/aseanplus-news/2024/12/08/xiaohongshu-the-chinese-app-transforming-malaysias-tourism-landscape)），是马来西亚华人的重要阵地。马来西亚本地的游戏类 TikTok 创作者以马来语的 MLBB、Free Fire 内容为主，研究里没有找到任何做 AI 模拟的马来西亚华人账号。这意味着竞争少，但已被验证的受众也小（推断）。

有几条本地化钩子有定性证据支撑。第一，怀旧文化：TikTok Shop 的中元节活动用了周星驰和港产僵尸片元素，报道称点赞、分享、评论"显著提升"，但没给数字（[Marketing-Interactive](https://www.marketing-interactive.com/tiktok-shop-captures-chinese-malaysian-audience-with-cultural-creativity)）。第二，自然的语码转换：马来西亚一项针对混合语言 TikTok 广告的研究发现，观众对其互动和信任评价正面（[IDEAS/RePEc](https://ideas.repec.org/a/bcp/journl/v9y2025i22p244-259.html)），从业者则提醒，硬塞 Manglish 会适得其反（[Marketing Magazine MY](https://marketingmagazine.com.my/?p=132784)）。第三，"AI 预测对决"本身就有新闻价值：媒体让 AI 预测马来西亚对印尼的足球赛，多数模型押印尼赢，《新海峡时报》直接以"马来西亚要证明 AI 错了"为题做了报道（[NST](https://www.nst.com.my/amp/sports/football/2025/07/1247662/malaysia-out-prove-ai-wrong)）。但国家对立的风险是实打实的：马印之间一条视频就能在几小时内引爆骂战（[The Rakyat Post](https://www.therakyatpost.com/news/2026/10/08/without-indonesia-there-would-be-no-malaysia-indonesian-actor-speaks-on-kahf-controversy/)）。相对安全的做法有两种：一是用 SEAblings 式的"东南亚一家人"框架（[Malay Mail](https://www.malaymail.com/news/showbiz/2026/02/21/seablings-vs-knetz-how-a-k-pop-concert-in-kl-triggered-online-skirmish-between-southeast-asian-and-south-korean-fans/209914)），二是改用州属之间的对决，比如槟城对吉隆坡对柔佛，题材限定在美食、塞车、足球，避开国歌、宗教和国家尊严（推断）。

由此可以推出几种具体做法（都是推断，未经验证）。AI 博弈里，可以让各个模型分别扮演"槟城阿伯""KL 打工人""新山跨境族"，用中文夹杂 Manglish 和粤语、福建话对话，标题写成"哪个 AI 最会骗人"。物理模拟里，可以做"留言你的州属，下一局把你加进去"，让评论直接变成下一集的输入，形成系列循环。画面尽量少依赖文字，同一份渲染换上马来文或英文字幕，就能发到其他东南亚市场。Publicis 和 TikTok 的数据显示，泰国、印尼、越南约 70% 的热门内容是共享的，而只有 27% 的趋势能活过两周（[Campaign Asia](https://www.campaignasia.com/article/publicis-and-tiktok-crack-the-code-on-why-only-27-trends-survive-beyond-two-weeks/4bj3k6n8htrywyqvppeyk43j5r)），所以要经营一个能反复更新的系列，不要追单个热点。时长和发布时间只有厂商和代理商的说法：先测 20–40 秒剪辑和约 60 秒完整版，晚上 7–10 点（马来西亚时间）发布，再用自己的后台数据校正（[Socialinsider](https://www.socialinsider.io/blog/how-long-are-tiktok-videos/)；[Silvermouse](https://www.silvermouse.com.my/blog/best-time-to-post-on-tiktok-malaysia)）。

## 平台规则把"全自动"限定在生产端，发布端仍要人手

**TikTok 只能当曝光渠道，不能当收入来源。** 官方资料显示，Creator Rewards 只给时长超过 1 分钟的原创视频付费，按原创性、播放时长、搜索价值和互动打分（[TikTok Newsroom, 2024-03](https://newsroom.tiktok.com/introducing-the-new-creator-rewards-program)）。合格国家名单各家二手来源说法不一，但没有一份包含马来西亚，2026 年的一份参考页还明确写着马来西亚尚未开放（[ttcalculator](https://ttcalculator.net/data/reference/creator-fund-countries/)；[Lilach Bullock](https://www.lilachbullock.com/tiktok-pay-per-1000-views-malaysia/)）。官方名单页没能抓取，这一点仍有小概率变化。就算开放，二手估算的 RPM 也只有每千次合格播放 0.40–1 美元（[Influencer Marketing Hub](https://influencermarketinghub.com/?p=222403)）。马来西亚创作者实际能用的收入是 TikTok Shop 联盟佣金、直播礼物和品牌合作（[WorldFirst MY](https://www.worldfirst.com/my/blog/e-commerce-online-sellers/how-to-make-money-on-tiktok-malaysia/)）。2026 年 9 月 24 日生效的社区准则规定，"未加入新内容的非原创或重复使用素材"不进入推荐流（[TikTok CG](https://www.tiktok.com/community-guidelines/en/integrity-authenticity)）。原创性误判也确实发生过：2026 年 8 月，一位电影人的整个账号因"非原创"被永久取消资格（[GamingHQ](https://gaminghq.eu/2026/08/19/tiktok-ai-moderation-filmmaker/)）。

**AI 标签照贴。** 准则要求"逼真的场景或人物"若是 AI 生成或大幅编辑，必须打标签，否则可能被删除、限流或由平台代为标注（[TikTok CG](https://www.tiktok.com/community-guidelines/en/integrity-authenticity)）。带 C2PA 元数据的上传会被自动标注（[TikTok Transparency Center](https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/)）。2025 年 11 月起，TikTok 还在测试让观众自己调低信息流里 AIGC 比例的开关（[TikTok Newsroom, 2025-11-19](https://newsroom.tiktok.com/more-ways-to-spot-shape-and-understand-ai-content?lang=en)）。风格化的模拟画面严格说未必算"逼真"，但主动打标签风险最低。至于标签会不会因为这个开关损失推荐量，目前没有数据。

**自动发布基本走不通。** 官方开发者文档写明，未经审核的客户端只能发私密视频；内容分享指南把"帮你或你团队管理的账号上传内容的工具"列为不可接受的用途；每个创作者账号每天约 15 条的上限，由所有客户端共享（[TikTok Developers: Direct Post](https://developers.tiktok.com/doc/content-posting-api-reference-direct-post)；[Content Sharing Guidelines](https://developers.tiktok.com/doc/content-sharing-guidelines)）。准则另外明令禁止"绕过系统的自动化工具或脚本"（[TikTok CG](https://www.tiktok.com/community-guidelines/en/integrity-authenticity)）。可行的做法有两种：自己写的工具只做到生成成片和文案，最后手动点发布；或者用已通过审核的第三方排程工具（它们的合规性是厂商自称，未经核实）（推断）。

**抖音对马来西亚人基本关闭。** 2025 年 1 月，抖音否认开放国际注册：实名认证只接受大陆身份证、港澳通行证或外国人永久居留证，**不接受外国护照**，并清理了一万多个冒充外国用户的账号（[TechNode](https://technode.com/2025/01/17/douyin-international-registration-claim-debunked-over-10000-fake-foreign-user-accounts-removed/)）。借大陆人的身份注册，等于把法律责任转给对方，也违反实名规则，不建议。另外，中国《人工智能生成合成内容标识办法》自 2025 年 9 月 1 日起强制施行，要求主动声明 AI 内容，禁止删除或隐藏标识（[网信办](https://www.cac.gov.cn/2025-03/14/c_1743654684782215.htm)）。抖音还在 2025 年 10 月处置了 807 个"高度同质化、批量生成、模板复制"的营销号（[澎湃新闻](https://www.thepaper.cn/newsDetail_forward_30841176)），批量模板产出正是它点名打击的对象。

**YouTube Shorts 是唯一确认对马来西亚开放分成的短视频平台。** 马来西亚在扩展版 YPP 名单里。广告分成门槛是 1,000 订阅，加上 12 个月 4,000 小时观看或 90 天 1,000 万次 Shorts 观看，达标后仍需申请审核（[YouTube Help](https://support.google.com/youtube/answer/13429240)）。真正卡住自动化的规则是 2025 年 7 月 15 日更名的"不真实内容"政策：大量生产、重复、模板化的内容过多，会让整个频道失去 YPP 资格（[TechCrunch](https://techcrunch.com/?p=3144190)）。所以每条视频必须看得出差异和作者的参与。AI 博弈每局对话都不同，在这点上明显优于换皮的小球视频（推断）。

**B 站和小红书适合做曝光和品牌合作，平台分成走不通或不明。** B 站 2026 年 8 月重启国际版 App，海外用户不再需要身份验证，但海外创作者的激励资格不明（[Semafor](https://semafor.com/article/08/19/2026/chinas-youtube-bilibili-plans-global-expansion-english-language-site)）。考虑到 A 类的实证全在 B 站长视频，B 站正适合放完整长版。小红书 2025 年 1 月注册不强制实名，只有专业号需要（[羊城晚报](https://news.ycwb.com/2025-01/16/content_53187063.htm)），但研究里没找到海外创作者的变现路径。它的价值在于触达马来西亚华人。

**挂机第三方游戏是叠加风险最多的选项。** 以 Supercell 为例，机器人和第三方自动化一律视为作弊，会分批永久封号（[Supercell](https://supercell.com/en/safe-and-fair-play/)）。它的粉丝内容政策允许非商业的游戏视频，但禁止"宣传或包含"作弊、外挂、机器人的内容（[Supercell Fan Content Policy](https://supercell.com/fan-content-policy)）。任天堂只允许带创作者投入的游戏视频，可变现平台的列表里也没看到 TikTok（[Nintendo](https://www.nintendo.co.jp/networkservice_guideline/en/index.html)）。研究只核实了这两家，Lepak City 的条款没有核查。但同一模式很可能适用于大多数联网游戏：游戏账号会被封，视频会被下架，还会被平台判为非原创，三重风险同时存在（推断）。自建的游戏或模拟能一次性绕开这三层。

## 先做 AI 博弈，用物理模拟当副线，四周定去留

**第一名：AI 社交博弈（自建引擎 + 本地人设 + 自动切片）。** 技术栈有现成的开源方案可参考，比如斯坦福 generative agents 的分支、Mindcraft（[GitHub](https://github.com/drudilorenzo/generative_agents)；[Mindcraft](https://sites.uci.edu/kolbynottingham/2024/10/30/mindcraft)）。成本方面，社区分支实测 25 个智能体跑一个模拟日，用 gpt-3.5 级模型约 18.5 美元（[GitHub](https://github.com/drudilorenzo/generative_agents)）。由此推算，10 人狼人杀跑一局，用便宜模型大约是个位数美元；要做"顶级模型对决"这种钩子，成本会更高（推断）。流水线可以这样搭（推断）：后台定时跑整局，记录事件日志，让 LLM 给每个事件打"戏剧分"（背叛、翻票、出局），自动剪出 30–60 秒竖屏片段，配上 TTS 和字幕，人只负责挑片和改标题，每条约 5–10 分钟。首版约 2–4 周业余时间：规则引擎和网页渲染 1–3 周，切片管线约 1 周。差异化不要做"又一个 AI 狼人杀"，而是做"新玩法 + 马来西亚人设"，同时借新模型发布的时机。B 站的数据显示，单纯的"新模型首战"跑不动，必须配上戏剧冲突（[Bilibili BV1dXAQeuEP5](https://www.bilibili.com/video/BV1dXAQeuEP5/)）。

**第二名：州属/东南亚对战物理模拟，带"留言加入"机制。** 3–7 天就能做出来，用 Matter.js 或 Pygame 加自动导出即可，是验证剪辑和发布流程、积累第一批粉丝的最便宜办法。但纯物理画面已经饱和，必须靠本地对决和观众点将来差异化；同一模板跨账号批量发，正是抖音和 YouTube 点名打击的行为（推断）。**第三名：本地化问答**，比如"猜马来西亚州旗/小吃"。2–4 天能做完，但同质化最重，适合当素材补位。**第四名 RL、第五名解谜**，前者每条要数周且依赖人格，后者没有需求证据，都不适合起步。**挂机第三方游戏（包括 Lepak City）不建议作为内容来源。**

验证计划（推断）：第 1–3 周搭建 A 的引擎，同时用一个周末做出第二名的最小版本先开始发；第 4–7 周，A 每周至少 3 条短片加 1 条 B 站长版，第二名每天 1 条。四周后看三个信号：短片平均播放是否稳定高于同期的物理模拟，评论里是否出现"站队"和"点将"，YouTube Shorts 的 90 天累计播放是否有望朝 1,000 万的门槛靠近。三个都不达标，就把 A 改成"长片为主、短片导流"，或者转向第二名。

## Conclusion

这次研究改变了一个前提：现在难的已经不是"能不能全自动生成"。生成和渲染都已经商品化，一集"扎啤小镇"不到 40 分钟就能做完，小球视频有免费工具无限导出，而平台在 2025–2026 年恰恰把"批量、模板、无作者参与"定为降权和取消变现的标准。所以全自动在生产端是优势，在发布端和选题端反而是负债。真正稀缺的是能让每一条都不一样的内容源，加上一个让观众愿意站队的设定。AI 多智能体对局正好同时满足这两点：每局的涌现剧情就是差异，观众把大模型品牌当球队来支持就是站队。

对一位在马来西亚做 AI 和前端的开发者来说，更值得押注的是"会打本地牌的 AI 实验频道"，而不是"流量号"。马来西亚华人的语言混搭、州属梗和港片怀旧，是西方和中国大陆创作者都很难复制的护城河。同一套引擎还能顺带成为求职作品集。仍然未知的是：短视频平台上，AI 博弈切片的完播率和转粉率究竟如何，以及马来西亚华人观众在 TikTok 上是否足够集中。这两点只有自己发几十条之后才能回答。
