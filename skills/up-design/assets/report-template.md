# up-design {{DATETIME}}（{{MODE}}）

範圍：{{FILE_COUNT}} 個檔案
行動端：{{MOBILE}}
Sonner：{{SONNER}}
AI 功能：{{AI}}
畫面任務：<!-- per in-scope route: its single job, and the most characteristic thing about it (design-judgment §6). Cannot tell from a fragment → say so as a limit. -->
Atmosphere：<!-- density / variance / motion, source (user or inferred), basis -->

## UX 規則

<!-- Per references/ux-rules.md, one verdict per section, in-scope files only. Verdicts: pass / gap / N/A (incl. out of scope) / 未驗證.
     Anything needing a real device or live data is always 未驗證. Structural fixes (new route, Drawer/Dialog wrapper, new component, new dependency) are not applied; list them under 未解決. -->

| 節                           | 判定 | 證據或 file:line |
| ---------------------------- | ---- | ---------------- |
| §1 斷點與判斷原則            |      |                  |
| §2 Overlay 與選單            |      |                  |
| §3 窄版版面                  |      |                  |
| §4 資料顯示                  |      |                  |
| §5 觸控與輸入                |      |                  |
| §6 表單行為                  |      |                  |
| §7 手勢                      |      |                  |
| §8 視窗高度、safe area、捲動 |      |                  |
| §9 載入、回饋、錯誤          |      |                  |
| §10 導覽、連結、快捷鍵       |      |                  |
| §11 文案                     |      |                  |
| §12 動效                     |      |                  |
| §13 無障礙                   |      |                  |

## 診斷

<!-- Ordered by priority. Per item: file, problem, source (reference §, shadscan, legacy scan, static design criteria) -->

| #   | 檔案 | 問題 | 來源 |
| --- | ---- | ---- | ---- |

### 系統一致性

<!-- Per references/system-drift.md §2: variety / outlier / off-token / unused token / mixed neutrals / mixed icon sets, with counts and file:line.
     Exact token swaps are fixed (list under 修正結果 › 穩定性); the rest goes to 設計建議. -->

| 類別 | 發現 | 次數與位置 | 處理 |
| ---- | ---- | ---------- | ---- |

### AI UX 與 Sonner（條件式）

<!-- Fill only when uses_ai (references/ai-ux.md) or uses_sonner (references/stress-mobile.md §3) is true; otherwise write 「不適用」. Per item: pass / gap (file:line, fix) / 未驗證. -->

## 設計建議（未套用）

<!-- Taste-based static design items (originality, visual hierarchy, color ratio, layout). Listed here only, never auto-fixed. None → write 「無」 -->

| 面向 | 位置 | 建議（含數值） |
| ---- | ---- | -------------- |

## 保留（做得好的）

<!-- At most 5, from this run's diagnosis (SKILL.md step 2.12). Observation, not a rule: never written to DESIGN.md.
     Protects taste only; never exempts a ux-rules gap, an accessibility failure or a removal-gate Delete (note the conflict). 驗收 = step 4.3 result. None → write 「無」 -->

| 位置 | 為什麼成立 | 不可動的值或行為 | 驗收 |
| ---- | ---------- | ---------------- | ---- |

## 修正結果

<!-- Per item: file + one sentence. None → write 「無」 -->

### 穩定性

### 移除

### 效能

### 動畫

### 效能比較

| 指標 | 基準 | 本輪 | 差異 |
| ---- | ---- | ---- | ---- |

### 渲染實測

<!-- references/rendered-checks.md: finding counts per probe section, baseline (step 2) vs final (step 4.3), per route and width (375 / 1440).
     Also stretched images, overlapping text, console errors and failed requests, and walk results (rendered-checks §0). Resource verdicts with the build type (dev or production; bytes 「未驗證（dev build）」 on dev), incl. upscaled images, largest image, font bytes, failed fonts, hero fetchpriority, missing preconnect, large GIFs. No browser → 「未驗證（無畫面）」 and the code-level grep result. -->

| 路由 / 寬度 | 項目 | 基準 | 本輪 |
| ----------- | ---- | ---- | ---- |

### 畫面驗收

<!-- Baseline (diagnosis phase) vs final screenshots: 375 / 768 / 1024 / 1440, 320px reflow, overlays. Regressions or not, unverified items.
     Layout shift score per route and width, before → after, with new or remaining moved elements (stress-mobile §4; unthrottled lower bound).
     shadscan: score before → after (or reason skipped). Cannot capture → write 「未驗證（無畫面）」. -->

## 已豁免

<!-- Only when up-design/waivers.json has entries (start_run `waivers.count` > 0). One line per waived finding that this run hit: check, target, the stored reason. Waived findings are not gaps and are not fixed. `waivers.over_limit` (more than 5) or `waivers.invalid` > 0 → one line saying so: the list needs cleaning. -->

## 未解決

<!-- Failed review, out-of-scope problems, structural fixes and items needing a new dependency / animation library, files downgraded to warn for existing out-of-scope lint errors, pre-existing lint/typecheck errors -->

## 規則變更

<!-- Only preferences the user expressed. Per rule: add / fix / move (新增 / 修正 / 搬移), content, why, source (user's words or edit), write location.
     Lint cannot run or config invalid → attach suggested config marked 未驗證. Conflict with an existing rule → say which one was rewritten. -->

| 動作 | 規則 | Why | 來源 | 位置 |
| ---- | ---- | --- | ---- | ---- |

## 建議規則（未寫入）

<!-- Candidate rules the agent found itself but the user never expressed (review block reasons, recurring problems). Never written to files; listed only here. -->

| 規則 | Why | 依據 | 建議位置 |
| ---- | --- | ---- | -------- |
