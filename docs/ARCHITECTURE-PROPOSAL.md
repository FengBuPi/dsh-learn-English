# dsh-learn-English 架构优化方案

> 提案日期：2026-11-30  
> 代码基线：`6314bcb` + 未提交工作区（FSRS 源码移植、客户端样式、文档更新）  
> 状态：P0–P2 已实施，P3 进行中；实施记录见 §10，正文保留原始方案

## 0. 结论

**当前代码不是“太小所以不用管”，而是“职责集中 + 隐式状态机 + 没有测试”。**  
`lib/api.js` 一个 507 行的类同时承担 HTTP 路由、设置校验、日文件生命周期、FSRS 动作、LLM 生成、错词本和导出；核心学习规则散落在 API 类和 React 组件里，导致两个已经复现、会污染学习数据的行为缺陷。

FSRS 刚从 `vendor/ts-fsrs.cjs` 换成 `lib/fsrs.js` 的 287 行源码移植。这消除了 CJS 互操作和 scheduler 对象缓存，读起来也清楚；但算法从此由本仓库维护，**在继续重构前必须先有上游对照测试**，否则“架构变好、调度悄悄变了”是最难发现的风险。因此目标架构把 FSRS 放在 Domain 的算法核（`lib/domain/fsrs.js`），业务排期放 `lib/domain/schedule.js`；不再有 FSRS Adapter，也不回退 vendor。

建议**不做重写**，保留现有零运行时依赖、JSON 可读数据和 DSH 集成方式，按四层重构：

```
Client (React)
   │  HTTP JSON，统一 envelope
   ▼
HTTP adapter       路由、校验、错误码、Origin/大小限制
   ▼
Application        学习/生成/设置/视图编排，事务边界
   │
   ├──────────────► Domain (纯函数)   日状态机、FSRS 核/排期、选词
   └──────────────► Adapters          JsonStore、词库、LLM、Prompt
```

实施顺序：

| 阶段 | 内容 | 预估 | 是否可独立发布 |
|---|---|---|---|
| P0 | 止血：FSRS 对照测试 + 修两个数据正确性缺陷 + 最小防护 + 回归测试 | 0.75–1.5 人日 | 可以 |
| P1 | 宿主分层：domain/app/adapters/http + 契约 + 原子写 | 1.5–2 人日 | 可以 |
| P2 | 客户端拆分：单一状态入口、队列/换日、构建与 CI | 1–1.5 人日 | 可以 |
| P3 | 可选增强：缓存版本、备份、i18n、统计摘要、无障碍 | 2–3 人日 | 按需 |

P0–P2 合计约 **3.5–5 人日**。如果只做 P0，也能把当前最危险的数据问题止住；但 P0 里建议先花 0.25–0.5 人日给 FSRS 源码移植补 golden tests，再动其它逻辑。

---

## 1. 现状评估

### 1.1 规模与职责

宿主约 1118 行（FSRS 源码化后增加约 215 行），客户端 1065 行，构建脚本 131 行，合计约 2.3k 行。

| 文件 | 行数 | 现在的职责 | 主要问题 |
|---|---:|---|---|
| `index.js` | 24 | 注册 `/english/api` 前缀路由 | 组装逻辑薄，但没有 dispose |
| `lib/api.js` | 507 | 路由、body 解析、设置、日文件、FSRS、生成、错词、导出、state 组装 | 职责过多，任何改动都碰同一个类 |
| `lib/store.js` | 82 | JSON 读写缓存、默认设置、常量、日键工具 | 存储与领域常量混在一起；无原子写 |
| `lib/words.js` | 69 | 词库加载、选新词/复习词 | 纯选择逻辑与文件加载耦合 |
| `lib/fsrs.js` | 287 | FSRS-6 源码移植：权重、遗忘曲线、S/D、间隔 | 第一方算法核；无对照测试；算法与业务策略混在一个文件 |
| `lib/generate.js` | 71 | 例句/文章 prompt 与校验 | 生成策略与 prompt 文本耦合 |
| `lib/llm.js` | 78 | 模型解析、流式调用、JSON 解析 | 可保留为 adapter |
| `src/client/index.jsx` | 1065 | 整个 UI、CSS、API 调用、状态、业务规则 | 单文件巨石；564 个汉字硬编码 |
| `scripts/build-client.mjs` | 49 | esbuild + 模块 envelope | 无 watch、无 CSS loader、无 CI 校验 |
| `scripts/build-words.mjs` | 82 | 从 ECDICT 生成词库 | 依赖未入库的 `.cache/ecdict.csv` |

### 1.2 做得好的地方

这些是重构时必须保留的：

1. **领域词汇清楚**：`GLOSSARY.md` 定义了词单、新词、复习词、复习债、认读、拼写、成文、语料、打卡、错词、掌握、FSRS、评级、到期，术语一致。
2. **FSRS 被隔离在一个模块**：`lib/fsrs.js` 是纯 ESM 源码移植，没有 `createRequire`/CJS 互操作，也没有泄漏到 UI；当前 app 只通过 `review`/`fromCard` 使用它。目标再加一层 `schedule.js` 策略，算法核的边界保留，并补上游对照测试。
3. **词库与业务分离**：`data/words.json` 是构建产物，运行时只读；14 073 词不进入客户端。
4. **离线、本地、可读**：数据在 `~/.dsh/plugin-data/dsh-learn-english/`，JSON 可直接看、可直接备份。
5. **DSH 集成方式正确**：宿主用 `webServer.register` 前缀路由，客户端用 `sidebar.panellist`/`main` slot，样式用主题 token，没有 iframe 或 DOM 外写。
6. **没有过早引入框架**：运行时零依赖，构建只有 esbuild，适合插件分发。

### 1.3 量化问题

- **0 个测试、0 条 CI**。对于一个会长期修改用户 FSRS 数据的插件，这是最大的架构风险；现在 FSRS 算法本身也进了仓库，风险从“依赖升级”变成“自己维护的公式漂移”。
- **1 个 507 行的类**承担 7 类职责；`state()` 一个方法里同时做读取、派生、模型解析和错误拼装。
- **1 个 287 行的算法核** `lib/fsrs.js`：没有上游对照测试，`elapsedDaysSince()` 用 UTC 日历日，而 app 的日边界是本地 04:00；跨 04:00 后会形成两套时间语义。
- **1 个 1065 行的客户端文件**；10+ 个 `useState` 集中在 `Page`（`src/client/index.jsx:789-798`）。
- **4 种响应形状**：`/state` 顶层展开、`/sentence` 返回 `{sentence,cached}`、`/settings` 返回 `{settings,state}`、错误 `{ok:false,error}`。
- **2 份常量**：`lib/store.js` 和 `src/client/index.jsx` 各自维护 TAGS/COUNTS；`RATING` 也没有共享来源，客户端硬编码 `2`/`3`，FSRS 内部另有 `Rating`；已经出现 `Easy` 评级在服务端支持、客户端从不发送的漂移。
- **每次 `GET /state` 读整个 `cache/sentences.json`**；每次评级全量重写 `progress.json`。当前数据量能接受，但没有明确的增长策略。
- **冷启动 `streak()` 顺序读最多 400 个日文件**（`lib/api.js:282`）；日文件裁剪又直接操作 `store.cache`（`lib/api.js:203`），存储细节泄漏。

