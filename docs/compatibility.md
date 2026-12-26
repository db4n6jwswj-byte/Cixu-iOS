# Cixu 原生／功能／数据库兼容边界

| 应用 | 原生接口 | 学习数据库 | 模型契约 | Expo runtime |
|---|---:|---:|---:|---|
| 原公开 2.16.0 及旧 IPA | 旧二进制实际能力 | 原始学习格式 | 以实际原生模块为准 | appVersion |
| 本分支初期 2.17.0（未发布） | 1 | 无原子会话表 | 1 | 2.17.0 |
| 本分支 2.17.1（须编译新 IPA；未发布） | 2 | 3 | 1 | cixu-ios-n2-db3-m1 |

版本 2.17.1/build 6 不等于热更新版本。已运行的 JS 功能版本由其 bundle 定义；新版通过原生只读能力查询返回安装 IPA 的 CFBundleShortVersionString、CFBundleVersion、API/DB/模型契约和 runtime。旧二进制不存在对应方法时安全回退，不声称识别出未验证的构建号。Native app 的 runtime 由签名 IPA 构建时固定。

SQLite `user_version` 接受 0–3，检查后在事务内添加会话表并标记 3。迁移前检查与事务内检查共同防止并发降级，并拒绝不兼容库的后续读写。新版本拒绝打开比自身新的 schema，避免写坏；IndexedDB 使用 schema 3，并由浏览器拒绝旧版本打开新数据库。**原有 IPA 本身不懂这个保护，禁止在新库升级后用旧 IPA 覆盖安装作为回滚手段。** 升级前导出完整学习备份；原数据迁移前备份与事务失败回滚仍保留。旧机械毕业词在首次加载时仅用真实完整历史重放 FSRS，备份原始毕业行到 `migration_backup_grad_2171`（Web独立备份键），不会伪造评分；历史缺失或日期超出支持范围者保持旧记录，显式熟词依然暂停。日期计划新增可选 `dueDay` 和 `earlyReview`，旧备份仍可读；标准 FSRS 到期时间 `fsrsDue` 不改。用户级备份格式仍为原格式 v2，未把数据库 schema 3 当成导出格式版本；会话游标固化在设备的学习数据库中。

仅在三维兼容矩阵完全保持不变、具备真实生产签名及正确 OTA 项目配置的情况下，才能单独发布业务逻辑更新。更改 Swift 原生 API、持久化结构或模型接口格式时必须更改对应边界与 runtime，重新编译 IPA。项目 `expo.extra.cixuCompatibility` 必须随同更新清单；新版主动检查手动查询清单，若声明缺失、runtime 不同或任一边界不匹配，在 fetch 前失败。冷启动依靠 Expo 的原生 runtime 校验及发布者构建时配置的更新签名，不能将 JS 检查替代签名。回滚到同一 runtime 的嵌入版不等于降级数据库或原生二进制。

社区版继续 `updates.enabled:false`，未加入生产 URL、EAS projectId 或密钥。当前无权验证生产服务器/签名，未实际发布 OTA，也未进行 Xcode / iOS 真机测试。所有 npm 测试为本地 JS / SQLite / 构建配置验证。

Web 自动回归使用固定版本 `fake-indexeddb@6.2.9`（Apache-2.0，零运行时依赖，仅 devDependency）实际执行本项目 IndexedDB 适配器的内存模拟，覆盖旧连接阻塞/升级、并发同版本写入只成功一项、失败回滚、未知旧游标、真实历史恢复、16种无效备份拒绝与重导入幂等。它不模拟 Safari 页面渲染，也不是实际浏览器或 iOS 验证。

## 语义查询桥接 v1

新 IPA 内的 CixuMeaning 模块在原来的串行队列里管理查询缓存。JS 端从 src/modelCapabilities 导入以下可选方法。先探测能力，旧 IPA 没有接口时沿用原查询流程。

- meaningRuntimeInfo() 返回 api、capacity、maxCapacity、entries、hits、misses、edition 和 warmed 整数字段。未支持、版本未知或返回值异常时为 null。不会触发模型加载，不返回查询文本。
- setMeaningCacheSize(n) 调整本次进程的条目上限。默认 12，支持 0 至 32 的整数，0 立即清空并停用。缩容时淘汰最久未使用的查询。返回布尔值。
- clearMeaningCache() 清除查询结果和计数器，保留已预热的模型和容量。与用户保存的查词历史无关。返回布尔值。

相同模型、输入与结果数量才复用缓存。无结果和失败的请求不缓存。释放模型时清空结果并重置预热状态。热更新可调用已存在的接口，无法替换 Swift 或添加原生模块。

真机回归步骤

1. 选择已验证的语义模型，清缓存，重复一次有结果的相同查询，确认 misses 和 hits 各增加 1。
2. 容量设为 0，确认 entries 为 0，再次查询应正常返回且不命中缓存。
3. 恢复容量 12，切换模型或退到后台，确认上次查询缓存不会复用。用旧版 IPA 检查接口缺失时查询仍正常。
