# DIGITAL DARKROOM v3.2

React + Node.js + MapLibre 矢量瓦片地图。

## 开发

```bash
npm install
npm run dev
```

- 前端（React + Vite）：http://localhost:5173
- 后端 API（可选）：http://localhost:3001/api/health

若只需看页面，可只运行：`npm run dev:web`

## 生产构建

```bash
npm install
npm run build
npm start
```

访问 http://localhost:3000

## 技术栈

- **客户端**：Vite + React + MapLibre GL（OpenFreeMap 矢量瓦片）
- **服务端**：Express（开发时仅 API，生产时托管静态资源）
- **边界高亮**：TopoJSON 叠加层（国家 / 都道府县 / 东京区部）
