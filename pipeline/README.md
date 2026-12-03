# 产品流水线 (pipeline) — 已加密
- 页面: index.html（密码壳）+ index.enc.json（加密页面）
- 数据: pipeline.enc.json（AES-GCM 密文，与站点同一密码）
- 读/写请用 /workspace/pipeline/tools/sitecrypt.py（get pipeline / put-prep）

状态流转: 待运营 → 运营中 → 待美工 → 美工中 → 完成

## 行字段
id, date, asin, name, price, profit, margin, note, image, status, opsOutput, artOutput, updatedAt, source

- image: 开发表加密图包中的路径，格式 `YYYY-MM-DD/ASIN.svg`（对应 kaifabiao/images/packs/YYYY-MM-DD.enc.json 里的文件名）。页面解密后显示缩略图，仓库里不要放明文 ASIN 图片。
- note: 主人在开发表「我的备注」里写的要求（可含 1688 链接）。页面「做什么产品」列 = 中文名 + 备注（链接可点）。
- 新行入库时请同时填写 image（日期与 ASIN 与开发表一致）。
