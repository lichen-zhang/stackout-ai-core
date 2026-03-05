# stackout-ai-core

## 目录结构
```
stackout-ai-core/
├─ .github/
│  └─ copilot-instructions.md
├─ src/
│  └─ index.ts
├─ .env
├─ package.json
├─ tsconfig.json
└─ README.md
```

## 说明
- Express HTTP 服务与 WebSocket 复用同一端口（默认 8080）。
- WebSocket 连接建立会输出 "Device Connected"。
- `message` 事件会区分 Buffer（二进制音频流预留）与字符串（雷达状态帧）。

## 开发与运行
- 开发（热更新）：`pnpm run dev`
- 构建：`pnpm run build`
- 运行：`pnpm run start`
