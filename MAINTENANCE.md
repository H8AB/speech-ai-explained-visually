# 维护方法

## 修改一课

以第 24 课为例。它在[本版清单](curriculum/releases.json)中对应 T06-L3，前置知识来自第 22 课和第 23 课。顺序编号供读者翻页，单元编号用来追踪知识关系。

1. 在[第 24 课原稿](content/lessons/24.json)同时更新两种语言的正文、图解说明、声音编号、演示类型与出处。页面模板和播放器见 [site.py](scripts/site.py) 与 [course.js](site/course.js)。
2. 改图时替换 `docs/art/24-zh.webp` 或对应英语图和[提示词](visual-assets/README.md)。图和声音属于构建输入，备份后再改，保留整个 `docs/art/` 和 `docs/audio/`。
3. 改声音时检查 [catalog.json](docs/audio/catalog.json) 中的采样点，再核对所有共用片段的课文。例子里的 320 毫秒由两条声音的边界相减得到，更换混音后也要更新核对值。
4. 运行构建，打开两种语言课页，核对主图、读音、时间轴、字幕和资料版次。将原稿和 `docs/` 的改动一起保存。

[原始蓝图](curriculum/blueprint.json)和 `docs/plan.html` 记录立项时的计划。进度以 `curriculum/releases.json` 为准。继续制作第四期时保留既有编号，并同步扩展 `scripts/site.py`、`scripts/build.py` 及 `site/course.js` 中本版的期数、范围、素材数量、导航和案例验收值。

## 怎样保持信息可查

- [近期资料](content/sources/radar.json)跟踪产品与研究进展，[原理资料](content/sources/foundation.json)收录方法和文档，蓝图的 `sources` 保存大学课程依据。前两表供课页使用。同一主题的历史记录留在初版规划。
- 资料按条目设定复核日。到期后页面按设备时间换算至北京时间，在来源旁标记“待复核”。命令行会列出日期、网址和受影响的课。离线页面不能自行发现网络上的新变化。
- 复核时打开原文，检查版本、适用语种和地区、评测方法及限制。把变化写入 `reviews/`，列明原说法、变更、影响、核对人和下次检查日期。若来源不再可用，保留历史结论的时间范围，查找替代来源。
- 逐项修改中英课文、示例及必要的主图，核对后再更新 `verified_at` 与 `review_on`。厂商发布只能支持其公开描述的条件。比较本地应用的质量仍需场景一致的独立评测。

## 本地检查

```sh
python3 scripts/build.py
python3 scripts/build.py --check --due
python3 examples/pause.py | diff -u examples/expected.txt -
python3 scripts/build.py --check --as-of 2027-01-12
```

常规构建生成两种语言课页、目录、原规划和 VTT。带 `--check` 时在临时目录从输入文件重建，逐文件比对网页、字幕与素材，检查课程关系、样本范围和本地链接。检查不请求外部网站。加 `--due` 后有待复核记录时退出状态为 2，方便在日志中追踪。

## GitHub 准备

[只读工作流](.github/workflows/check.yml)用于提交和拉取请求检查。另配有手动与北京时间每周一 09:17 的到期检查。运行时间取决于仓库和平台设置，参见 [GitHub 定时事件文档](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。工作流不改动正文或发布日期。

站点使用 main 分支的 `docs/`。合并修改后检查线上版本与两种语言的音频链接。参见[素材使用范围](ASSETS.md)。
