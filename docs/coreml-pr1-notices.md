# gaojubs PR #1 模型许可与署名（原文摘录）

以下保留 fork 原版的说明原文；本公开分支不随包分发 Voice 权重，当前可用功能和许可边界见 [本地语音模型](model-voice-build.md)。

### 按意思查词的模型

    词序按意思查词：模型与索引

    手机上的小模型把输入的中文变成 128 个数，再与词典里每条释义的数比较，找出意思相近的词。计算全部在手机上完成。

    小模型

    由 BAAI/bge-small-zh-v1.5 裁剪后重新训练：只保留单个汉字、字母和数字，输出改为 128 个数，再转换为 Core ML 格式。原模型采用 MIT 许可，全文见下。
    https://huggingface.co/BAAI/bge-small-zh-v1.5

    训练目标与释义索引

    由 Qwen/Qwen3-Embedding-0.6B 算出，该模型采用 Apache License 2.0，不随 App 分发。
    https://huggingface.co/Qwen/Qwen3-Embedding-0.6B

    训练用的词句

    选自 ECDICT、Tatoeba 和常用词表，口语词的解释由词序编写。

    ────────

    MIT License

    Copyright (c) 2022 staoxiao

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


### 补充的音标

    词序补充音标

    ECDICT 没有音标或音标有误的单词，按下面的顺序补全。

    英式发音词表

    Misaki，作者 hexgrad，采用 Apache License 2.0，全文见下。音标已改写成词典所用的写法。
    https://github.com/hexgrad/misaki

    构词规则

    词尾变化、前缀和合成词由已有的音标推出。一部分人名、缩写和俚语由词序手工标注。

    推测

    余下的生僻词由词序训练的小型网络推测。把握不大的不显示，只用于朗读。词组的音标由其中各个单词的音标组成。

    ────────

                                     Apache License
                               Version 2.0, January 2004
                            http://www.apache.org/licenses/

       TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

       1. Definitions.

          "License" shall mean the terms and conditions for use, reproduction,
          and distribution as defined by Sections 1 through 9 of this document.

          "Licensor" shall mean the copyright owner or entity authorized by
          the copyright owner that is granting the License.

          "Legal Entity" shall mean the union of the acting entity and all
          other entities that control, are controlled by, or are under common
          control with that entity. For the purposes of this definition,
          "control" means (i) the power, direct or indirect, to cause the
          direction or management of such entity, whether by contract or
          otherwise, or (ii) ownership of fifty percent (50%) or more of the
          outstanding shares, or (iii) beneficial ownership of such entity.

          "You" (or "Your") shall mean an individual or Legal Entity
          exercising permissions granted by this License.

          "Source" form shall mean the preferred form for making modifications,
          including but not limited to software source code, documentation
          source, and configuration files.

          "Object" form shall mean any form resulting from mechanical
          transformation or translation of a Source form, including but
          not limited to compiled object code, generated documentation,
          and conversions to other media types.

          "Work" shall mean the work of authorship, whether in Source or
          Object form, made available under the License, as indicated by a
          copyright notice that is included in or attached to the work
          (an example is provided in the Appendix below).

          "Derivative Works" shall mean any work, whether in Source or Object
          form, that is based on (or derived from) the Work and for which the
          editorial revisions, annotations, elaborations, or other modifications
          represent, as a whole, an original work of authorship. For the purposes
          of this License, Derivative Works shall not include works that remain
          separable from, or merely link (or bind by name) to the interfaces of,
          the Work and Derivative Works thereof.

          "Contribution" shall mean any work of authorship, including
          the original version of the Work and any modifications or additions
          to that Work or Derivative Works thereof, that is intentionally
          submitted to Licensor for inclusion in the Work by the copyright owner
          or by an individual or Legal Entity authorized to submit on behalf of
          the copyright owner. For the purposes of this definition, "submitted"
          means any form of electronic, verbal, or written communication sent
          to the Licensor or its representatives, including but not limited to
          communication on electronic mailing lists, source code control systems,
          and issue tracking systems that are managed by, or on behalf of, the
          Licensor for the purpose of discussing and improving the Work, but
          excluding communication that is conspicuously marked or otherwise
          designated in writing by the copyright owner as "Not a Contribution."

          "Contributor" shall mean Licensor and any individual or Legal Entity
          on behalf of whom a Contribution has been received by Licensor and
          subsequently incorporated within the Work.

       2. Grant of Copyright License. Subject to the terms and conditions of
          this License, each Contributor hereby grants to You a perpetual,
          worldwide, non-exclusive, no-charge, royalty-free, irrevocable
          copyright license to reproduce, prepare Derivative Works of,
          publicly display, publicly perform, sublicense, and distribute the
          Work and such Derivative Works in Source or Object form.

       3. Grant of Patent License. Subject to the terms and conditions of
          this License, each Contributor hereby grants to You a perpetual,
          worldwide, non-exclusive, no-charge, royalty-free, irrevocable
          (except as stated in this section) patent license to make, have made,
          use, offer to sell, sell, import, and otherwise transfer the Work,
          where such license applies only to those patent claims licensable
          by such Contributor that are necessarily infringed by their
          Contribution(s) alone or by combination of their Contribution(s)
          with the Work to which such Contribution(s) was submitted. If You
          institute patent litigation against any entity (including a
          cross-claim or counterclaim in a lawsuit) alleging that the Work
          or a Contribution incorporated within the Work constitutes direct
          or contributory patent infringement, then any patent licenses
          granted to You under this License for that Work shall terminate
          as of the date such litigation is filed.

       4. Redistribution. You may reproduce and distribute copies of the
          Work or Derivative Works thereof in any medium, with or without
          modifications, and in Source or Object form, provided that You
          meet the following conditions:

          (a) You must give any other recipients of the Work or
              Derivative Works a copy of this License; and

          (b) You must cause any modified files to carry prominent notices
              stating that You changed the files; and

          (c) You must retain, in the Source form of any Derivative Works
              that You distribute, all copyright, patent, trademark, and
              attribution notices from the Source form of the Work,
              excluding those notices that do not pertain to any part of
              the Derivative Works; and

          (d) If the Work includes a "NOTICE" text file as part of its
              distribution, then any Derivative Works that You distribute must
              include a readable copy of the attribution notices contained
              within such NOTICE file, excluding those notices that do not
              pertain to any part of the Derivative Works, in at least one
              of the following places: within a NOTICE text file distributed
              as part of the Derivative Works; within the Source form or
              documentation, if provided along with the Derivative Works; or,
              within a display generated by the Derivative Works, if and
              wherever such third-party notices normally appear. The contents
              of the NOTICE file are for informational purposes only and
              do not modify the License. You may add Your own attribution
              notices within Derivative Works that You distribute, alongside
              or as an addendum to the NOTICE text from the Work, provided
              that such additional attribution notices cannot be construed
              as modifying the License.

          You may add Your own copyright statement to Your modifications and
          may provide additional or different license terms and conditions
          for use, reproduction, or distribution of Your modifications, or
          for any such Derivative Works as a whole, provided Your use,
          reproduction, and distribution of the Work otherwise complies with
          the conditions stated in this License.

       5. Submission of Contributions. Unless You explicitly state otherwise,
          any Contribution intentionally submitted for inclusion in the Work
          by You to the Licensor shall be under the terms and conditions of
          this License, without any additional terms or conditions.
          Notwithstanding the above, nothing herein shall supersede or modify
          the terms of any separate license agreement you may have executed
          with Licensor regarding such Contributions.

       6. Trademarks. This License does not grant permission to use the trade
          names, trademarks, service marks, or product names of the Licensor,
          except as required for reasonable and customary use in describing the
          origin of the Work and reproducing the content of the NOTICE file.

       7. Disclaimer of Warranty. Unless required by applicable law or
          agreed to in writing, Licensor provides the Work (and each
          Contributor provides its Contributions) on an "AS IS" BASIS,
          WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
          implied, including, without limitation, any warranties or conditions
          of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
          PARTICULAR PURPOSE. You are solely responsible for determining the
          appropriateness of using or redistributing the Work and assume any
          risks associated with Your exercise of permissions under this License.

       8. Limitation of Liability. In no event and under no legal theory,
          whether in tort (including negligence), contract, or otherwise,
          unless required by applicable law (such as deliberate and grossly
          negligent acts) or agreed to in writing, shall any Contributor be
          liable to You for damages, including any direct, indirect, special,
          incidental, or consequential damages of any character arising as a
          result of this License or out of the use or inability to use the
          Work (including but not limited to damages for loss of goodwill,
          work stoppage, computer failure or malfunction, or any and all
          other commercial damages or losses), even if such Contributor
          has been advised of the possibility of such damages.

       9. Accepting Warranty or Additional Liability. While redistributing
          the Work or Derivative Works thereof, You may choose to offer,
          and charge a fee for, acceptance of support, warranty, indemnity,
          or other liability obligations and/or rights consistent with this
          License. However, in accepting such obligations, You may act only
          on Your own behalf and on Your sole responsibility, not on behalf
          of any other Contributor, and only if You agree to indemnify,
          defend, and hold each Contributor harmless for any liability
          incurred by, or claims asserted against, such Contributor by reason
          of your accepting any such warranty or additional liability.

       END OF TERMS AND CONDITIONS


### Alba 英式发音

    词序 iOS 内置词条英式发音 · Alba

    初版词库中的单词使用 Piper 的 en_GB-alba-medium 神经语音模型单独合成。生成步骤包括根据音素对齐裁去多余的首尾停顿，并将单声道音频编码为 Ogg Vorbis。iOS 版将这 3,000 条 Ogg Vorbis 读音逐条转码为 22,050 Hz 的单声道 MP3，在编码前为较强的声音保留峰值余量。语速、音高与词条顺序保持不变。Alba.db 按顺序存放独立的 MP3 片段，Alba.json 记录每个词在音频包中的起始字节与长度。这部分只含预先合成的读音及索引。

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

    没有预先合成读音的单词、词组和例句，由同一个 Alba 模型在手机上直接合成，不需要联网。scripts/build-voice.py 读出 en_GB-alba-medium.onnx 的权重，按原来的网络结构写成两个 Core ML 模型。权重以 16 位保存，运算仍为 32 位。朗读依据软件自带的音标，软件不含 Piper 或 eSpeak NG 的程序代码。
