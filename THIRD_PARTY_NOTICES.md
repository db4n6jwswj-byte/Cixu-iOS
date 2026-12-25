# 第三方许可与署名

根目录的 [LICENSE](LICENSE) 适用于发布者有权按 MITNC-1.0 许可的原创部分。以下第三方代码、数据集和独立内容仍按各自条款提供，不因与程序一起分发而附加 MITNC-1.0 第 2 条的限制。

## 程序和依赖

- [shared/scheduler.js](shared/scheduler.js) 在文件开头保留了 ts-fsrs 6.0.1 的 MIT 声明和 @open-spaced-repetition/srs-kit 1.0.1 的 BSD 3-Clause 声明。
- npm 依赖的准确版本见 [package-lock.json](package-lock.json)。依赖本身由 npm 安装，各自保留原许可。
- SF Symbols、系统字体和系统朗读由运行设备提供。本仓库没有复制这些系统字体、符号库或系统语音模型。

## 词库与例句

- [assets/book.json](assets/book.json) 的 `sources` 包含编选方法、原始版本、署名、许可文本以及部分原始文件摘要。词序的选编按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供，基础词库及修订数据应与上游来源信息一起保留。
- [assets/reading-edition.json](assets/reading-edition.json) 和 [assets/reading-notes.json](assets/reading-notes.json) 保存修订版新增、移出和改写的内容。词条编号与旧版学习记录保持兼容。
- 词典及词形来自 ECDICT。词汇分级与音标参考 Octanove、CEFR-J、Britfone 与 CMUdict。各自的声明见下文，CEFR-J 的署名要求单独保留。
- [assets/examples.json](assets/examples.json) 和修订版例句含 Tatoeba、FLORES、中文维基词典及词序原创内容。保留逐句来源、作者、编号、许可标记与繁简转换记录。不同来源的文本分别遵守各自的使用条件。
- 小组件从同一词库抽取示例，沿用词库及例句的相应许可。
- [gaojubs 提交的 PR #1](https://github.com/db4n6jwswj-byte/Cixu-iOS/pull/1) 提供了词组、口语义、考试词库、音标修订与容错搜索的基础。派生词关系由该贡献中的 ECDICT 词头、释义和构词规则筛选，经补充校对后保存在 [word-families.json](assets/word-families.json)。保留 ECDICT 声明。
- [notices.json](assets/notices.json) 的 `exams` 和 `phonetics` 分别记录考试词库和补充音标的来源与许可。考试例句的原始编号和作者见 [exam-examples.json](assets/exam-examples.json)。`wordnet` 和 `profile` 保存离线参考词典的 WordNet、词形和分级资料声明。

## 今日推荐（选择性移植）
- [gaojubs/Cixu-iOS mix 851b551](https://github.com/gaojubs/Cixu-iOS/tree/851b551962a9d29486fb741990d4e47409c6a602) 的 `src/dailyWord.js` 与 `assets/daily-words.json`：Cixu contributors / gaojubs。算法代码保留仓库 MITNC-1.0 许可与归属。
- 原 fork [THIRD_PARTY_NOTICES.md](https://github.com/gaojubs/Cixu-iOS/blob/851b551962a9d29486fb741990d4e47409c6a602/THIRD_PARTY_NOTICES.md) 的「今日推荐」声明：推荐的单词选自以上词库，释义、例句和译文由词序编写，采用知识共享署名—相同方式共享 4.0 国际许可。https://creativecommons.org/licenses/by-sa/4.0/ 。本次词表逐行原样保留，独立适用 CC BY-SA 4.0，不额外附加代码许可限制。编辑适配仅涉及推荐卡与本地学习／练习入口。

## 离线音频

`assets/Alba.db` 和 `assets/voice/lines-*.db` 是预合成的 MP3 读音分片。例句朗读沿用相应原文的许可。Core ML 语义搜索资源与实时朗读接口来自 gaojubs 的 PR #1；语音权重不在公开源码中分发。见 [补充许可声明](docs/coreml-pr1-notices.md)，语音、语料及制作说明见下文。

## 随包声明原文

以下内容与 [assets/notices.json](assets/notices.json) 中「来源与鸣谢」的对应条目相同。


### 词库来源

    十年高考阅读进阶 · 词序选编

    CC BY-SA 4.0

    https://creativecommons.org/licenses/by-sa/4.0/

    选词与排序、字段格式整理、部分释义重写及编辑原创例句。基于下列开放数据进行筛选与编排。原数据的署名和许可见各项。

    ────────

    ECDICT

    Copyright (c) 2025 Linwei

    https://github.com/skywind3000/ECDICT/tree/39cfb9672c0906b63569e0453c2e6abfb9ab182a

    d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc

    MIT License

    Copyright (c) 2025 Linwei

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.


    考试标签、两个语料词频排序、释义和主音标。清理专业行、词形、部分冗义和旧式音标，精选条目采用编辑释义。

    ────────

    Octanove Vocabulary Profile C1/C2 1.0

    Octanove Labs

    https://github.com/openlanguageprofiles/olp-en-cefrj/blob/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/octanove-vocabulary-profile-c1c2-1.0.csv

    18c33a407f2f89f7b8de9671c6d45fe3ea0bce45e7d2d7dcaab48d73e0f7b380

    CC BY-SA 4.0

    https://creativecommons.org/licenses/by-sa/4.0/

    https://github.com/openlanguageprofiles/olp-en-cefrj/blob/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/README.md

    按词头取已标注义项中的最低级别，用于筛除基础词并限制高阶词。

    ────────

    The CEFR-J Wordlist Version 1.5

    The CEFR-J Wordlist Version 1.5. Compiled by Yukio Tono, Tokyo University of Foreign Studies. Retrieved from http://www.cefr-j.org/download.html on 1/20/2020.

    Tono Laboratory at TUFS (Tokyo University of Foreign Studies)

    https://github.com/openlanguageprofiles/olp-en-cefrj/blob/d4e45b75b38f27b30dfc5c44d8c571aec7e7092f/cefrj-vocabulary-profile-1.5.csv

    b0dd3c635f1c9a4fdf1490c7e5b7c48e8bbe55b652ad0c9860a95f98e10ae498

    CEFR-J vocabulary and grammar profile datasets can be used for research and commercial purposes with no charge, provided that you cite the dataset properly. The copyright belongs to Tono Laboratory at TUFS (Tokyo University of Foreign Studies). Neither CEFR-J nor Open Language Profiles is responsible or liable for any inaccuracies in the dataset or any damage resulting from using the dataset.

    按词头取已标注义项中的最低级别，用于筛除基础词并限制高阶词。

    ────────

    Britfone 3.0.1

    José Llarena

    https://github.com/JoseLlarena/Britfone/tree/1062be14adc96c358f2087ac5449d72130c7a6f4

    59f197e98520856d1cc88e380beb54e4314d8712efc4d588b6778819c502d920

    The MIT License (MIT)

    Copyright (c) by 2017 Jose Llarena

    Permission is hereby granted, free of charge, to any person obtaining a copy of
    this software and associated documentation files (the "Software"), to deal in
    the Software without restriction, including without limitation the rights to
    use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
    the Software, and to permit persons to whom the Software is furnished to do so,
    subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
    FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
    COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
    IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
    CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

    Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.

    Redistribution and use in source and binary forms, with or without
    modification, are permitted provided that the following conditions
    are met:

    1. Redistributions of source code must retain the above copyright
       notice, this list of conditions and the following disclaimer.
       The contents of this file are deemed to be source code.

    2. Redistributions in binary form must reproduce the above copyright
       notice, this list of conditions and the following disclaimer in
       the documentation and/or other materials provided with the
       distribution.

    This work was supported in part by funding from the Defense Advanced
    Research Projects Agency, the Office of Naval Research and the National
    Science Foundation of the United States of America, and by member
    companies of the Carnegie Mellon Sphinx Speech Consortium. We acknowledge
    the contributions of many volunteers to the expansion and improvement of
    this dictionary.

    THIS SOFTWARE IS PROVIDED BY CARNEGIE MELLON UNIVERSITY ``AS IS'' AND
    ANY EXPRESSED OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO,
    THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
    PURPOSE ARE DISCLAIMED.  IN NO EVENT SHALL CARNEGIE MELLON UNIVERSITY
    NOR ITS EMPLOYEES BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
    SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
    LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
    DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
    THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
    (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
    OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.


    补充 ECDICT 缺失或不清晰的读音。保留来源的音素及重音表示；去除音素间的空格。

    ────────

    Tatoeba English CC0

    https://tatoeba.org/en/downloads

    2026-11-21

    c2e2edd063a31cbbc8e416a4858225e934bbb0afff485031821e59f230ccf1ca

    CC0 1.0 Universal

    https://creativecommons.org/publicdomain/zero/1.0/

    https://tatoeba.org/en/sentences/show/{id}


### ECDICT

    MIT License

    Copyright (c) 2025 Linwei

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.


### 双语例句

    词序《十年高考阅读进阶》双语阅读例句

    词序编写的例句、原创中文译文、用法说明及本次选编采用知识共享署名—相同方式共享 4.0 国际许可。来源字段保留各项公开作品自身的署名及许可。此语料把英语词头与阅读语境相关联。部分英中句对可以同时展示两个词在同一语境中的用法。
    https://creativecommons.org/licenses/by-sa/4.0/

    Tatoeba 社区贡献者

    每条直接对应的英中句对保留 enId、zhId、enAuthor、zhAuthor 和两侧的许可。文字可凭编号在 https://tatoeba.org/en/sentences/show/ 后接相应数字查询。常规文本采用 CC BY 2.0 France，CC0 句子分别标记。zhSimplified 表示中文做了繁简字形转换。早期词库使用的 Tatoeba 英语 CC0 句子也保留了编号，其本次配套中文由词序编写。
    https://tatoeba.org/en/downloads
    https://tatoeba.org/en/terms_of_use
    https://creativecommons.org/licenses/by/2.0/fr/
    https://creativecommons.org/publicdomain/zero/1.0/

    FLORES-200，NLLB Team，2022

    英中对照来自 FLORES-200 的 eng_Latn 与 zho_Hans。每条保留公开开发集 dev 或 devtest、一基行号及随数据提供的维基原文地址。来源文章由维基教科书、维基导游及维基新闻的贡献者编写，中文来自语料对齐译文。FLORES-200 文本按 CC BY-SA 4.0 分发。
    https://github.com/facebookresearch/flores/tree/main/flores200
    https://creativecommons.org/licenses/by-sa/4.0/

    中文维基词典贡献者

    选用中文维基词典英语词条里的双语示例。词头字段可以定位至 https://zh.wiktionary.org/wiki/ 的对应词条，词条历史列出贡献者。文本采用 CC BY-SA 4.0。zhSimplified 表示中文做了繁简字形转换。结构化数据由 Tatu Ylönen 等维护的 Wiktextract 提取，使用 2026-11-01 中文维基词典快照，取自 Kaikki。
    https://kaikki.org/zhwiktionary/rawdata.html
    https://github.com/tatuylonen/wiktextract
    https://creativecommons.org/licenses/by-sa/4.0/


### Alba 英式发音

    词序 iOS 内置词条英式发音 · Alba

    初版词库中的单词使用 Piper 的 en_GB-alba-medium 神经语音模型单独合成。生成步骤包括根据音素对齐裁去多余的首尾停顿，并将单声道音频编码为 Ogg Vorbis。iOS 版将这 3,000 条 Ogg Vorbis 读音逐条转码为 22,050 Hz 的单声道 MP3，在编码前为较强的声音保留峰值余量。语速、音高与词条顺序保持不变。Alba.db 按顺序存放独立的 MP3 片段，Alba.json 记录每个词在音频包中的起始字节与长度。这部分原音频包含预先合成的读音及索引，不包含模型权重或合成工具。实时朗读接口及模型资源许可边界见另项。

    Piper 生成工具项目
    https://github.com/OHF-Voice/piper1-gpl

    合成音色为 rhasspy/piper-voices 的 Alba，使用版本
    5ec43b186ef915a195d3ddbcfd9916e76c503c3f
    https://huggingface.co/rhasspy/piper-voices/blob/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/en/en_GB/alba/medium/MODEL_CARD

    训练语料 Alba speech corpus（2019），由 Cassia Valentini-Botinhao 与 Junichi Yamagishi 发布于爱丁堡大学。模型卡列出此语料的许可协议为 Creative Commons Attribution 4.0 International。
    https://doi.org/10.7488/ds/2506
    https://creativecommons.org/licenses/by/4.0/

    根据模型卡，Alba 在 Hi-Fi TTS 的英语 92 号基础音色上微调，原始朗读者为 Cori Samuel。Hi-Fi TTS 语料由 Evelina Bakhturina、Vitaly Lavrukhin、Boris Ginsburg 和 Yang Zhang 发布，采用 CC BY 4.0。
    https://www.openslr.org/109/

    初版词库中的 4,741 条英文例句按原文去重，使用同一 Piper Alba 模型离线合成 4,219 段英式朗读。每段保留完整首尾，编码为 22,050 Hz、40 kbps 单声道 MP3。音频按需分片加载，例句原文的作者、来源及许可见「双语例句」及各句来源记录。朗读音频按对应原文许可提供。

    北京阅读修订版保留原始音频包，方便继续复习已学过的旧词。另用相同模型离线合成 130 个新词和 164 条新例句，保存为独立的单声道 MP3 片段。


## Core ML 补充

来源：gaojubs PR #1（de66304）。PR 中 Voice 两个模型 metadata 均标注 Piper en_GB-alba-medium，CC BY 4.0；固定模型卡确认 Alba 和 Hi-Fi TTS 训练数据 CC BY 4.0，当前权重仓库声明 MIT。Piper 工程明确说明训练数据的许可不等于权重再分发权，因此此公开分支不包含这两份权重，不宣称它们可自由再分发。Meaning 来源 BAAI/bge-small-zh-v1.5（MIT）、Qwen3-Embedding-0.6B（Apache 2.0，不随 App 分发）。完整原作者许可与归属见 [补充声明](docs/coreml-pr1-notices.md)。旧字典 rank 映射单独按原始 CRC 1778085332 生成，不覆盖现行字典。


## 实时语音改进（fork mix）

演进参考 gaojubs / gojnbs 的 [851b551](https://github.com/gaojubs/Cixu-iOS/commit/851b551962a9d29486fb741990d4e47409c6a602)：上下文异读词、数词/缩略词读法、未知英文名估读及模型音素调整。保留兼容 Core ML 接口及原有 Alba 音频；公开源码默认缺语音权重，新增可选实时优先模式，不删除录音，不采用 Android ONNX 资源，不改变图标主题。估读只用于用户选中的实时朗读，不写入词库。
