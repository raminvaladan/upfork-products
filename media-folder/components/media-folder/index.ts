import "./styles.css";

export { MediaDesktop } from "./MediaDesktop";
export { MediaFolder } from "./MediaFolder";
export { MediaWindow, type MediaWindowProps } from "./FreeWindow";
export { useDraggableWindow, keepOnStage } from "./hooks/useDraggableWindow";
export { useSeededScatter, useWindowManager } from "./hooks/useSeededScatter";
export { placeWindows, stackWindows, naturalSize, type Placement } from "./engine/scatter";
export { createWindowManager, type WindowManager, type WmState, type WinStatus } from "./engine/windowManager";
export { createAudioController } from "./engine/audioController";
export { SPRING } from "./springs";
export type * from "./types";
