# 2.17.0 升级说明（独立开发分支）

基准：公开 main `bb44c57faa7efbadf9cc409799274dbd5a616ea4`（2.16.0），PR #1 `de66304a3359e422c5397a6aa694246cd8991d56` 已是 main 祖先，后续选择性整合为 `a512a96`。未全量合并旧 PR，未删除原有词库、主题、图标、小组件或原有录音。未获得任何私有生产分支。

## 学习

- 每组默认 10 个词，可在设置调整 5–100；每日新词目标（原默认 20）独立。复习优先，已到期/逾期任务依现有队列安排。
- 复用项目现有的 `shared/scheduler.js`（ts-fsrs 6.0.1、srs-kit 1.0.1 内含 FSRS-7 实现及原许可）。困难度、两种稳定度、实际复习时间和原始 FSRS due 持久化；预计记忆率可按实际时间计算。
- 日级调度层取原始到期日本地午夜与下一学习日午夜中较晚者，将分钟/小时短间隔延迟到下一学习日。原始算法 due 与应用 due 分开，真实评分事件不伪造。默认保持率 90%（可调 70–99%）。
- 简洁会/不会和精细 Again/Hard/Good/Easy 两种模式；保留手动标记熟词。组末自测对每个错词最多一次，不重复增加正式复习记录；失误后的正式复习按实际评分排期。旧固定间隔卡片保留，首次新评分按真实历史重建记忆状态；已毕业旧卡片不自动重开。

## 原生模型

- gaojubs PR #1 的 Voice（Alba）与 Meaning（BGE）模型资源完整迁移，附许可及原作者署名。旧语义索引使用旧词条排名，新增经 CRC 1778085332 对齐的 rank→headword 字典；最终释义始终重新查询当前字典，找不到时忽略。
- 录音资源优先；未收录且 IPA 有 Core ML 接口时尝试合成，超时/缺失/错误则回退系统朗读。单任务、独立临时文件、晚到结果清理；后台释放模型。
- 中文搜索原有精确结果优先，结果不足再补语义模型建议。模型/引擎分别在后台队列加载和推理，查词预热。外部模型的切换不会覆盖内置模型。
- 设置新入口“本地模型”，可检查 IPA 接口、释放模型、查看与切换经签名外部模型版本。旧版 IPA 和网页无需新增原生模块即可进入页面并安全回退。

### 外部模型更新（默认关闭）

发布者须先在可信构建环境生成并保管 Ed25519 签名密钥。只将 32 字节原始**公钥**的 Base64 放到私有构建的 `expo.ios.infoPlist.CixuModelPublisherPublicKey` 中，再编译新 IPA。绝不能将私钥、token 或模型下载站账户信息放入项目、OTA 或模型 manifest。未提供公钥时不下载任何外部包；JS 不可自定义公钥。此仓库未配置公钥/生产服务器。

- 输入清单原始 UTF-8 JSON 和其 Ed25519 签名 Base64；不得重新序列化清单再验签。清单包含 `kind`（voice/meaning）、稳定 `version`、`apiVersion:1`、`files`；每个文件必须声明相对 `path`、HTTPS `url`、`size`（字节）、小写 `sha256`。具体目录布局与内置模型兼容（Voice: Text.mlmodelc/Sound.mlmodelc；Meaning: Meaning.mlmodelc/characters.txt/meaning.bin/rank-words.json；均含 integrity.json）。签名覆盖清单完整字节。
- 64 文件、512 MiB 总计上限，检查空闲存储、拒绝绝对路径/穿越、重复路径及非 HTTPS。下载时显示进度，支持暂停并保存 Expo 恢复信息；完整文件按 SHA 验证并复用，网络或校验失败保留上一激活版本。iOS 的暂停、续传和磁盘不足行为仍须真机验收。
- 原生模块重新验签并验证每个文件，模型加载和小推理预检通过后才将完整目录移至独立版本位置、原子切换指针。已有版本不可覆盖；保留旧版本用于选择回滚，支持切回内置。只有发布者签发的兼容数据包才可用，禁止远程 Swift/动态库/可执行代码。
- 在签名公钥配置和 iOS 真机流程验证前，不应将外部模型更新视为生产可用。

## 数据安全与兼容

SQLite 沿用原表，第一次升级写入旧数据库前，在同一事务里复制原始 learner/card/event 行到一次性快照；异常时事务全回滚，重复执行不覆盖原始快照。Web IndexedDB 新增备份 store，保留旧记录。设置“导出升级前备份”可导出原始版本再通过原恢复确认流程恢复。升级前务必在旧安装包导出独立备份；新 FSRS 记录不得直接导入旧版客户端。原有备份、词库导入、统计、主题与小组件文件仍在。

提交版版本 2.17.0、iOS build 5，Expo runtimeVersion 按 appVersion 隔离。公开社区仓库原先 `updates.enabled:false`，保持该配置且不引入私有 EAS 项目标识、URL 或生产签名。已有 Expo Updates、资源分包、差量补丁处理保留；生产 OTA 由发布者用自己的签名项目在对应 runtime 发出。原生新增需新 IPA，旧 IPA 不兼容本次 FSRS/原生变更的 OTA。业务逻辑后续更新需在该新 runtime 上发布。

## 构建与人工验收

macOS / Xcode / CocoaPods（有效开发签名，按 README 统一应用和 App Group 标识）：

```sh
npm ci
npm test
npm run check:ios
npm run export:ios
npx expo prebuild --platform ios
cd ios && pod install && cd ..
bash scripts/altstore-ios.sh
```

产物 build/Cixu-Icons.ipa（无 WidgetKit 扩展）及 build/Cixu.ipa（含扩展），用本人有效签名安装。Linux 可以完成 JS 测试、类型检查、JS 导出，不能替代 Swift 编译或 Core ML 实机。Xcode 编译/实际 IPA 安装、Core ML 语音和检索输出、真机 UI/音频会话、断点续传、磁盘不足、原生签名模型兼容、生产 OTA 服务均需设备测试。建议先备份、在独立测试安装中检查至少 20 个新词、两次跨天复习、四级改判、重复点按/断网/后台/重启、词库导入和小组件，再决定合并主分支。
