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


## 发布运营 / 美工交付
把 listing  markdown、图片目录和可选 zip 加密进仓库（目录名是 row id 的哈希，路径中不含 ASIN）：

```bash
python3 /workspace/pipeline/tools/sitecrypt.py publish-row \
  --id 2026-12-02_B0H9L6M7YC \
  --listing /path/to/listing.md \
  --images /path/to/images-folder \
  --zip /path/to/set.zip \
  --out /workspace/pipeline/packed_deliver
```

然后将输出目录 repo/pipeline/ 下的文件推到 zfengyuan2023-debug/zfengyuan2023-debug.github.io 的 main 分支：
- pipeline/pipeline.enc.json
- pipeline/deliverables/<hash>/listing.enc.json
- pipeline/deliverables/<hash>/images.enc.json
- pipeline/deliverables/<hash>/set.zip.enc.json

图片按单张加密为 pipeline/deliverables/<hash>/img/<filename>.enc.json（避免单文件超过 GitHub 工具 8MB 限制）。页面解密后可单张下载，或在浏览器里按官方清单打包成 ZIP（含 README）。