---

## 2. 已确认的问题

下面第 1、2 条用临时脚本在 `mkdtemp` 数据目录复现，未写入项目真实数据；脚本未入库，当前在 `.cache/arch-check/verify2.mjs`（`.cache/` 已被 gitignore）。

### 2.1 高：已知词复习永不推进，会长期占用复习名额

**复现结果：**

```
before:            due=2026-11-29, done=0
after recognise:   due=2026-11-29（未变）, done=1, completed=true
```

**原因：** `lib/api.js:306` 的 `markRecognised(word)` 只设置 `day.items[word].recognised = true`，不更新 `progress`。而 `createDay()` 对 `known: true` 的复习词设置 `recognitionOnly: true`、`spelled: true`，拼写队列又会过滤掉 `recognitionOnly`（`src/client/index.jsx` 的队列构造），所以这个词永远不会走 `grade()`，也就永远不会重新排期。

**影响：**

- 一个词在 30 天后到期，用户完成认读、当天打卡，但 `due` 仍停在过去。
- `pickDueWords()` 按 `due` 从老到新取词；它会成为“最老到期”的词，只要复习上限内还有名额，**每天都会被选中**。
- 复习债 `stats.due` 不会下降；每日复习上限是 `2 × dailyCount`，积压的已知词会挤掉真正需要复习的词。
- 用户看到的是“这个词怎么天天出现”，但数据上又显示已完成。

**这不是样式问题，是状态机缺了一条迁移。** 目标设计里必须把这条迁移写进 domain 并加测试。

### 2.2 高：重复评级会双倍推进 FSRS

**复现结果：** 对同一个词连续调用两次 `grade(word, 3)`：

```
reps 4 → 5 → 6
due  2027-01-02 → 2027-01-03
```

**原因有两层：**

1. **客户端重复提交**：`SpellPane` 的 `check`（`src/client/index.jsx:381`）答对后 `setTimeout(() => finish(rating), 520)`（`:387`）；`finish`（`:364`）只检查闭包里的 `busy`。快速按两次 Enter / 点两次“检查”，会排两个 timeout；两次回调拿到的都是 `busy=false` 的旧闭包，于是发两次评级，并两次 `setIndex(current + 1)`，还会跳词。
2. **服务端没有幂等**：`lib/api.js:346` 的 `grade` 在 mutex 内串行执行，但串行不等于去重；两个请求就是两次 FSRS 推进。

**影响：** 一次误触可能把 `due` 推进一个间隔，且 `reps` 多算一次；这是对用户长期学习数据的污染，不是 UI 小问题。

**修复方向：**

- 客户端用 `submittingRef` 同步置位（不是 `useState`），答对后立即禁用“检查”，卸载时清 timeout。
- 服务端 `grade` 接受 `attemptId`，在日条目里记录最近 attempt，重复 ID 直接返回当前 state。
- `grade` 同时写 day 和 progress 时用原子批量写，避免“progress 写成功、day 写失败”后再点一次造成二次推进。

### 2.3 中高：文章任务跨 04:00 会写到错误的一天

`article(force)`（`lib/api.js:419`）用的是全局 `this.articleJob`，不按 `dayKey` 区分；生成成功后执行 `const fresh = await this.ensureDay()`，再写 `fresh.article`。如果生成期间跨过 04:00，`ensureDay()` 返回的是**新一天**，昨天的文章就被写进今天。

**修复：** 在任务开始时捕获 `dayKey`，任务 key 用 `article:<dayKey>`；生成完成后按捕获的 key 读改写，不要重新 `ensureDay()`。错误也按 key 记录，而不是全局 `lastGenerationError`。

### 2.4 中：存储层没有一致性边界

- `JsonStore.write`（`lib/store.js:52`）先 `cache.set` 再写盘；写盘失败会内存/磁盘分叉。
- 两个 `JsonStore` 实例共享同一数据目录时，缓存互不可见；复现脚本第一版就因为这一点误判。生产中通常只有一个实例，但测试、热重载、未来多窗口都会踩到。
- `grade` 先写 `progress.json` 再写 `days/<key>.json`，没有事务；中间崩溃会留下“进度已推进、当天未完成”的状态。
- 没有 schema 版本、迁移、损坏文件恢复；`JSON.parse` 失败会直接 500，插件不可用，用户只能手工修文件。
- `state()` 读整个句子缓存；`progress.json` 每次评级全量重写。14k 词目前只是几 MB，但缺少阈值和演进方案。

### 2.5 中：客户端/服务端契约靠约定，已经漂移

- `handleGraded`（`src/client/index.jsx:883`）读 `result.state`，但 `/grade` 返回的就是 state 本身，没有 `.state`；调用方忽略返回值，所以问题被掩盖。
- 四种响应形状让每个调用点都要记住“这次返回什么”。
- 常量重复；`Easy(4)` 服务端支持、客户端从不发送，`GLOSSARY` 却定义了 Easy。
- 没有共享类型/JSDoc；字段改名只能靠搜索。

### 2.6 中：领域规则散落在 UI，刷新即丢

- “拼写连续三次未敲对进错词本”只存在于 `SpellPane` 的 React `attempts` 状态；刷新或切词就重置，和 `GLOSSARY.md:42` 的描述不一致。
- 评级策略 `attempts === 0 && hint === 0 ? 3 : 2`（`src/client/index.jsx:385`）在组件里，无法单测；`Easy` 永远不发送。
- `queue` 只在 `[dayKey, today.total]` 变化时重建（`:828-829`）；在认读页把队列里的词点“已会”后，拼写页仍会考它，因为队列没有过滤新出现的 `recognitionOnly`。
- `grade` 允许给不在当日词单的词加 `day.items[word]`，但 `state` 只遍历 `newWords + reviews`，所以错词本“单独重练”的路径实际不可达。

### 2.7 中：本地 HTTP 接口缺少基本防护

- `POST /export` 接受请求体里的任意 `dir`，可写到用户主目录任意位置（`lib/api.js:470`）。
- POST 不校验 `Origin`、`Content-Type`、body 大小；浏览器里的 `text/plain` 简单请求可以绕过 preflight，存在本地 CSRF 改设置、刷评级、写文件的风险。
- 误操作/恶意页面不需要拿到 DSH token，只要能向 `127.0.0.1:<port>` 发请求。

对一个本地优先的插件，这些防护成本很低，应该补。

### 2.8 低：客户端结构与生命周期

