# 参与维护

欢迎补充饮料、纠正字段或改进体验。提交前请运行：

```bash
pnpm install
pnpm check
```

目录改动应同时满足：产品 ID 稳定、名称和品牌可复核、不靠容量重复计数、不猜条码、估算营养字段明确标记。详见 [数据口径](docs/DATA_POLICY.md)。

UI 改动请同时检查 390×844 和 1280×800 视口，确认没有横向溢出、文本遮挡，并尊重 `prefers-reduced-motion`。
