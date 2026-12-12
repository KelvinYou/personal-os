# 礼物驱动小游戏可做，全自动挂机行不通

**结论：一位人在马来西亚的前端/AI 开发者，如果想靠"AI 全自动、无人值守"的游戏直播在 TikTok 或抖音上赚被动收入，这条路走不通。能做的只有一种：在 TikTok 上自己开发一款"弹幕/礼物驱动的阵营对战小游戏"，开播时本人出镜或实时语音主持。就算这样，它也只是一个小规模副业实验，期望收入每月几百到几千令吉，谈不上稳定的被动收入。** 你在平台上常看到的"打怪兽、看起来人类很难玩"的直播，多数并不是 AI 在打游戏。观众的弹幕和礼物在召唤单位、推动阵营，所谓"AI"其实只是游戏引擎本身。这类玩法是唯一有公开大额收入记录的形式：抖音头部作品在 2022–2023 年单月流水达到数千万至数亿元人民币。但那是早期爆发期的峰值，之后市场集中到了团队手里。抖音方面，马来西亚人基本被大陆实名认证和国内收款账户挡在门外，而且抖音明令禁止无人、录播、纯 AI 驱动的直播。TikTok 不会因为用了自动化就直接封禁，但录播、循环播放、无人值守或"缺乏创作者参与"的直播会被取消推荐流量和变现资格。另外，TikTok 没有官方的直播事件 API，礼物数据只能靠非官方逆向库获取。让 AI 代打 Mobile Legends 这类第三方联网游戏，则会违反游戏服务条款。建议的最小可行路径大约需要 35–65 小时开发（兼职 2–3 周），之后用 4 周、每周 3 场、本人在场的试播验证。动手写代码之前，先确认账号拿得到 LIVE Studio 权限（需约 1,000 粉丝，而且 Mac 版只在部分国家开放）。

## 四种形式里只有礼物互动玩法有真实收入证据

先把概念拆开。平台上常见的"AI/自动化游戏直播"其实是四种完全不同的东西，商业前景也差得很远。

