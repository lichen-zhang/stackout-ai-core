export type TargetState = "moving" | "stationary" | "none" | "both";

export interface RadarState {
  targetState: TargetState;
  motionDistance: number;
  stationaryDistance: number;
}

const FRAME_HEAD = Buffer.from([0xf4, 0xf3, 0xf2, 0xf1]);
const FRAME_TAIL = Buffer.from([0xf8, 0xf7, 0xf6, 0xf5]);

const TARGET_STATE_MAP: Record<number, TargetState> = {
  0x00: "none",
  0x01: "moving",
  0x02: "stationary",
  0x03: "both",
};

const HEADER_LENGTH = 4;
const TAIL_LENGTH = 4;

export function parseRadarData(buffer: Buffer): RadarState | null {
  if (!Buffer.isBuffer(buffer)) {
    return null;
  }

  if (buffer.length < HEADER_LENGTH + TAIL_LENGTH + 1) {
    return null;
  }

  if (!buffer.subarray(0, 4).equals(FRAME_HEAD)) {
    return null;
  }

  if (!buffer.subarray(buffer.length - 4).equals(FRAME_TAIL)) {
    return null;
  }

  const payloadStart = HEADER_LENGTH;
  const payloadEnd = buffer.length - TAIL_LENGTH;
  const payload = buffer.subarray(payloadStart, payloadEnd);

  if (payload.length < 1) {
    return null;
  }

  const targetByte = payload[0];
  const targetState = TARGET_STATE_MAP[targetByte] ?? "none";

  const motionDistance = payload.length > 2 ? payload[2] : 0;
  const stationaryDistance = payload.length > 3 ? payload[3] : 0;

  return {
    targetState,
    motionDistance,
    stationaryDistance,
  };
}
