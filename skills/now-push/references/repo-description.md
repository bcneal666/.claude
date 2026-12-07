# Repo Description Maintenance (step 11)

- Precondition: `gh repo view --json description,url` succeeds; else one-line notice 「略過 description 檢查：<原因>」
- Both checks run **every time**, whatever this change touches. Update needed if any holds:
  - description empty
  - language ≠ target language (`--lng`, default English)
  - content mismatch: compare description with README.md tagline / first paragraph (no README → top-level `git ls-files` and this diff); they describe different products, or README states a main positioning the description omits. Wording-only differences do not count
  - format violation: not one sentence, >350 chars, contains emoji, trailing period in English, or contains tech stack, feature list, file/skill inventory or implementation detail
- Report each check separately: 「內容：相符／不符（原因）」, 「格式：符合／違反（哪一條）」
- No update needed → report 「description 已同步，未改動」; do not change for change's sake
- Update needed → generate new description: one sentence, ≤350 chars, no emoji, no trailing period in English, briefly describe the product only (what it is, what users get); no tech stack, feature list, file/skill inventory or implementation detail; `gh repo edit --description "<new>"`; report old → new
