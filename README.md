# Learn English · 英语学习

A daily word desk that lives in the DeepSeek Harness sidebar. Every day you get a short word list, meet each word in a sentence you have to finish typing, and then see the whole list folded into one small story.

一个开在 DSH 侧边栏里的每日单词工作台：认读、在句子里拼出单词、再把当天的词读成一篇小故事。

## Three passes over the same words · 三遍同一批词

| Pass | What you do | What it trains |
| --- | --- | --- |
| 认读 Recognise | Phonetic, browser speech, Chinese meaning | Reading and sound |
| 拼写 Spell | Type the missing word inside a generated sentence, three levels of hints | Spelling and recall |
| 成文 Read | The day's words in one 200-word story, tap any word for meaning and audio | Context and connection |

Scheduling uses **FSRS** — the same family of algorithm Anki ships — with a 90% target retention. Words you keep getting right drift further apart; words you forget come back the next day. The daily count (10/20/30/50) and the word list (CET-4/6, 考研, IELTS, TOEFL, GRE) are settings; changes apply the next day and never reshuffle today's list.

复习调度用 **FSRS**（Anki 同族算法），目标保持率 90%。每天的词数和词库范围在设置里改，次日生效，不会打乱今天的词单。

## Install · 安装

The package is a DSH bundle — install the folder with DSH's plugin manager, then open **英语学习** from the sidebar.

这是一个 DSH bundle 包：用 DSH 的插件管理安装这个目录，然后点侧边栏的「英语学习」。

## Data · 数据

- Word bank is bundled (ECDICT subset, 14 073 words) — works offline.
- Progress, daily lists, cached sentences and stories: `~/.dsh/plugin-data/dsh-learn-english/`.
- Sentences and stories are generated with the model configured in DSH, then cached forever.
- **导出今天** writes the day's list, story and wrong-book as Markdown into `~/英语学习知识库/`.

## Development · 开发

```bash
node scripts/build-client.mjs   # src/client/index.jsx -> client.js (needs esbuild)
node scripts/build-words.mjs    # .cache/ecdict.csv -> data/words.json (needs the CSV)
```

`scripts/build-client.mjs` looks for esbuild in `.cache/tools`, then `node_modules`, then `PATH`. Drop `ecdict.csv` from [ECDICT](https://github.com/skywind3000/ECDICT) into `.cache/` before rebuilding the word bank.

Host code is plain ESM (`index.js`, `lib/`), no build step. The client bundle is wrapped in the `__ModuleLoader__` envelope by the build script; React comes from DSH's module table and is never bundled.

宿主端是纯 ESM，无需构建；客户端由 `scripts/build-client.mjs` 打包成 `client.js`，React 从 DSH 的模块表拿，不打包进产物。

## License · 许可

MIT. Word data from [ECDICT](https://github.com/skywind3000/ECDICT) (MIT); FSRS-6 scheduling ported from [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) (MIT). See `THIRD-PARTY-NOTICES.md`.
