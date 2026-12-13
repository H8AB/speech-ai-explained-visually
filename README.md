# 图解智能语音

[English](README.en.md)　·　[中文课程](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html)　·　[English lessons](https://h8ab.github.io/speech-ai-explained-visually/en/index.html)　·　[主图和生成提示词](visual-assets/README.md)

> “明天上午……十点提醒我开会。”  
> 只停了半秒多，助手怎么就接话了？

在[第 6 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/006/index.html)听这句话。把等待时间从 400 毫秒调到 800 毫秒，留意波形上的橙线。录音一模一样，第一次系统只收到了半句，第二次却能把整句话交给下一步处理。

<p>
<a href="https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/043/"><img src="docs/art/43-zh.webp" width="32%" alt="语音助手的工具调用与回执"></a>
<a href="https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/055/"><img src="docs/art/55-zh.webp" width="32%" alt="语音服务的单位成本"></a>
<a href="https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/065/"><img src="docs/art/65-zh.webp" width="32%" alt="大模型语音识别与内容臆造"></a>
</p>

## 从哪儿开始读

下载整个项目，解压后用浏览器打开 `docs/zh/index.html`。保留文件夹结构，启用 JavaScript 即可离线阅读和试听。查阅校外原文时需要联网。课程不申请麦克风权限，也不要求安装模型、填写密钥或登录。

| 期次 | 从生活中的问题开始 | 一个可以试的例子 |
| --- | --- | --- |
| [01　语音助手与日程提醒](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s1) | 说完一句话，提醒真的存对了吗？ | [第 12 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/012/index.html)对照听错时间、没有权限和保存成功三种记录。 |
| [02　会议录音与实时字幕](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s2) | 两个人同时开口，承诺该记在谁名下？ | [第 24 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/024/index.html)先听混音，再分别听“我发初稿”和“我来审”。 |
| [03　语音合成与双语导览](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s3) | 哪个厅不能进，应该往哪里走？ | [第 34 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/034/index.html)切换中英配音，检查第二条字幕应该何时出现。 |
| [04　语音模型与客服改约](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s4) | 来电人中途改口，最后订到了哪一天？ | [第 43 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/043/)查看一次超时的改约怎样查回结果。 |
| [05　收音、部署与服务成本](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s5) | 会议室里的字幕有延迟，应该从哪里查起？ | [第 54 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/054/)改变缓冲时间，看迟到的包能否赶上播放。 |
| [06　语音 AI 的研究与产业应用](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html#s6) | 模型报告里的分数，在自己的会议室里还算数吗？ | [第 65 课](https://h8ab.github.io/speech-ai-explained-visually/zh/lessons/065/)对比清晰说话、微弱人声和纯风扇声。 |

每课先看图、听声音。展开“原理与完整示例”可看计算和边界条件，展开“实际应用与资料来源”可查相关研究、产品文档和复核日期。所有声音均为合成示例。模拟的业务结果和听众数据只用于说明问题。

## 版本与范围

2026 年 12 月 13 日 · v0.6.0。六期共 72 课，含 144 张独立中英文主图、57 段共用声音和 114 份带时间标记的字幕。英文版保留中文声调、中文识别等案例的原音，配英语解释。每张主图均可放大或单独下载。

- [本版清单](curriculum/releases.json)记录每课编号、前置关系和制作状态。[前三期版本](https://github.com/H8AB/speech-ai-explained-visually/tree/v0.3.0)保留最早的 36 课。
- [初版课程地图](https://h8ab.github.io/speech-ai-explained-visually/plan.html#map)与[原始蓝图](curriculum/blueprint.json)保留规划阶段的分层设计、12 个方向、大学课程对照和样课，不随正文进度改写。
- [编辑规范](EDITORIAL.md) · [素材说明](ASSETS.md) · [复核记录](reviews/edition-0.6.md) · [贡献指南](CONTRIBUTING.md)

## 构建与更新

已含可直接打开的静态网页。修改原稿后在项目根目录运行以下命令，构建仅使用 Python 3.9 或以上的标准库。

```sh
python3 scripts/build.py
python3 scripts/build.py --check --due
python3 examples/pause.py
```

[维护方法](MAINTENANCE.md)说明怎样修改图文、重现音频、复核出处和重新打包。网站由 GitHub Pages 从 `docs/` 目录发布。许可状态见[素材说明](ASSETS.md)。
