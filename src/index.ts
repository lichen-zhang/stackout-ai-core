import dotenv from "dotenv";
import express from "express";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import { parseRadarData } from "./utils/radarParser";
import { generateAgentResponse } from "./services/agentEngine";

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

const clients = new Set<WebSocket>();
const port = Number(process.env.PORT ?? 8080);

app.get("/", (_req, res) => {
  res.status(200).send("stackout-ai-core online");
});

server.on("upgrade", (request, socket, head) => {
  try {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } catch (error) {
    console.error("Upgrade error:", error);
    socket.destroy();
  }
});

wss.on("connection", (ws) => {
  console.log("Device Connected");
  clients.add(ws);
  let lastTargetState: string | null = null;

  ws.on("message", async (data, isBinary) => {
    try {
      // 1) 音频 Buffer：暂不做 STT，仅输出长度
      if (isBinary || Buffer.isBuffer(data)) {
        const buffer = Buffer.isBuffer(data)
          ? data
          : Buffer.from(data as ArrayBuffer);
        console.log(`Audio Buffer Received: ${buffer.length} bytes`);
        return;
      }

      // 2) 文本 JSON：解析 type 字段
      const rawText = typeof data === "string" ? data : data.toString();
      let payload: { type?: string; hex?: string } | null = null;

      try {
        payload = JSON.parse(rawText) as { type?: string; hex?: string };
      } catch {
        // 非 JSON 数据直接忽略
        return;
      }

      if (payload?.type !== "radar_hex" || !payload.hex) {
        return;
      }

      // 3) 雷达 Hex 解析：将 hex 字符串转换为 Buffer
      const hexClean = payload.hex.replace(/\s+/g, "");
      if (hexClean.length % 2 !== 0) {
        return;
      }
      const radarBuffer = Buffer.from(hexClean, "hex");
      const radarState = parseRadarData(radarBuffer);
      if (!radarState) {
        return;
      }

      // 4) 仅在目标状态突变时触发 Agent 编排
      if (radarState.targetState !== lastTargetState) {
        lastTargetState = radarState.targetState;

        // 当前无语音输入，使用 mock 空字符串
        const userSpeech = "";
        const { action } = await generateAgentResponse(
          radarState,
          userSpeech
        );

        // 5) 将硬件指令回传给 ESP32
        ws.send(JSON.stringify(action));
      }
    } catch (error) {
      console.error("Message handling error:", error);
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    console.log("Device Disconnected");
  });

  ws.on("error", (error) => {
    clients.delete(ws);
    console.error("WebSocket error:", error);
  });
});

server.on("error", (error) => {
  console.error("Server error:", error);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught exception:", error);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});

process.on("SIGINT", () => {
  console.log("Shutting down...");
  for (const ws of clients) {
    try {
      ws.close();
    } catch {
      // Ignore close errors
    }
  }
  server.close(() => process.exit(0));
});

server.listen(port, () => {
  console.log(`HTTP/WebSocket server listening on ${port}`);
});
