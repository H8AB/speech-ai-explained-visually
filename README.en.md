# Speech AI, Explained Visually

[中文说明](README.md) · [English library](https://h8ab.github.io/speech-ai-explained-visually/en/index.html) · [Chinese library](https://h8ab.github.io/speech-ai-explained-visually/zh/index.html) · [Posters and prompts](visual-assets/README.md)

“Tomorrow morning … remind me about the meeting at ten.”

What happens during those 600 milliseconds? In [lesson 6](https://h8ab.github.io/speech-ai-explained-visually/en/lessons/006/index.html), play the recording and move the silence timer from 400 to 800 ms. The orange marks show when audio would be submitted under a simple timing rule.

Download and extract the project, keep the folders together and open `docs/en/index.html` in a browser with JavaScript enabled. All lessons, audio and captions work offline. External references require an internet connection.

| Series | Example |
| --- | --- |
| [1 · Voice assistants and reminders](https://h8ab.github.io/speech-ai-explained-visually/en/index.html#s1) | [Verify the time in a saved reminder](https://h8ab.github.io/speech-ai-explained-visually/en/lessons/012/index.html) |
| [2 · Meetings and live captions](https://h8ab.github.io/speech-ai-explained-visually/en/index.html#s2) | [Separate two promises in an overlapping conversation](https://h8ab.github.io/speech-ai-explained-visually/en/lessons/024/index.html) |
| [3 · Speech synthesis and bilingual guides](https://h8ab.github.io/speech-ai-explained-visually/en/index.html#s3) | [Time two captions when the soundtrack changes](https://h8ab.github.io/speech-ai-explained-visually/en/lessons/034/index.html) |

Version 0.3.0, December 12, 2026. This edition includes 36 lessons in two languages, 72 illustrated posters, 33 synthesized clips and 66 WebVTT files. English explanations retain the original Mandarin examples with translated captions. Timelines are derived from the files. The instructions, task records and listener scores are teaching examples. No live speech recognition runs in the browser.

The [release list](curriculum/releases.json) tracks the 36 completed lessons and the next 36 in planning. To rebuild from source, run `python3 scripts/build.py` followed by `python3 scripts/build.py --check --due` from the root. Python 3.9+ is sufficient. See [asset notes](ASSETS.md) and [editorial checks](reviews/edition-0.3.md). Redistribution terms are pending.
