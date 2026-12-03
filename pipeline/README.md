# 产品流水线 (pipeline) — 已加密
- 页面: index.html（密码壳）+ index.enc.json（加密页面）
- 流水线数据: pipeline.enc.json
- 想做标记: kaifabiao/marks.json（用户在开发表点「想做」并同步后写入）
- 两个页面展示同一份合并结果：所有 tag=want 的产品；备注以 marks 为准；若 pipeline 里已有该 ASIN 则用其状态，否则显示「待入库」。
- 读/写请用 /workspace/pipeline/tools/sitecrypt.py（get pipeline / get marks / wants / put-prep）

状态流转: 待入库 → 待运营 → 运营中 → 待美工 → 美工中 → 完成

## 行字段（pipeline.enc.json）
id, date, asin, name, price, profit, margin, note, image, status, opsOutput, artOutput, updatedAt, source

- image: `YYYY-MM-DD/ASIN.svg`（对应 kaifabiao/images/packs/YYYY-MM-DD.enc.json）
- 例程把「待入库」的想做产品写入 pipeline.enc.json 时，请带上 image，并把 status 设为 待运营。
