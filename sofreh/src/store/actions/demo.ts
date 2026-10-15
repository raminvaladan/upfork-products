import { commit } from "@/store/db";
import { jump, rebase } from "@/store/clock";

export function setSpeed(speed: 1 | 5 | 20) {
  commit((d) => void (d.demo.clock = rebase(d.demo.clock, { speed })), { label: "demo.speed" });
}

export function setPlaying(playing: boolean) {
  commit((d) => void (d.demo.clock = rebase(d.demo.clock, { playing })), { label: "demo.play" });
}

export function jumpForward(minutes: number) {
  commit((d) => void (d.demo.clock = jump(d.demo.clock, minutes)), { label: "demo.jump" });
}

export function setLatency(latency: [number, number]) {
  commit((d) => void (d.demo.latency = latency), { label: "demo.latency" });
}

export function setFailureRate(rate: number) {
  commit((d) => void (d.demo.failureRate = rate), { label: "demo.failure" });
}

export function setOffline(offline: boolean) {
  commit((d) => void (d.demo.offline = offline), { label: "demo.offline" });
}
