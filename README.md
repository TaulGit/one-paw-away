# 就差一爪 · One Paw Away

[网易神游「就差一点点」](https://sy.163.com/cms/1345123/yurezhousai.html)主题作品。一款可以单指玩的物理弹射小游戏。

![游戏标题画面，取自本地桌面布局](docs/home.jpg)

## 关于游戏

你是白猫阿团。黑猫小满被许愿灯带到了月牙上。越过灯河、竹海和云阙，在天亮前牵住它的爪。碰到月牙就算过关，途中摘下的星星能解锁飞行尾迹。四幕共 32 关，另有 4 关轻爪试炼和每日九跳挑战。

最险的一刻发生在擦肩之后。飞行轨迹和月牙的距离先变小再变大，如果最近处还差不到一爪，画面就会停住。趁金圈还在，点一下抓住小满。轻爪试炼则把规则翻过来，小满睡着了，直接撞上去会惊醒它。只有从金环里擦过才能收下月印。

![本地游戏界面截图，从左至右为第一关、空中定格、轻爪试炼和结算](docs/gameplay.jpg)

## 操作说明

点「开始追月」。在屏幕任意空白处朝要飞的方向滑动，松手起跳。飞行中再按住一次即可定格，换个方向滑动并松手再扑。只差一爪时，赶紧轻点屏幕伸爪。碰到月牙过关，失败后可立即重试。电脑也可用左右方向键瞄准、空格发射或定格，R 重试，Esc 暂停。点首页问号可先练习伸爪。

| 操作或机关 | 用法 |
| --- | --- |
| 瞄准 | 顺着想飞的方向滑。初速度固定，拉长手势方便微调。 |
| 空中轻点 | 保持定格，等下一次滑动。右侧三角按钮可恢复原方向。 |
| 光墙和云鼓 | 两侧光墙会反弹。碰到青鼓时，沿碰撞点的法线反射。 |
| 乌云和光环 | 远离带刺的红云。蓝紫光环成对传送，出口保持入射速度。 |
| 引路 | 关卡左下角或 H 键开启。对准金线，在拐点附近会自动定格。 |
| 试试伸爪 | 从问号进入，阿团会自动起跳。第一轮等待你点中金圈，第二轮有 1.46 秒，第三轮只有 0.66 秒。练习不计分，退出后原关卡从暂停处继续。 |
| 练习设置 | 设置里可以调慢闯关速度、显示上次轨迹、关闭声音和减少动态效果。 |
| 键盘 | ← → 或 A D 调角度，Shift 微调，↑ ↓ 快速朝上朝下。空格或回车发射、定格和伸爪。 |
| 手札 | 每幕最后一关解锁一段回忆和一枚可挑战的月印。可回看最佳路线，补齐 96 颗星，解锁共 5 条尾迹。 |

![本地练习画面，点首页问号，再点试试伸爪](docs/lesson.jpg)

### 每日九跳

按北京时间每天从九组关卡中各选一关，同时决定是否左右镜像。每条路线只跳一次，失误就换下一条，整轮可以再来。当天所有人面对相同的九跳。提交成绩需要玩家主动点击，神游榜保留当天个人最高分。

每关过关得 1000 分，每颗星加 250 分。一跃直达加 200 分，伸爪成功加 150 分，每次擦过不同的乌云加 100 分，最高 300 分。每多连过一关加 100 分，最高 500 分。失误本关得零分并中断连胜。每日挑战关闭引路、慢速和单关重试。

## 本地运行

建议使用 Node.js 24.15 或更新的 Node.js 24 版本，项目提交了 npm 锁文件。仓库固定文本换行为 LF，避免 Windows 自动转换换行后与平台的文件校验不一致。使用 `npm ci` 安装开发工具，浏览器运行时无需游戏引擎或框架。

```sh
npm ci
npm run dev
```

打开 [本机游戏](http://127.0.0.1:5173/)。开发服务器只监听本机。也可以生成一个无需网络、可双击打开的版本。

```sh
npm run offline
```

输出在 `release/就差一爪.html`。单文件包含图像、字体和音效程序，关闭后进度结束。神游内通过官方 SDK 提供账号存档、每日榜和挑战链接。独立运行时不会发起计费或创建模拟账号。

### 测试与构建

```sh
npm test
npm run solve -- --stress
npm run build
npm run dev -- --dist
```

- `npm test` 运行 Node 测试。物理、输入状态机、整段闯关、每日结算、回放、存档和错误恢复均在本地验证。DOM 测试用 jsdom，平台接口使用测试替身。
- `npm run solve` 从手工编排的 `tools/routes.mjs` 计算发射角、转向时刻和星位，重建 `src/levels.js`。求解器和游戏共用固定步长的物理计算。加 `--stress` 会测试发射角和转向角分别偏离最多 2 度、转向时刻偏离最多 0.1 秒的情况。
- `npm run build` 把运行文件复制到 `dist/`。预览和上传都使用这份目录产物。上传前会检查游戏介绍与操作说明的一致性。
- `npm run boards -- 1 10 22 32` 用原生画布输出关卡构图。 `npm run proof -- --dist home-1366-768 first-390-844 turn-390-844 reach-390-844 result-390-844` 使用本机 Chromium 进行离线静态排版截图，可设置 `CHROME_PATH`。输出在 `.audit/`，不含平台登录或联网验证。构建后运行 `npm run screenshots` 可重新生成 README 的标题、桌面、竖屏玩法和伸爪练习截图。

![本地桌面布局的游戏运行截图](docs/desktop.jpg)

## 神游预览和草稿

原作的神游编号为 `1020487`，清单已经指向原作品。维护者需要先完成 `star-letter login`。独立衍生项目请使用自己创建的游戏和排行榜资源。活动报名窗口以官网为准。

```sh
npm run build
star-letter check
star-letter doctor
star-letter dev --open
star-letter status
```

预览按钮由本机 CLI 提供。在预览页中选择本作品。项目根的 `star-letter.mock.ts` 仅用于预览，排行榜的模拟档由平台提供。维护现有作品时先核对活动和详情页素材，再保存草稿并校验远端文件。

```sh
star-letter game detail 1020487
npm run promo:prepare
star-letter check
star-letter publish --draft
npm run draft:check
```

预览榜单规则放在 `platform/board.json`，能力声明在 `platform/capabilities.json`。首次创建衍生作品需要把榜单协议配置到自己的编号上，再用 `star-letter leaderboard board list` 核对。详见[平台接入和验收记录](docs/platform.md)。

## 代码与素材

| 路径 | 内容 |
| --- | --- |
| `src/physics.js` | 120 Hz 固定步长、重力、弹性反射、传送、擦边距离、预判和得分 |
| `src/session.js`、`src/drill.js` | 定格转向、伸爪窗口、跨帧率回放、每日九跳和独立的三轮伸爪练习 |
| `src/app.js`、`src/hud.js`、`src/screens.js` | 输入管理、菜单、回忆、结算与模式切换 |
| `src/paint.js`、`src/sound.js` | Canvas 角色、粒子和轨迹，Web Audio 合成乐曲与效果音 |
| `src/platform.js`、`src/progress.js` | 云存档、个人最佳回放、榜单和好友挑战 |
| `art/` | 原始插画、透明图集、字体源文件及生成提示记录 |
| `assets/` | 已切分和压缩的游戏素材 |
| `platform/` | 封面、图标和神游配置 |
| `tools/`、`tests/` | 构建、资源处理、关卡求解、截图及验证脚本 |

游戏美术按原创角色和分镜使用 OpenAI 图像生成工具制作。原始 PNG、提示与参考图关系见 [art/prompts.json](art/prompts.json)。原图可以直接编辑，替换图集后执行 `npm run art` 生成 WebP、图标与封面。如果格子位置改变，先调整 `tools/atlas.mjs` 的切片坐标。音乐、音效和粒子由项目代码实时生成。

标题及部分标签使用 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng) 的字形，遵循 [SIL OFL 1.1](art/font/OFL.txt)。已提交可运行的 WOFF2 字体子集。制作脚本默认沿用本版字体时间戳，便于同版本重复构建。修改中文后可用 Python 3 重新生成。

```sh
python -m pip install -r tools/font-requirements.txt
python tools/font.py
npm run build
```

玩法研究参考了 [Tiny Wings](https://apps.apple.com/us/app/tiny-wings/id417817520) 的单指节奏、[Golf Peaks](https://store.steampowered.com/app/923260/Golf_Peaks/) 的短关卡，以及 [Superflight](https://store.steampowered.com/app/732430/Superflight) 的近距离奖励。关卡、角色和游戏代码均为本项目制作。

## 当前状态

主线、试炼、结局、手札、每日九跳和离线版已完成。神游已保存草稿并绑定本期活动。平台实机触控、登录握手、真实云端读写与榜单提交、好友入站仍需在创作者预览中体验。

## 详情页宣传素材

首位是 [21.8 秒玩法短片](promo/trailer.mp4)。接下来依次展示 [转向](promo/01.jpg)、[云鼓](promo/02.jpg)、[传送](promo/03.jpg)、[轻爪](promo/04.jpg)、[手札](promo/05.jpg)和[每日九跳](promo/06.jpg)，最后是 [23 秒轻爪挑战片](promo/challenge.mp4)。[封面](platform/cover.jpg)和[图标](platform/icon.png)单独提供。游戏只加载 `dist/` 内的资源，宣传片不占玩家启动流量。

![按神游展示顺序排列的宣传图和两段视频的画面](docs/promo.jpg)

在项目根目录运行以下命令。需要 Node、Python 3 和 Chrome 或 Chromium。非标准安装路径可设置 `CHROME_PATH`。如果已通过 `FFMPEG` 指定支持 H.264 和 AAC 的可执行文件，可以跳过 Python 依赖安装。

```sh
npm ci
python -m pip install imageio-ffmpeg==0.6.0
npm run promo
npm run promo:portrait
npm run promo:kit
```

- `tools/promo.mjs` 用游戏的 `Flight` 和 `Painter` 按关卡的参考操作演示四次通关，生成短片、配乐和前四张宣传图。
- `tools/gallery.mjs` 使用本机临时页面和 `tools/states.mjs` 的静态场景，重现前两幕手札、2026 年 12 月 20 日第九跳和结算。成绩由本地物理和计分程序计算，不读写线上玩家信息。
- `tools/film/` 是第二支短片的可编辑工程。`takes.mjs` 在两关轻爪试炼中依次产生撞醒、超时、伸爪成功和终章通关四个结果。`view.mjs` 单独布置横竖屏镜头和手势，`score.mjs` 在物理事件发生时加入节拍和音效。可用 `npm run promo:proof` 先导出分镜预览。
- `npm run promo:portrait` 另存 1080 × 1920 竖屏片至 `release/`，只作手机宣传备用。执行 `npm run promo:kit` 后，`docs/promo.jpg` 用真实视频帧和成图生成。成品 `release/就差一爪-神游宣传包.zip` 包含按展示顺序编号的八项素材、封面、图标、竖屏片、总览和文案。打包时会逐项回读 ZIP 核对文件。
- `npm run promo:check` 只检查本地文件，完整解码音画，检查尺寸、时长、体积、容器和封面图标。
- `npm run promo:prepare` 读取已登录账号的草稿。对已有宣传逐项比对顺序和文件内容，只上传末尾缺少的内容，更新本地清单。它不会保存草稿或正式发布。发现远端有新内容或本地改了旧图时会停止，需人工合并后继续。
- `npm run draft:check` 按当前作品的首次发布前草稿状态验收。比对详情字段、活动、宣传顺序和内容，并按 SHA-256 比对所有运行文件和封面。正式上线后需根据线上版本另行核验。

保持 `promoMedia` 和其他信息一起写入 `star-letter.json`。0.1.59 版 CLI 没有自动回填宣传列表，单独提交宣传字段也可能清空编辑详情。不要在衍生项目中复用原作的游戏编号或素材地址。