第一种是**礼物驱动的弹幕互动玩法**，也是唯一有大额公开收入数据的形式。抖音官方不叫它"游戏"，而是叫"弹幕互动玩法"，定义为"基于抖音直播场景的新型实时互动内容"。报道认为，避开"游戏"二字可能是为了绕开版号监管（[钛媒体/豹变, 2023-08](https://www.tmtpost.com/6649356.html)）。典型机制是一局约 30 分钟，观众发弹幕选边站队，用礼物召唤单位。以《萌宠宠之战》为例，最便宜的攻击约 0.1 元，顶级攻击约 170 元（1,200 抖币）。该作 2022 年 3 月首发抖音，**首月流水据报道超过 2 亿元**，上线约 4 小时就有上千名主播接入（[搜狐](https://www.sohu.com/a/733374651_355019)）。据报道，头部公司月流水达到 **3–4 亿元**，但同一篇报道也指出，这些公司高度依赖平台流量，前景并不乐观（[蓝鲸](https://www.lanjinger.com/d/221241)）。你看到的"打怪兽"直播，绝大多数属于这一类。

第二种是 **AI 主播（AI VTuber）**。最成功的案例 Neuro-sama 在 2026 年 1 月成为 Twitch 订阅数第一的频道，活跃订阅约 16.2 万，并刷新了 Hype Train 纪录（[Tubefilter, 2026-01](https://tubefilter.com/2026/01/05/neuro-sama-vedal987-most-subscribed-hype-train-record)）。第三方估计她仅订阅收入每月就至少 40 万美元（[Futurism](https://futurism.com/artificial-intelligence/ai-twitch-streamer-neuro-sama:)）。不过这个案例发生在 Twitch，不在 TikTok 或抖音，而且背后是多年的社群经营、人设打磨，加上开发者本人一直参与。它说明顶级 AI 人格能赚钱，不说明一个普通 AI 主播能在 TikTok 上收到礼物。研究笔记里没有找到任何 TikTok 或抖音 AI 主播公开礼物收入的案例。

第三种是**无人直播/录播循环**。这正是两个平台重点打击的对象（详见下一节）。早期非官方的"无人直播"玩法，如修狗云蹦迪、挤地铁，经常被封（[火山引擎开发者社区](https://developer.volcengine.com/articles/7545059534000095268)）。《修勾夜店》用约 1,000 元业余时间做成，因"利益诱导"被抖音多次封禁，最后转去了 B 站（[钛媒体](https://www.tmtpost.com/6649356.html)）。

第四种是 **AI 代打游戏和放置/挂机类游戏直播**。研究笔记里**完全没有找到这两类的收入或观看数据**。技术上也不现实：在 VideoGameBench 基准测试中，前沿视觉大模型的推理延迟成了实时游戏的"主要限制"，作者只好设计一个让游戏暂停等模型思考的 Lite 模式，表现最好的 Gemini 2.5 Pro 也只完成了完整基准的 0.48%（[arXiv 2505.18134](https://arxiv.org/abs/2505.18134v2)）。Claude 和 Gemini 玩《宝可梦》能跑通，前提是回合制游戏加上大量专用工具脚手架（[TechCrunch](https://techcrunch.com/2025/02/25/anthropics-claude-ai-is-playing-pokemon-on-twitch-slowly); [Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/google-openai-and-anthropic-are-competing-to-see-whose-ai-can-play-pokemon-the-best-twitch-streams-of-beloved-rpg-game-test-the-models-true-might)）。

| 形式 | 收入证据 | 平台风险 | 对你的可行性 |
|---|---|---|---|
| 礼物驱动阵营对战（自研） | 有，抖音头部月流水数千万至数亿元（2022–2023） | 中：需真人在场，避免赌博式机制 | **唯一推荐**，仅限 TikTok |
| AI 主播（LLM + TTS 人格） | 仅 Twitch 顶级案例 | 中高：TikTok 对 AI 语音态度收紧 | 可作为上述玩法的增强层 |
| 无人直播/录播循环 | 无合法案例，大量封号记录 | 极高 | 不做 |
| AI 代打第三方联网游戏 | 无数据 | 极高：违反游戏条款 | 不做 |

## 两个平台都在惩罚"无人在场"，抖音对马来西亚人基本关门

**抖音的规则最明确，执法也最重。** 2023 年 5 月，抖音规定虚拟/数字人直播"必须由真人驱动进行实时互动，不允许完全由AI驱动进行互动"，背后的真人还必须完成实名认证（[虎嗅, 2023-05](https://www.huxiu.com/article/1527728.html)）。2024 年 12 月，抖音明确禁止"数字人直播等无人虚拟直播形式伪装成真实直播"，并上线了自动拒绝作弊开播申请、循环文本检测和直播时长监控。2024 年下半年起，**处理录播直播间超过 17 万个、封禁账号超过 3 万个**，还清退了 11 家无人直播机构（[北京日报, 2024-12](https://news.bjd.com.cn/2024/12/11/10999495.shtml)）。2025 年初以来，又有**超过 45 万个录播或挂机直播间**被警告、断播或封禁，3.3 万个黑灰产账号被永久收回直播权限，一个运营录播作弊工具的团伙有 5 人以"提供侵入、非法控制计算机信息系统程序、工具罪"被刑拘（[中华网, 2025-09](https://m.tech.china.com/articles/20250925/202509251739304.html)）。2025 年 7 月，抖音还升级了团播规则，矛头指向虚假亲密的礼物诱导（[游民星空, 2025-07](https://www.gamersky.com/tech/202507/1970778.shtml)），这说明"礼物诱导"本身也在收紧。

即使抛开规则，**马来西亚人也很难在抖音开播和提现**。抖音长期没有开放海外注册，实名认证不支持外国证件（[星岛头条](https://www.stheadline.com/zh-hans/realtime-china/3420193/抖音开放国际注册-逾万仿冒外国用户账号被处理)）。一家马来西亚充值商指出，抖音支付仍然需要大陆身份证加国内银行账户（[topuplist](https://topuplist.com/zh-cn/blogs/detail/douyin-diamonds-top-up-malaysia-tng-duitnow-2026)，商业来源）。商家间流传的处罚清单还把"外国人直播"列为三级违规（[AMZ123](https://www.amz123.com/ask/DWBZgjtp)，第三方）。开发者那条路也不好走：主播必须加入有报白资格的公会才能挂载小玩法，提案通过率约十分之一，单款开发成本已涨到约 15 万元，有的厂商花到 20–30 万元（[界面新闻](https://www.jiemian.com/article/9219367.html)）。借用他人身份证去绕，会在平台风险之外再叠加实名造假风险。**所以抖音只能当作研究对象和设计参考，不是你的目标平台。**

**TikTok 的立场比较模糊，但方向一致。** 现行社区准则（2026-09-24 生效）规定，开播、送礼和使用变现功能都必须年满 18 岁；**"直播创作者要对直播中发生的一切负责"**，包括第三方工具的行为；反复违规可能导致直播限制乃至封号（[TikTok 社区准则：账号与功能](https://www.tiktok.com/community-guidelines/en/accounts-features)）。2024 年 5 月发布的 LIVE 变现准则规定，"不真实或低质量"的内容不能通过直播功能获利（[TikTok Newsroom, 2024-05](https://newsroom.tiktok.com/en-africa/tiktoklive)）。二手资料把以下内容归入低质量：预录、剪辑或循环视频冒充直播；"被动、无人值守或单调"的直播；"机械或循环的礼物请求"；主播不活跃时可能触发验证并被关播（[Sirency](https://www.sirency.com/blog/tiktok-live-not-eligible-for-recommendation)）。这些说法我们没能和 TikTok 原文核对。更值得警惕的是一份弱证据：某简报转述 TikTok 应用内"Inauthentic Gift Requests"页面，内容包括"No gift-driven score-tallying games"和"Avoid auto-games without creator mediation"（[Live Success](https://live-success.beehiiv.com/p/gifts-are-not-a-way-for-viewers-to-send-you-money)）。如果这条属实，"礼物计分对战"这个核心玩法本身就处在灰色地带。反方向的证据是，TikTok LIVE Studio 1.40.2（2026-11-19）内置了约 16 款模板互动游戏（[TikLive Games](https://tiklivegames.io/articles/tiktok-live-studio-interactive-games-library)，供应商博客）。平台既然自己提供这类游戏，至少说明它容许"有主播主持"的互动游戏。两边合起来看，合理的解读是：**有真人主持的互动游戏可以接受，无人值守的自动游戏不行。** 此外，TikTok Shop 从 2026 年起禁止购物直播使用 AI 语音、预录音频和静止画面（[AuditSocials](https://www.auditsocials.com/blog/tiktok-shop-high-quality-live-rules-2026-ai-voice-pre-recorded-audio-ban-live-shopping)）。这条只管购物直播，但显示了平台对自动化直播的整体态度。礼物触发转盘这类"赌博式"机制据称在直播中被禁（[streamer.guide](https://streamer.guide/guides/tiktok-live-rules)），必须避开。

**马来西亚的门槛**：至少有一份指南把马来西亚列为可用直播的国家（[ttcalculator](https://ttcalculator.net/learn/how-to-qualify-for-tiktok-live/)）。2023 年的资料显示，马来西亚主播可以在应用内直接提现到本地银行账户（[Vulcan Post](https://vulcanpost.com/812598/tiktok-live-malaysian-creators-full-time-livestream-career)，TikTok 赞助文章）。粉丝门槛普遍说是约 1,000，但各地区不同，TikTok 也在测试调整（[DemandSage](https://www.demandsage.com/followers-needed-for-tiktok-live/)）。**真正卡人的是推流工具。** LIVE Studio 要求游戏类创作者有约 1,000 粉丝（否则约 10,000），先给 14 天试用，Windows 优先，**Mac 版只在美国、英国和部分国家开放**。OBS 所需的 RTMP 推流密钥只发给有编码器权限的账号，标准不公开（[TokConnect](https://tokconnect.com/guides/tiktok-live-studio/)）。马来西亚 2026 年的官方粉丝门槛和 RTMP 资格都没能核实，只能在应用的 LIVE Center 里自己确认。

## 技术栈对前端开发者很顺手，最大风险是非官方数据接口

技术是这件事里最容易的部分，正好对上你的技能。**TikTok 没有公开的官方直播事件 API**，这一点在 Euler Stream、TikTokLive 和 tik.tools 的文档里都有说明（[TikTokLive](https://github.com/isaackogan/TikTokLive); [tik.tools](https://tik.tools/guides/tiktok-live-game)）。TikTok 官方的开发者产品是 Mini Games SDK，运行在 TikTok 应用内部，不提供直播礼物数据（[TikTok Mini Games SDK](https://developers.tiktok.com/docs/en/mini-games-sdk-overview)）。

可行做法是用开源的 **TikTok-Live-Connector**（Node/TS，约 2.4k 星）读取 TikTok 内部的 Webcast 推送。读取公开直播间不需要登录，它提供约 70 种事件，礼物事件自带连击处理。WebSocket 签名依赖第三方服务 Euler Stream。项目 README 自己写明"不是生产级 API"，TikTok 随时可能改协议，许可证是修改版 AGPL-3.0（[TikTok-Live-Connector](https://github.com/zerodytrash/TikTok-Live-Connector)）。Python 版 TikTokLive 也依赖 Euler 签名，同时有 Java、C#/Unity、Go、Rust 的移植版（[TikTokLive](https://github.com/isaackogan/TikTokLive)）。Euler 免费档每天 2,500 次请求，商业档 **50 美元/月**，每天 10,000 次（[euler-api-sdk](https://github.com/eulerstream/euler-api-sdk)）。托管替代方案有 tik.tools（提供 JSON WebSocket 和 7 天沙盒）（[tik.tools WebSocket](https://tik.tools/websocket)），以及 TikFinity + Streamer.bot 的零代码组合（[TikFinity](https://tikfinity.zerody.one/streamerbot-integration)）。**稳定性风险主要在签名服务，不在你自己的代码。** 签名服务挂掉或限流，礼物数据就断了。所以一旦要靠它赚钱，就要把 Euler 或 tik.tools 当作付费依赖来规划。

推荐的最小技术栈如下：一个 Node 边车进程负责接收事件，归一化成自定义 JSON（`{type, user, giftId, diamonds, repeatCount, text}`）后在 localhost WebSocket 上转播；游戏用 Vite + Phaser 3（或 PixiJS）写，固定 1080×1920 画布；最后在 LIVE Studio 里以"Link"来源加载游戏网址，或者作为 OBS 的浏览器来源（[TikLive Games](https://tiklivegames.io/articles/tiktok-live-studio-interactive-games-library); [TokConnect](https://tokconnect.com/guides/tiktok-live-studio/)）。这样不需要原生构建，React/TS 经验可以直接复用。抖音官方的弹幕玩法架构是"主播端 exe 客户端 + 开发者后端 WebSocket 中继"（[抖音开放平台](https://developer.open-douyin.com/docs/resource/zh-CN/interaction/introduction/zn/load)），和上面的边车设计同构。所以只要把事件源写成可插拔适配器，以后如果和抖音的厂商或公会合作，迁移成本也不高。

"AI 在玩"这一层应该**分层实现**。逐帧操作交给脚本或效用 AI（utility AI）机器人：你掌握游戏源码，可以直接读游戏状态，延迟在一帧以内，也没有 API 成本。大模型只做慢决策和解说，每 10–30 秒读一次游戏状态 JSON 加上最近的礼物和弹幕，输出策略和一句 TTS 台词。这样 1–5 秒的推理延迟被机器人掩盖，用小模型每小时成本只有几美分到几美元。这部分是基于上述基准测试的推断，没有直接来源，上线前要自己测。不要让视觉大模型逐帧看像素来玩。网上也**没有成熟的开源礼物对战游戏模板**，现成的成品基本是商业产品：itch.io 卖家、Crowd Control、StreamToEarn 等（[synclive](https://synclive.fr/en/comparatifs/logiciels-jeux-interactifs-tiktok-live)）。游戏层得自己写。好在被验证过的玩法很简单：弹幕选边加入阵营，礼物按钻石价值分档召唤小兵、增益或 Boss，点赞给小增益，屏幕上始终显示送礼者的名字（[tik.tools](https://tik.tools/guides/tiktok-live-game); [界面新闻](https://www.jiemian.com/article/9219367.html)）。

**游戏条款风险只出现在"用别人的游戏"时。** 在第三方联网多人游戏里跑机器人基本都违反条款，而且会被认真执法。2026 年 4 月，印尼中爪哇警方就和 Moonton 联手捣毁了一条主要的 MLBB 外挂供应链（[GosuGamers](https://www.gosugamers.net/mobile-legends/news/78242-mobile-legends-cheating-network-dismantled-by-moonton-and-indonesian-police)）。TikTok 也规定，未经许可直播他人内容可能被限制（[TikTok 社区准则](https://www.tiktok.com/community-guidelines/en/accounts-features)）。单机第三方游戏避开了"影响其他玩家"的问题，但还是要逐个核对发行商的直播政策。**自研游戏同时消除了发行商条款和版权两类风险**，剩下的只有平台规则：是否被判定为无人值守，礼物机制是否合规。

## 创作者只拿约一半礼物，散户收入常在每月几千元以内

钱怎么分，决定了这件事的上限。**TikTok 没有官方公布兑换比例**。官方钻石页面只说钻石"根据受欢迎程度"发放，没有固定美元锚定（[TikTok Support](https://support.tiktok.com/en/business-and-creator/video-gifts-on-tiktok/diamonds)）。行业估计是金币约 0.01 美元，钻石约 0.005 美元，TikTok 抽成"约 50–70%"（[Naavik, 2025-06](https://naavik.co/digest/converting-tiktoks-engagement-into-billions/)）。马来西亚 2023 年的数据是金币约 RM0.05 一枚，200 钻石 = 1 美元（约 RM4）（[Vulcan Post](https://vulcanpost.com/812598/tiktok-live-malaysian-creators-full-time-livestream-career)）。ABC 的一次实验发现，只有约 40% 的观众花费最终到了创作者手里（[InfluencerMarketingHub](https://influencermarketinghub.com/tiktok-live-gifts/)）。**按 40–50% 的创作者分成算，想每月净赚 RM1,000，观众每月要送出约 RM2,000–2,500 的礼物。** 在 TikTok 上，自己做游戏、自己开播的人能拿全部创作者分成，但拿不到其他主播使用这款游戏的分成，因为 TikTok 没有开发者分账机制。想赚其他主播的钱，只能像 itch.io 卖家那样把工具卖给他们。

抖音的分账结构给开发者提供了真正的被动收入，可惜你进不去。弹幕玩法的分账是平台 50%、主播加公会约 40–42%、开发者 8–10%（[钛媒体](https://www.tmtpost.com/6649356.html); [界面新闻](https://www.jiemian.com/article/9219367.html)）。一款游戏挤进排行榜前 30，开发者每月常能拿到"十几万"元的被动收入。但市场是二八分布，头部大多是团队作品，个人开发者常常一日爆红，之后服务器成本却持续在烧（[火山引擎开发者社区](https://developer.volcengine.com/articles/7545059534000095268)）。主播这一端，兼职公会主播每天播 3–4 小时，月入"几千元"，公会招募时说的"日入过万"是营销话术，还有人一周就放弃了（[钛媒体](https://www.tmtpost.com/6649356.html)）。约 2023 年就有报道说抖音和快手的直播互动游戏已经"遇冷"，B 站在上升（[CBNData](https://www.cbndata.com/information/242984)）。门槛低也带来大量换皮：做一款更好看的游戏，10 人团队约需 1.5 个月（[钛媒体](https://www.tmtpost.com/6649356.html)）。

TikTok 东南亚这边，竞争主要来自直播创作者数量本身在暴涨。2025 年东南亚加中亚地区有超过 1 亿名创作者开过直播，同比增长 77%，首次开播的人占一半以上（[TikTok Newsroom MY, 2026-01](https://newsroom.tiktok.com/tiktok-live-fest-2025-celebrates-the-power-of-community-and-authenticity-my?lang=en-MY)）。一篇 TikTok 赞助文章称，马来西亚头部主播平均月入约 RM20,000，每天约播 2.8 小时，但 TikTok 拒绝提供数据来源（[Vulcan Post](https://vulcanpost.com/812598/tiktok-live-malaysian-creators-full-time-livestream-career)）。粉丝团成员的送礼量是普通关注者的 3 倍（[Social Media Today](https://www.socialmediatoday.com/news/tiktok-adds-live-fan-clubs-to-drive-livestream-engagement/751564/)），说明礼物收入靠的是熟客关系，不是一次性的围观流量。**关键空白**：研究笔记里找不到任何一个东南亚 TikTok 互动游戏频道的公开收入，也没有小创作者每小时能收到多少钻石的数据。所以"每月几百到几千令吉"只是根据抖音散户数据和分成结构做的推断，不是实测数字。这也正是要靠试播来验证的东西。

## 最小可行路径：先过账号关，再花三周做一款阵营对战

建议的路线是把这件事当成**一个有明确止损点的 6–7 周实验**，而不是一份被动收入。第 0 步不写代码，先确认账号资格：粉丝是否达到约 1,000，能否拿到 LIVE Studio 或 RTMP 推流密钥，以及手上有没有 Windows 电脑（Mac 版 LIVE Studio 在马来西亚能不能用，必须自己在应用里确认）。资格不够的话，先用短视频涨粉，或者用 TikFinity 加现成的商业游戏（约 13.99 美元/月起）（[synclive](https://synclive.fr/en/comparatifs/logiciels-jeux-interactifs-tiktok-live)）播几场，零代码验证"有没有人会送礼"。

下表的工时是研究笔记里的个人估计，假设一位熟练的 TS/React 开发者，**没有公开案例做基准**：

| 阶段 | 工时 | 内容 |
|---|---|---|
| 0. 账号关 | – | 确认 LIVE Studio/RTMP、粉丝数、Windows 设备；不通过就先不写代码 |
| 1. 事件边车 | 4–8 小时 | TikTok-Live-Connector，事件归一化，礼物连击去重，断线重连，本地 WS 转播，离线模拟模式 |
| 2. 游戏核心 | 15–25 小时 | Phaser 3，1080×1920，双阵营对战，弹幕"1/2"加入，礼物分档召唤，排行榜，送礼者名字弹出 |
| 3. 机器人 NPC | 5–10 小时 | 效用 AI，冷场时让画面保持热闹 |
| 4. 推流配置 | 3–5 小时 | LIVE Studio Link 来源，安全区布局（顶部约 15% 放排行，底部约 20% 留给评论和礼物动画），音频 |
| 5. 加固 | 8–15 小时 | 限流，刷屏冷却，礼物 ID 映射表，测试直播 |
| **MVP 合计** | **约 35–65 小时** | 兼职约 2–3 周 |
| 可选：LLM 解说/策略层 | 10–20 小时 | 每 10–30 秒读状态 JSON，输出策略和 TTS 台词 |

运行成本每月 0–50 美元（Euler），加上少量 LLM API 费用和一台跑 LIVE Studio 的电脑。上线后的验证规则要定死：连续 4 周，每周 3 场，每场至少 1 小时，**本人出镜或全程实时语音**，与弹幕互动。不加转盘、抽奖这类机会性机制，不放预录音频。AI 解说只能作为你的搭档，不能替你主持。止损线（我的建议，非来源数据）可以这样定：如果 12 场后每场平均礼物折合不到约 RM20，或者场均同时在线长期只有个位数，就停掉开播，把游戏打包放到 itch.io 卖给其他主播，或者写成作品集和博客素材。三个风险要始终盯着，按严重程度依次是：账号推流资格；签名服务或协议失效；TikTok 对礼物诱导和自动化直播的审核。

## 结论

这次研究改变的关键认识是：那些"看起来很难"的打怪直播，**难度和吸引力都来自观众用礼物参与，不来自 AI 的操作水平**。所以真正值钱的能力是设计一个让陌生人愿意花 RM0.05 一枚金币、看见自己名字出现在屏幕上的局，而不是训练会玩游戏的 AI。偏偏这件事最依赖真人主持和熟客关系，两个平台的规则又都在把"无人在场"往外推，"全自动被动收入"这个设想从结构上就不成立。对你来说，开发成本低得几乎可以忽略，真正的成本是每周几个晚上的开播时间，以及一个外人无法控制的非官方数据接口。

另一个不明显的推论是，最稳的回报可能不在直播收入本身。在抖音，被动收入只属于游戏开发者，主播拿不到；TikTok 没有开发者分账，那么自研的礼物对战游戏加上可插拔的事件适配层，作为卖给其他主播的工具、作为"实时事件 + 游戏 + LLM 编排"的作品集项目，确定性可能比开播收入更高。这一点和你求职"AI 产品 + 前端"方向是一致的。建议把试播期当作一次低成本的市场调研：数据好就继续开播，数据差就把代码转成作品集或可售工具，两条路都不白做。