- `Page` 同时管 tab、队列、设置面板、错词本、toast、busy、state 刷新；10+ 个 `useState`。
- `busy` 是全局的：生成文章最长 90 秒，这期间所有按钮都被禁用。
- 四种更新路径混用：`refresh()`、`setState(result)`、`setState(result.state)`、局部 set。
- 没有 ErrorBoundary；渲染异常会让整个 slot 空白。
- 没有 04:00 自动换日刷新；用户开着页面到第二天，仍看到昨天的词单。
- `Sheet` 没有 `role="dialog"`、Escape、焦点管理；图标按钮缺少 `aria-label`。

### 2.9 低：其他

- `this.dayJob` 在构造函数里没有初始化（`lib/api.js:156` 使用），靠 `undefined` 恰好能跑。
- `pruneDays()` 直接 `fs.rm` 并删 `store.cache`，存储实现泄漏到 API。
- `index.js` 没有 dispose；生成中的 AbortController、定时器没有统一回收。
- 词库构建依赖未入库的 `.cache/ecdict.csv`，无法从仓库独立复现；`data/words.json` 已提交，运行不受影响。

### 2.10 中：FSRS 源码化把算法维护收回了本仓库

`lib/fsrs.js` 现在是 287 行第一方源码（上游 ts-fsrs 5.2.0 的 long-term scheduler 路径），不再有 `vendor/ts-fsrs.cjs` 和 `createRequire`。这本身是合理的：可读、可调试、无 CJS 互操作、没有 scheduler 对象缓存。但它带来三个新问题：

- **没有对照测试**：公式、权重、分支行为是否与上游 5.2.0 逐项一致，目前只能靠人工比对。一次“顺手整理”就可能改变 `due`。
- **时间语义不统一**：`elapsedDaysSince()`（`lib/fsrs.js:136`）按 UTC 日历日算 elapsed，app 的日边界是本地 04:00（`lib/store.js:6`、`dayKeyOf`）。在 UTC+8，本地 04:00 已换日，但 UTC 日要到本地 08:00 才换；04:00–08:00 之间的复习可能差一天，影响 retrievability 和下次间隔。
- **公开面偏大**：`intervalDays`、`Rating.Manual`、`createEmptyCard` 等导出没有业务调用方；算法核与“known 30 天”“retention 从设置来”等 app 策略混在一个文件里。

这不是回退到 vendor 的理由；正确做法是把**算法核**与**业务策略**分开，用 golden tests 锁住前者。

---

## 3. 目标架构

### 3.1 分层

```
┌──────────────────────────────────────────────┐
│ Client（React，src/client）                   │
│  App / panes / sheets / useLearning / api    │
└──────────────────┬───────────────────────────┘
                   │ HTTP JSON（统一 envelope）
┌──────────────────▼───────────────────────────┐
│ HTTP adapter（lib/http/router.js）            │
│  路由表、body、Origin、错误码、状态码          │
└──────────────────┬───────────────────────────┘
┌──────────────────▼───────────────────────────┐
│ Application（lib/app）                        │
│  LearningService / GenerationService         │
│  SettingsService / buildState                │
└────────┬───────────────────────┬─────────────┘
         │ 纯函数调用             │ port
┌────────▼─────────────┐  ┌──────▼─────────────┐
│ Domain（lib/domain） │  │ Adapters            │
│ day / schedule /     │  │ JsonStore / Bank /  │
│ fsrs / selection /   │  │ LLM / Prompts       │
│ time                 │  │                     │
└──────────────────────┘  └─────────────────────┘
         ▲
         │ 常量与类型
┌────────┴─────────────────────────────────────┐
│ Contract（lib/contract.js，host/client 共享） │
└──────────────────────────────────────────────┘
```

**硬规则：**

1. `lib/domain/*` 不 import `node:fs`、不接收 `ctx`、不读时钟；时间由参数传入。
2. `lib/domain/fsrs.js` 是算法核：不 import `contract`/`store`/`ctx`，不读 settings，不决定“known 30 天”；它只接收 card/rating/retention/now/elapsedDays。
3. `lib/domain/schedule.js` 是唯一的 FSRS 业务策略入口：`RATING` 映射、retention 校验、known 排期、`isDue`、把持久化 progress 翻译成 card。
4. `lib/app/*` 不接触 `Request`/`Response`，只接收普通对象，抛 `DomainError`/`AppError`。
5. `lib/adapters/*` 只做 IO 和外部系统适配，不做学习规则判断。
6. 只有 `index.js` 认识 DSH 的 `ctx`、`webServer`、`llm`、`agentDefaultModel`。
7. `lib/contract.js` 不 import 任何 Node 内置模块，客户端可直接打包。

### 3.2 模块职责

| 层 | 模块 | 职责 | 依赖 |
|---|---|---|---|
| Domain | `lib/domain/time.js` | `DAY_BOUNDARY_HOUR`、`dayKeyOf`、`shiftDayKey`、`nextBoundary`、`elapsedDays` | 无 |
| Domain | `lib/domain/fsrs.js` | FSRS-6 算法核：权重、遗忘曲线、S/D、间隔、`review(card, ...)`；保持与上游 5.2.0 同形 | 无（纯函数） |
| Domain | `lib/domain/schedule.js` | 业务策略：`RATING` 映射、`progress`↔card 序列化、retention 校验、`reviewWord`、`scheduleKnown`、`isDue` | `fsrs`、`contract` |
| Domain | `lib/domain/day.js` | `createDay`、`itemsOf`、`isItemDone`、`isComplete`、`planRecognise`、`planMarkKnown`、`planGrade` | `schedule`、`contract` |
| Domain | `lib/domain/selection.js` | `pickNewWords`、`pickDueWords`、`pickWrongWords`、`computeStreak` | 无 |
| App | `lib/app/learning.js` | `LearningService`：state/recognise/markKnown/grade/wrongbook/exportDay；按日 keyed lock | domain、store、bank、generation、clock |
| App | `lib/app/generation.js` | 例句/文章缓存、in-flight 去重、prompt 版本、错误按 key 记录 | llm、prompts、store、clock |
| App | `lib/app/settings.js` | `validateSettings` 纯函数 + `SettingsService` | store、contract |
| App | `lib/app/view.js` | `buildState` 纯函数：entries、doneCount、due、streak、model、errors、now/nextDayAt | domain、contract |
| Adapter | `lib/adapters/json-store.js` | `read`/`update`/`batch`/`list`/`remove`/`recover`、迁移、损坏文件隔离 | `node:fs` |
| Adapter | `lib/adapters/bank.js` | 加载 `data/words.json`，建 `byWord`/`byTag` 索引 | `node:fs` |
| Adapter | `lib/adapters/llm.js` | 模型解析、`complete`、超时、JSON 解析 | DSH `ctx` |
| Adapter | `lib/adapters/prompts.js` | prompt 文本、`promptVersion`、输出校验 | 无 |
| HTTP | `lib/http/router.js` | 路由表、统一 envelope、错误映射、Origin/Content-Type/size | app 服务 |
| 组装 | `index.js` | 构造依赖、注册路由、dispose | 全部 |

