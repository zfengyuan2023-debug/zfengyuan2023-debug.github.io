# 产品流水线 (pipeline) — 已加密
- 页面: index.html(密码壳) + index.enc.json(加密页面)
- 数据: pipeline.enc.json (AES-GCM 密文, 与站点同一密码)
- 读/写请用 /workspace/pipeline/tools/sitecrypt.py (get pipeline / put-prep)
状态流转: 待运营 → 运营中 → 待美工 → 美工中 → 完成
