# 可选本机实时语音：授权边界及构建方法

公开开发分支仅提供 Swift Core ML 推理接口、字词转写、签名模型管理、缓存/音频处理，并保留原有全部 Alba 预录音与系统语音。**不包含 PR 中的 `Voice/Text.mlmodelc`、`Voice/Sound.mlmodelc` 及权重。** 无授权模型时，设置明确显示缺少权重，Alba 实时模式安全回退到原录音或系统英式语音；语义索引及 Core ML Meaning 资源不受影响。

原作者 [gaojubs PR #1](https://github.com/db4n6jwswj-byte/Cixu-iOS/pull/1) (de66304a3359e422c5397a6aa694246cd8991d56) 的两个语音模型 metadata 标注 Piper en_GB-alba-medium / CC BY 4.0。[固定 Alba 模型卡](https://huggingface.co/rhasspy/piper-voices/blob/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/en/en_GB/alba/medium/MODEL_CARD) 记录了 CC BY 4.0 的训练语料及来源；[Piper 的许可说明](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md) 指出模型卡的训练数据许可不能直接等同于权重分发许可。上游当前仓库级 MIT metadata 不是这份固定转换权重的明确再分发授权。源转换脚本未记录 ONNX 精确哈希，不能宣称复现了该固定模型权重。原作者归属、训练数据许可、转换信息和 MIT 语义模型全文随 App 鸣谢保留。

如果构建者另行获得了本地使用和所需分发权利，可将通过合法来源取得的兼容编译模型放在 `modules/cixu-widgets/ios/Voice/`，结构：

```
Voice/
  Text.mlmodelc/…
  Sound.mlmodelc/…
  integrity.json
```

模型数据契约：Text 输入 int32 `[1,n]` 的 `signs` 与 float32 `[1,2,n]` 的 `noise`，输出 `mean`/`spread` 为 float32 `[1,192,n]`，`length` 为 float32 `[1,1,n]`；Sound 输入 float32 `[1,192,k]` 的 `columns`，输出 `samples` 为 float32、每列 256 个样本，22,050 Hz。真实设备是否成功加载/推理仍须实际验证。

`integrity.json` 应列出实际模型每一份文件的 SHA256，格式 `{ "source": "实际来源与版本", "files": { "Text.mlmodelc/相对路径": "64位小写sha256", … }}`。本仓库仅保留原 PR [参考校验和](voice-reference-integrity.json)（不含任何模型内容），用于有授权的本地兼容包来源核对；不能把校验和当作授予权利。重新构建/不同来源包应提供自身真实签名及相同兼容格式。请在构建时附相应实际许可与归属，不把权重、私钥或服务凭据写入 Git。

执行 `node scripts/verify-native-models.cjs` 验证本地已提供资源；未提供 Voice 是有效的构建选择。仅完整的 Voice 三项资源存在时 Podspec 才加入 `CixuVoice.bundle`。本机 Voice 目录默认同时被 `.gitignore` 和 `.easignore` 排除，**不会自动上传到 EAS**。默认公开版可只用语义模型和原录音；要把自备模型送到第三方构建服务或发布 IPA，必须另行确认分发/处理授权。`scripts/altstore-ios.sh` 对最终 Xcode archive 中的实际模型 bundle 路径、manifest 和所有声明文件哈希再次检查，防止 CocoaPods 打包丢失、旧包残留。Linux 上已通过源码校验和模拟 bundle 失败/成功测试，不等于实际 macOS archive 或 iOS 真机验证。