> 文件数量可以再收：`time.js` 可以并入 `day.js`，`prompts.js` 可以并入 `generation.js`。分层边界比文件数量重要，不建议为了“看起来分层”拆出大量 20 行文件。
>
> FSRS 已不在 Adapter 层：`vendor/ts-fsrs.cjs` 删除，`vendor/ts-fsrs.LICENSE` 保留。算法核 `fsrs.js` 尽量保持与上游同形，业务策略只放在 `schedule.js`；这样升级 upstream 时 diff 最小。

### 3.3 现有代码的迁移映射

| 现在 | 目标 |
|---|---|
| `lib/api.js` 的路由/body/错误 | `lib/http/router.js` |
| `lib/api.js` 的 day 生命周期 | `lib/app/learning.js` + `lib/domain/day.js` |
| `lib/api.js` 的 FSRS 动作 | `lib/domain/schedule.js` + `lib/domain/day.js` |
| `lib/api.js` 的 state 组装 | `lib/app/view.js` |
| `lib/api.js` 的 sentence/article | `lib/app/generation.js` |
| `lib/api.js` 的 settings 校验 | `lib/app/settings.js` |
| `lib/api.js` 的 wrongbook/export | `lib/app/learning.js` |
| `lib/store.js` 的常量/日键 | `lib/contract.js` + `lib/domain/time.js` |
| `lib/store.js` 的 JSON 读写 | `lib/adapters/json-store.js` |
| `lib/words.js` 的加载/索引 | `lib/adapters/bank.js` |
| `lib/words.js` 的选词 | `lib/domain/selection.js` |
| `lib/fsrs.js` | `lib/domain/fsrs.js`（算法核）+ `lib/domain/schedule.js`（业务策略） |
| `vendor/ts-fsrs.cjs` | 已删除；`vendor/ts-fsrs.LICENSE` 保留 |
| `lib/generate.js` | `lib/adapters/prompts.js` + `lib/app/generation.js` |
| `src/client/index.jsx` | 10 个左右客户端文件（见 3.5） |
| `index.js` | 组合根，保留 |

### 3.4 核心接口草案

**`lib/contract.js`**

```js
export const PANEL_ID = 'english'
export const API_PREFIX = '/english/api'
export const TAGS = Object.freeze(['cet4', 'cet6', 'ky', 'ielts', 'toefl', 'gre'])
export const COUNTS = Object.freeze([10, 20, 30, 50])
export const RATING = Object.freeze({ again: 1, hard: 2, good: 3, easy: 4 }) // 唯一数值来源
export const ERROR_CODES = Object.freeze({
  INVALID_SETTINGS: 'INVALID_SETTINGS',
  WORD_NOT_IN_DAY: 'WORD_NOT_IN_DAY',
  MODEL_UNAVAILABLE: 'MODEL_UNAVAILABLE',
  GENERATION_FAILED: 'GENERATION_FAILED',
  FORBIDDEN_ORIGIN: 'FORBIDDEN_ORIGIN',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
})

/** @typedef {{ dailyCount: number, tag: string, ... }} Settings */
/** @typedef {{ key: string, newWords: string[], reviews: string[], items: Record<string, DayItem>, article: Article|null }} DayRecord */
/** @typedef {{ due: string, stability: number, difficulty: number, reps: number, lapses: number, state: number, known?: boolean, wrong: number }} ProgressRecord */
```

`RATING` 是 host/client 的唯一数值来源；算法核（`lib/domain/fsrs.js`）保留 upstream 的 `Rating`（含 `Manual = 0`），由 `lib/domain/schedule.js` 做映射，并用 contract test 锁住 1:1。算法核不 import `contract.js`，这样升级 upstream 时不会被业务契约污染。

**`lib/domain/fsrs.js`**

```js
// 算法核：接受 live card，不读 settings、不读时钟、不认识 progress 的 s/d 别名
export function review(card, rating, retention, now, elapsedDays)
export function createEmptyCard(now)
// Rating / State 仅导出给测试与 schedule.js，不给 app/UI 直接用
```

**`lib/domain/schedule.js`**

```js
// 业务策略：app 只依赖这一层；progress↔card 的序列化也在这里
export function toCard(progress, now)    // { due, s, d, last } -> live card
export function fromCard(card)           // live card -> progress 字段
export function reviewWord(progress, rating, retention, now)
export function scheduleKnown(progress, now)
export function isDue(progress, now)
```

**`lib/domain/day.js`**

```js
export function createDay({ key, now, newWords, reviews, progress })
export function itemsOf(day)              // [{ word, kind, item }]
export function isItemDone(item)          // recognitionOnly ? recognised : recognised && spelled
export function isComplete(day)

// 三个命令都返回新的 { day, progress }，不直接落盘
export function planRecognise(day, progress, word, now)
export function planMarkKnown(day, progress, word, now)
export function planGrade(day, progress, word, rating, now, retention)
```

`planRecognise` 内部分两种情况：

```js
if (item.recognitionOnly) {
  nextProgress[word] = scheduleKnown(progress[word], now) // 30 天后再考一次认读
}
```

这就是 2.1 缺的那条迁移；把它放在 domain，配一个 `due` 必须前进的测试。

**`lib/app/learning.js`**

```js
export class LearningService {
  constructor({ store, bank, clock, settings, generation, logger })

  async state()                 // 只读 + ensureDay
  async recognise(word)
  async markKnown(word)
  async grade(word, rating, attemptId)
  async wrongbook()
  async exportDay()
}
```

内部统一用按日 key 的锁和批量写：

```js
await this.store.batch([
  [`days/${key}.json`, next.day],
  ['progress.json', next.progress],
])
```

`state()` 不拿全局锁；只有“创建今天的日文件”和“写某一天”需要串行。

**`lib/adapters/json-store.js`**

```js
export class JsonStore {
  async read(rel, fallback)                 // 返回只读视图；调用方约定的“不修改”
  async update(rel, fallback, fn)           // 串行 read-modify-write，原子 rename
  async batch(entries)                      // journal + 多文件提交 + 崩溃恢复
  async list(rel)
  async remove(rel)
  async recover()                           // 启动时重放未完成 journal
}
```

`batch` 的顺序：

1. 写 `journal/<id>.json`（含所有目标的新值），原子 rename；
2. 逐个写目标文件；
3. 删除 journal；
4. 启动时如果发现 journal，重放并删除。

这样 `grade` 的 day + progress 是一个一致性单元；`sentence` 的缓存读改写也不再依赖共享缓存对象。

**`lib/http/router.js`**

```js
const routes = {
  'GET /state': () => learning.state(),
  'GET /wrongbook': () => learning.wrongbook(),
  'POST /settings': body => settings.update(body),
  'POST /recognised': body => learning.recognise(body.word),
  'POST /known': body => learning.markKnown(body.word),
  'POST /grade': body => learning.grade(body.word, body.rating, body.attemptId),
  'POST /sentence': body => generation.sentence(body.word),
  'POST /article': body => generation.article(body.dayKey, { force: body.force }),
  'POST /export': () => learning.exportDay(),
}
```

