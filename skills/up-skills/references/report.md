## Report format

One table, columns: `skill | 類別 | 來源 | 結果 | 備註` (result values 「已更新／已是最新／失敗／已略過／自製·已跳過／本地有未提交改動·已跳過／本地來源·不適用／無法自動更新」); class D and drift-skipped items also go in the table; never omit them.

After table add:

- Plugin update result (incl. restart needed)
- Synced skills status (read-only)
- CLI version and whether `claude update` is advised
- `git diff --stat` summary
