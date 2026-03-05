import type { RadarState } from "../utils/radarParser";

export interface AgentHardwareAction {
  tts_text: string;
  screen_ui: {
    alert_level: "normal" | "warning" | "danger";
    display_text: string;
    color_hex: string;
  };
  notify_family: boolean;
}

const BASE_SYSTEM_PROMPT = [
  "你是一个温暖、语速缓慢的护工。",
  "禁止使用专业术语。",
  "请根据老人当前状态，给出简短关怀的话。",
  "必须输出严格 JSON，不能包含 markdown 代码块。",
  "JSON 结构必须符合 AgentHardwareAction 接口。",
].join(" ");

function buildSystemPrompt(radarState: RadarState): string {
  const stateTextMap: Record<RadarState["targetState"], string> = {
    none: "房间里当前没有人。",
    moving: "老人正在走动。",
    stationary: "老人正在休息。",
    both: "房间里有人在走动，也有人在休息。",
  };

  return `${BASE_SYSTEM_PROMPT} 当前空间状态：${stateTextMap[radarState.targetState]}`;
}

function mockModelResponse(
  radarState: RadarState,
  userSpeech: string
): AgentHardwareAction {
  const isEmergency = /救命|摔倒|疼|头晕|难受/.test(userSpeech);
  const isActive = radarState.targetState === "moving";

  if (isEmergency) {
    return {
      tts_text: "我在这儿，别着急。我马上通知家人。",
      screen_ui: {
        alert_level: "danger",
        display_text: "别怕",
        color_hex: "#D32F2F",
      },
      notify_family: true,
    };
  }

  if (isActive) {
    return {
      tts_text: "您慢慢走，注意脚下。有需要跟我说。",
      screen_ui: {
        alert_level: "normal",
        display_text: "慢点走",
        color_hex: "#2E7D32",
      },
      notify_family: false,
    };
  }

  return {
    tts_text: "我一直在呢，您感觉还好吗？",
    screen_ui: {
      alert_level: "warning",
      display_text: "还好吗",
      color_hex: "#F9A825",
    },
    notify_family: false,
  };
}

export async function generateAgentResponse(
  radarState: RadarState,
  userSpeech: string
): Promise<{ systemPrompt: string; action: AgentHardwareAction }> {
  const systemPrompt = buildSystemPrompt(radarState);

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        systemPrompt,
        action: mockModelResponse(radarState, userSpeech),
      });
    }, 1000);
  });
}