成功统一 `{ ok: true, data }`，失败统一 `{ ok: false, error: { code, message } }`；客户端 `api()` 只解一层。

### 3.5 客户端拆分

| 文件 | 职责 |
|---|---|
| `src/client/index.jsx` | bundle 入口：应用样式、注册 slot，只保留 `apply(ctx)` |
| `src/client/App.jsx` | 布局、tab、挂载 panes/sheets |
| `src/client/api.js` | fetch、envelope 解包、`ApiError`、AbortSignal、超时 |
| `src/client/useLearning.js` | server state、命令、`busy` 按 key、单一 `applyState` |
| `src/client/spell.js` | `splitBlank`、`blankWidth`、`ratingFor`、队列 reducer（纯函数，可单测） |
| `src/client/ReadPane.jsx` | 认读 |
| `src/client/SpellPane.jsx` | 拼写；本地只保留输入/提示/反馈，提交用 ref 防重 |
| `src/client/WritePane.jsx` | 成文 |
| `src/client/SettingsSheet.jsx` | 设置 |
| `src/client/WrongBook.jsx` | 错词本 |
| `src/client/components.jsx` | Icon、Speaker、Toast、Sheet（含 dialog/Escape/focus） |
| `src/client/styles.css` | 样式；esbuild `--loader:.css=text` |

`Page` 不再持有 10+ 个 state；它从 `useLearning()` 拿 `data`、`busy`、`actions`。所有 mutation 只走一条 `applyState(next)`，不再混用 `refresh()` 和四种 `setState`。

`useLearning` 的 `busy` 是 key（`'grade:word'`、`'article'`、`'sentence:word'`），生成文章时只禁用文章按钮，不阻塞认读/拼写。换日由 `useDayRollover` 负责：用 `state.nextDayAt` 设定时器，并在 `visibilitychange`/`focus` 时补一次检查。

---

## 4. 关键设计决策

### 4.1 把“日状态机”显式化

当前规则散在 `createDay`、`markRecognised`、`markKnown`、`grade`、`SpellPane` 五处。目标是一张表：

| 命令 | 前置条件 | 日条目变化 | 进度变化 |
|---|---|---|---|
| `recognise`（普通复习词） | 词在当日词单 | `recognised = true` | 不变（还没拼写，不推进） |
| `recognise`（known 复习词） | `recognitionOnly` | `recognised = true` | `scheduleKnown(+30d)` **（当前缺失）** |
| `markKnown` | 词在当日词单 | `recognised = spelled = true`，`recognitionOnly = true` | 固定 30 天，`known = true` |
| `grade(Again)` | 词在当日词单 | `spelled = false`，`wrong += 1` | FSRS Again，`known = false` |
| `grade(Hard/Good/Easy)` | 词在当日词单 | `spelled = recognised = true` | FSRS 对应评级，`known = false` |
| `grade`（词不在当日） | 错词本重练 | 当前实现会加 item 但 state 不显示 | 应改为独立重练会话，或明确禁止 |

这张表写进 `lib/domain/day.js`，每个迁移一个测试。**`day.completed` 应视为派生值**：`buildState` 用 `isComplete(day)` 计算，不再信任持久化字段；持久化字段最多作为旧客户端兼容。

### 4.2 存储：保留 JSON，但加“单文件原子 + 多文件 journal”

不建议换 SQLite：

- 当前数据量小，JSON 可读、可直接备份，是插件优点；
- `better-sqlite3` 是原生依赖，DSH bundle 分发麻烦；
- `node:sqlite` 的可用性取决于 DSH 运行时，不能假定。

但要把 `JsonStore` 变成真正的深模块：

- `update` 串行 read-modify-write，写临时文件后 rename；缓存只在 rename 成功后更新。
- `batch` 用 journal 保证 day + progress 的一致性；启动时 `recover()`。
- `meta.json { version }` + `migrations`；迁移前复制一份备份。
- 解析失败的文件重命名为 `.corrupt-<timestamp>` 并回退默认值，插件仍能启动。
- `read` 返回只读视图（约定不修改；要改一律走 `update`），避免调用方直接改缓存对象。如果团队更容易犯这类错，再对小于阈值的文件返回克隆。

`progress.json` 全量重写目前可接受（14k 词、几 MB）；当文件超过约 5 MB 或写放大明显时，再评估 append-only log + 定期 compact。句子缓存可以继续单文件，也可以后续按首字母分片；不要为了“可能增长”提前做分片。

### 4.3 契约：一个共享模块 + 统一 envelope

- `lib/contract.js` 放常量、错误码、JSDoc typedef；host 和 client 都 import，消除两份 TAGS/COUNTS。
- `RATING` 是唯一数值来源；算法核（`lib/domain/fsrs.js`）保留 upstream 的 `Rating`（含 `Manual = 0`），由 `lib/domain/schedule.js` 做 1:1 映射，contract test 锁住，避免算法核 import 业务契约。
- 所有响应统一 `{ ok, data }` / `{ ok: false, error }`；客户端 `api()` 解包，调用点不再猜形状。
- `state` 里加 `contractVersion`、`serverNow`、`nextDayAt`，客户端可检测版本不匹配并安排换日。
- `day.completed` 由 `isComplete` 派生；`stats` 也在 `buildState` 里算，API 类不再拼装视图。

### 4.4 生成：按 key 去重、按日归属、错误可分

- `sentence` 的 in-flight key：`sentence:<word>:<promptVersion>`；缓存命中直接返回。
- `article` 的 in-flight key：`article:<dayKey>`；生成结束写回捕获的 `dayKey`，不重新 `ensureDay()`。
- 错误记录为 `Map<key, { message, at }>`；`state()` 只暴露今天的错误，客户端按操作 toast，不再全局一个 `lastGenerationError`。
- prompt 文本带 `promptVersion`；缓存条目记录版本。版本升级时**不强制清空历史缓存**（句子是花钱生成的），只对新词使用新版本；需要“换一句”时显式 force。
- 生成失败不能阻塞核心学习：拼写仍可用“无例句”模式，文章按钮显示失败原因。

### 4.5 客户端状态：一个入口、按 key 的 busy、可测试的纯规则

- `useLearning` 只暴露 `{ data, error, busy, actions }`；`actions` 内部统一 `call -> applyState`。
- `submittingRef` 在 `finish` 入口同步检查并置位；`check` 答对后立刻禁用，timeout 在卸载时清理。
- `spell.js` 的 `ratingFor({ attempts, hintUsed, elapsedMs })` 纯函数；是否实现 `Easy` 是产品决策，但至少让规则可测、只有一处。
- 队列 reducer 从 `entries` 派生，过滤 `recognitionOnly`；`markKnown` 后自然从拼写队列消失。
- “连续三次”如果要做成持久规则，就在日条目里存 `attempts` 并通过命令更新；如果只是本次练习的交互，就改 `GLOSSARY` 的措辞，避免文档与实现不一致。
- `Sheet` 统一 `role="dialog"`、`aria-modal`、Escape 关闭、打开时聚焦、关闭后还原焦点；图标按钮补 `aria-label`。
- ErrorBoundary 包住面板，渲染异常显示可重试的错误页，不让整个 slot 空白。

### 4.6 本地接口防护

`lib/http/router.js` 统一做：

- **Origin**：有 `Origin` 时，`new URL(origin).host` 必须等于 `Host`；跨源直接 403。没有 Origin 的非浏览器请求（curl/测试）放行。
- **Content-Type**：所有 POST 必须是 `application/json`；拒绝 `text/plain` 简单请求。
- **Body**：限制 64 KB，流式累计，不先 `JSON.parse` 一个巨大字符串。
- **Export**：不再接受任意 `dir`；只能写到 `settings.exportDir` 解析后的根目录内，`..` 越界拒绝；写文件用临时文件 + rename。
- **错误**：4xx 不打印堆栈；5xx 记录 `code`、`dayKey`、`word`，不记录完整用户数据。

### 4.7 可观测性与配置

- 用 `ctx.logger` 建一个 `[learn-english]` 子 logger；记录日创建、生成耗时/缓存命中、迁移、恢复 journal、4xx 错误码。不要记录完整文章/句子。
- 学习设置继续存 `settings.json`，不进 DSH `Config`：这些是用户学习数据，改设置不应触发插件重载；`Config` 只适合部署级参数（如数据目录）。
- 如果未来要多端/多语言，再引入 profile/identity 和 locale；当前不提前做。

### 4.8 FSRS 源码化后的边界

FSRS 从“第三方 vendor”变成“本仓库的算法核”，架构上要把它当成受控的第一方代码，而不是普通 util：

- **核/策略分离**：`lib/domain/fsrs.js` 只回答“给定 card、rating、retention、now、elapsedDays，下一次 S/D/interval 是什么”；`lib/domain/schedule.js` 回答“这个 app 的 1–4 评级、known 30 天、什么时候 due”，并负责 `progress` 的 `s/d/last` 与 live card 的互转。跨层规则（比如 recognitionOnly 词认读后重新排期）只写在 `day.js`/`schedule.js`，不进算法核。
- **范围**：只移植 long-term scheduler；新卡/复习卡都直接进入 Review，`learning_steps` 恒 0，`State.Learning/Relearning` 只保留枚举。不要在这次重构里补 short-term 行为。
- **不 import 业务**：算法核不 import `contract.js`、`store.js`、`ctx`，也不读 `settings`；否则升级 upstream 时会被业务常量缠住。`RATING` 由 contract 定义，schedule 做 1:1 映射，contract test 锁住。
- **公开面**：app 只用 `reviewWord`/`scheduleKnown`/`isDue`；`review` 供 `schedule.js` 与测试；`toCard`/`fromCard` 只在 `schedule.js` 内部（测试可直接测），不导出给 UI。`Rating.Manual`、`intervalDays` 如果没有调用方就不导出，减少“看起来能用”的假 API。
- **时间**：这是最需要明确的一处。上游 `dateDiffInDays` 按 UTC 日历日算 elapsed；本 app 的“一天”是本地 04:00 到次日 04:00。以 UTC+8 为例，本地 04:00 已换日，UTC 日却要到本地 08:00 才换；04:00–08:00 之间会差一天。两种选择：
  - 跟随 upstream（UTC）：移植最忠实，golden fixture 直接对齐；但和 app 的日键语义有偏差。
  - 用 app 日键差或实际经过时长：与 04:00 的日清单一致，但偏离 upstream，需要单独 fixture 和产品决策。

  架构上先把 `elapsedDays` 作为显式参数，默认跟随 upstream；把“与 04:00 对齐”当成独立的产品实验，不混进这次重构。测试覆盖 03:59/04:01 和 07:59/08:01（UTC+8），把差异固定下来。
- **维护**：文件头保留 `ts-fsrs 5.2.0`、MIT 和 upstream 路径；`vendor/ts-fsrs.LICENSE` 保留。升级 upstream 单独 PR：读 diff → 改核 → 重生成 fixture → 确认业务测试不变；禁止在重构 PR 里顺手改公式/权重。
- **已知 quirk**：四个区间排序后，`easy` 可能比 `MAX_INTERVAL` 大 1–3 天（upstream 也只 clamp 一次）。移植保持原样，fixture 记录；不要顺手 clamp。
- **测试**：golden fixture（用 5.2.0 生成，提交 JSON，CI 不依赖 ts-fsrs）+ 属性测试（区间顺序、due 单调、reps/lapses、S/D clamp、MAX_INTERVAL 边界）+ `toCard/fromCard` roundtrip（schedule 层）+ 03:59/04:01 日键测试与 07:59/08:01 UTC 边界测试。没有 fixture 的“源码化”只是把依赖风险换成了维护风险。
- **性能**：纯函数，没必要再包 scheduler 对象或缓存 card；`intervalModifier` 按 retention 缓存已足够。

---

## 5. 分阶段落地

### P0：止血（0.75–1.5 人日，可独立发布）

| 任务 | 改动点 | 验收 |
|---|---|---|
| FSRS 移植定稿（0.25–0.5 人日） | `lib/fsrs.js` 单独 commit；文件头锁 5.2.0/MIT；加 golden fixture 骨架 | 至少 12 组上游 5.2.0 对照全绿；移植前后现有 due 不变 |
| 修 known 复习不排期 | `lib/api.js:306` 对 `recognitionOnly` 调 `scheduleKnown`；先加回归测试 | 认读后 `due` 前进约 30 天；次日不再出现；`completed` 仍为 true |
| 修重复评级 | `src/client/index.jsx` 的 `finish/check` 用 `submittingRef`；答对后立即禁用；清 timeout | 快速双击/双 Enter 只发一次 `/grade`；`reps` 只 +1 |
| 服务端幂等 | `grade` 接收 `attemptId`，日条目记录最近若干个 ID，重复直接返回 | 同一 `attemptId` 重放两次，FSRS 只推进一次 |
| 文章按日归属 | `lib/api.js:419` 任务 key 带 `dayKey`，写回捕获的 key | 跨 04:00 生成，文章仍落在发起日 |
| 存储小修 | `store.write` 先写盘后更新缓存；初始化 `this.dayJob`；`handleGraded` 用返回值 | 写失败不污染缓存；无 undefined 路径 |
| 接口防护 | Origin、`application/json`、64 KB、export 限制 | 跨源 403、text/plain 415、超大 413、越界 400 |
| 测试与 CI | `node --test` + 上述回归用例；GitHub Actions | `npm test` 绿；CI 在 PR 上跑 |

P0 的关键不是“重构”，而是**先把会污染数据的两个洞堵住**。即使 P1 延期，P0 也应该先合。FSRS fixture 应先于 `markRecognised` 的改动；如果这次移植已经人工验证过，至少把 fixture 作为 P0 出口，不要拖到 P1。

### P1：宿主分层（1.5–2 人日）

| 任务 | 产出 |
|---|---|
| 抽 contract | `lib/contract.js`：常量、错误码、typedef；host/client 共用 |
| 抽 domain | `lib/domain/fsrs.js`、`time.js`、`day.js`、`schedule.js`、`selection.js`；状态机表 + 单测 |
| 抽 app | `LearningService`、`GenerationService`、`SettingsService`、`buildState`；按日锁 + `store.batch` |
| 抽 adapters | `JsonStore.update/batch/recover`、`bank`、`llm`、`prompts`；`meta.json` + 迁移 + 损坏隔离 |
| 抽 HTTP | 路由表、统一 envelope、错误映射、防护；`index.js` 只做组装和 dispose |
| 契约切换 | 客户端 `api.js` 同步改 envelope；`handleGraded` 修正 |
| 测试 | domain/app/store/http 四层测试；数据迁移测试 |

验收：

- 所有现有功能行为不变（人工走一遍认读/拼写/成文/设置/错词/导出）。
- 旧数据目录直接可读；新增字段可被旧代码忽略。
- `state()` 除现有句子缓存外不再引入新的全量读；`grade` 的 day+progress 走同一个 batch。
- FSRS golden tests 全绿；`schedule.js` 是唯一读 retention/RATING 的地方；`fsrs.js` 不 import contract/store/ctx。
- 所有 domain 迁移有测试，包括 03:59 / 04:01 日键和 07:59 / 08:01（UTC+8）的 elapsed 边界。

### P2：客户端拆分（1–1.5 人日）

| 任务 | 产出 |
|---|---|
| 拆文件 | `App.jsx`、`api.js`、`useLearning.js`、`spell.js`、五个 pane/sheet、`styles.css`、`components.jsx` |
| 单一状态 | 所有 mutation 走 `applyState`；`busy` 按 key；删除重复 refresh 路径 |
| 队列/换日 | 队列 reducer 过滤 `recognitionOnly`；`useDayRollover` 定时 + visibility/focus |
| 稳定性 | `submittingRef`、timeout 清理、ErrorBoundary、AbortController |
| 可用性 | Sheet 的 dialog/Escape/focus；图标 `aria-label`；生成中只禁用相关按钮 |
| 构建 | `--loader:.css=text`、`dev:client --watch`、`npm run check`（build 后 diff `client.js`） |
| CI | `actions/setup-node@v4` Node 22、`npm ci`、`npm test`、`npm run check`；esbuild 进 devDependencies + lockfile |

验收：

- 客户端文件每个 < 300 行，`Page` 不再有 10+ 个 state。
- 双击不重复评级；生成文章时仍可切 tab、认读、拼写。
- 凌晨 04:00 后页面自动换日；刷新不丢当天进度。
- bundle 体积与现在同量级（±20%）；`client.js` 与源码一致。

### P3：可选增强（2–3 人日，按产品优先级）

- prompt 版本缓存失效 + “换一句”。
- 全量备份/导入（一个 JSON 或目录打包），迁移前自动备份。
- `stats.json` / `completedDays` 摘要，替代 `streak()` 扫 400 个日文件。
- i18n：文案进 `locale/*.json`，走 DSH Client locale service；至少先把中文字符串集中到一个模块。
- 无障碍与键盘操作补全。
- `progress.json` 的 append log + compact（只在测量证明需要时做）。
- 组件级测试（jsdom）或多端同步调研。

---

## 6. 测试与质量门禁

用 Node 内置 `node --test`，不引入测试框架。Node 26 可用，CI 用 Node 22 也支持。

| 层 | 用例 | 目的 |
|---|---|---|
| Domain `day` | 新建日去重；`itemDone` 两种模式；`recognise` 普通/known；`markKnown`；`grade` 四种评级；非法词 | 锁住状态机，特别是 2.1 |
| Domain `schedule` | 评级映射；`isDue`；`scheduleKnown(+30d)`；retention 边界；`toCard/fromCard` roundtrip | 业务排期与持久化映射不漂移 |
| Domain `fsrs`（port） | 新卡/复习卡 × 4 评级 × retention 0.8/0.9/0.95 × elapsed 0/1/7/30/365；lapse；S/D clamp；区间顺序；MAX_INTERVAL | 与上游 5.2.0 fixture 对齐，防源码漂移 |
| Domain `time` | 03:59 vs 04:01；07:59 vs 08:01（UTC 日界）；跨月/跨年；DST 不产生重复日键 | 打卡/复习债/elapsed 正确 |
| Domain `selection` | 新词按词频；排除已学；到期按最老；复习上限；错词排序；streak 断档 | 选词规则可回归 |
| Adapter `store` | `update` 串行；`batch` 模拟崩溃后 recover；损坏文件隔离；缓存不脏读 | 数据一致性 |
| App `learning` | 首次进入→认读→拼写→评级→完成→streak；跨日；重复 `attemptId` | 端到端宿主行为 |
| App `generation` | 缓存命中不重复调用；并发同词只生成一次；校验失败；文章按日；错误按 key | 生成不串日、不重复花钱 |
| HTTP | 路由表；成功/失败 envelope；403/415/413/400；export 越界 | 契约与防护 |
| Client 纯函数 | `splitBlank`、`blankWidth`、`ratingFor`、队列 reducer | UI 规则可测 |
| Contract | host/client 常量与错误码一致；`RATING` 与 `fsrs.Rating` 1:1 | 防漂移 |

初期不引入 jsdom 组件测试：收益最大的是 domain/store/app/http 四层；组件测试可以在 P3 再加，避免为了测试而引入一套 DOM 环境。

FSRS 的 golden fixture 用 ts-fsrs 5.2.0 一次性生成并提交为 JSON，CI 不依赖 ts-fsrs；如果以后加 devDependency，也只用于“重生成 fixture”，不进运行时。fixture 要包含新卡/复习卡、四种评级、lapse，以及 03:59/04:01 日键与 07:59/08:01（UTC+8）边界下 `elapsedDays` 的期望值。

CI：

```yaml
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run check   # build:client + git diff --exit-code client.js
```

如果坚持“仓库零依赖”，就不要在 CI 里用 `npm ci` + 构建检查，只跑 `npm test`；但这样 `client.js` 与源码的漂移只能靠人工发现。建议只把 esbuild 放 **devDependencies** 并提交 lockfile：`npm ci` 可复现，运行时依赖仍然为零。

P0 阶段如果还没提交 lockfile，CI 先只跑 `npm test`（以及 `npm ci` 之前不要加 `cache: npm`）；P2 引入 esbuild devDependency + lockfile 后，再启用上面的完整 YAML。

---

## 7. 迁移与回滚

**数据：**

- P0/P1 只做**加法**：新增 `meta.json`、`attemptId`、`promptVersion` 等字段；不改现有字段含义。
- 旧代码会忽略新字段，回滚后数据仍可读；但如果新代码已经写入 `attemptId`，旧代码重复评级仍可能发生，回滚需同时回滚客户端。
- 首次启动新版本时，`recover()` 检查 journal；迁移前把整个数据目录复制到 `backups/<timestamp>/`。
- `meta.json` 版本升级失败时，保留原文件并报错，不半迁移。

**FSRS 源码化：**

- 数据形状不变：progress 仍是 `due/s/d/reps/lapses/state/last`；`schedule.js` 的 `toCard/fromCard` 兼容旧数据，不需要迁移。
- `vendor/ts-fsrs.cjs` 删除，`vendor/ts-fsrs.LICENSE` 保留；确认 `package.json` 的 `files` 仍包含 `vendor`（只发 license）。
- 回滚：恢复旧 `lib/fsrs.js` + `vendor/ts-fsrs.cjs` 即可；progress 双向兼容（旧代码只使用它认识的字段），回滚前仍建议备份数据目录。
- 提交：源码移植单独 commit/PR，不与分层重构混合，方便 bisect；文件头锁 5.2.0。
- 升级：另开 PR，重生成 golden fixture，review diff；不在功能 PR 里顺手升级。

**接口：**

- `{ok,data}` envelope 是破坏性变更；host 和 client 必须在同一个提交/同一次发布里切，页面刷新后生效。
- 旧的 `client.js` 与新 host 不兼容是预期内的；发布说明里写清楚“更新插件后刷新页面”。
- 回滚：revert 对应提交；数据目录用备份恢复；`client.js` 重新 build。

**发布：**

- `client.js` 继续提交到仓库，保证文件夹安装可用；CI 的 `npm run check` 防止源码与产物漂移。
- 每个阶段单独 PR：P0 可直接发补丁版；P1/P2 用 `0.2.0`；P3 按需。

---

## 8. 不做什么

明确排除，避免方案膨胀：

1. **不重写 TypeScript**。JSDoc typedef + `node --test` 已足够；全量 TS 会引入构建链和类型维护成本，收益与 2k 行规模不匹配。
2. **不上 Redux / React Query / Zustand**。一个 `useLearning` + 纯 reducer 足够；引入状态库只会多一层概念。
3. **不换 SQLite / 不引入原生依赖**。当前 JSON 的可读、可备份是优点；需要事务就用 journal，不需要数据库。
4. **不拆微服务/多包仓库**。一个 DSH bundle 就是一个包；拆包只会增加发布复杂度。
5. **不把词库搬到客户端**。2.4 MB 词库留在宿主，客户端只拿当日 10–50 个词。
6. **不改 FSRS 参数、目标保持率、04:00 日边界**。这些是产品决策，不是架构重构；移植的公式/权重变更必须单独评审，并附 golden fixture diff。
7. **不为分层而分层**。不把每个 20 行函数拆成文件；接缝只放在“会独立变化/需要独立测试”的地方。
8. **不在这里做多端同步**。本地 JSON 不支持多端；如果要做，先定身份、冲突和存储方案，是另一个项目。
9. **不把 FSRS 换回 npm 包或 vendor CJS**。源码化已经发生，收益是可读、可测、无 CJS 互操作；成本是维护，用 golden tests 控制，而不是回退。

---

## 9. 待确认

1. **数据重要性**：能否接受极端崩溃（两次写之间断电）丢一次评级？如果不能，P1 必须上 journal；如果能，P0 可以先只修客户端重复提交。
2. **多端/同步**：未来是否要在手机、第二台电脑上继续同一份进度？如果要，存储层需要 repository 接口和服务端身份，当前“本地 JSON”不够。
3. **发布语言**：插件是否给英文用户用？如果是，i18n 应提前到 P1/P2，而不是 P3；如果不是，至少把中文字符串集中到一个模块。
4. **Easy 评级**：要实现“首答正确且用时很短”的计时判定，还是从 `GLOSSARY` 删除 Easy？现在服务端支持、客户端从不发送，属于定义与实现不一致。
5. **已知词间隔**：继续固定 30 天，还是让 FSRS 动态决定？当前 `markKnown` 固定 `s=30,d=5`，会覆盖历史 S/D；这是产品选择，不是 bug，但需要明确。
6. **时间窗口**：是先只做 P0（约 1 天）止血，还是直接排 P1（约 2 天）？如果近期还要加功能，建议先 P0，再 P1。
7. **FSRS 时间语义**：`elapsed` 跟随 upstream 的 UTC 日历日，还是按本地 04:00 日键差？前者与 fixture 一致，后者与 app 的“一天”一致；需要选一个。
8. **FSRS 版本策略**：冻结 5.2.0，还是定期跟 upstream？如果跟，谁负责重生成 golden fixture、多久一次？
9. **golden oracle**：fixture 提交到仓库（CI 零依赖），还是把 ts-fsrs 放 devDependency 动态对照？我建议提交 fixture。

---

## 10. 实施记录（2026-11-30）

- **P0** `a0fe951`：FSRS 144 组 golden fixture、known 复习重新排期、attemptId 幂等、article 按日归属、Origin/Content-Type/body/export 防护、store 写盘顺序，以及客户端 `submittingRef`。
- **P1** `9f15b56`：`lib/api.js` 从 589 行降到 93 行；拆出 `domain/{time,day,selection,fsrs,schedule}`、`app/{learning,generation,settings,view,generate}`、`adapters/{json-store,bank,llm}`、`http/router`；`lib/store.js`/`lib/words.js` 保留兼容 shim。
- **P2** `5001c2a`：`src/client/index.jsx` 从 1065 行降到 51 行；拆出 `App`、`useLearning`、`ReadPane`/`SpellPane`/`WritePane`、`SettingsSheet`、`WrongBook`、`spell` 纯函数、`Modal`、`ErrorBoundary`、`api`、`speech` 与 `styles.css`；新增 04:00 换日与重新可见刷新；构建脚本增加 `.css=text`。
- **P3（进行中）**：
  - `b889199`：`JsonStore.batch` + `.journal.json` 崩溃恢复；day 与 progress 改为同一批量提交；生成缓存改为 `update` 读改写；新增 5 个存储测试。
  - `0f8d4a7`：`lib/adapters/prompts.js` 的 `SENTENCE_PROMPT_VERSION`/`ARTICLE_PROMPT_VERSION`；旧缓存不再直接命中，按需重生成；拼写页增加「换一句」；新增生成缓存与 `buildState` 过滤测试。
- **验证**：`npm run check` 通过；33 个测试全绿；`client.js` 59.9 KiB 且可复现。
- **仍未做**：P3 的备份导入、i18n、无障碍与统计摘要；`state()` 仍有现有句子缓存的整文件读取；`/export` 只校验路径，未处理 symlink；`progress.json` 仍全量重写。

## 附：一句话版本

**先用 golden tests 锁住 FSRS 源码移植，再修“已知词复习不排期”和“重复评级”两个数据缺陷；然后把 `api.js` 拆成 domain/app/adapters/http，FSRS 作为 domain kernel 与 schedule 策略分开；最后拆客户端、补测试和 CI。不做 TS/SQLite/状态库重写，也不回退到 vendor CJS。**
