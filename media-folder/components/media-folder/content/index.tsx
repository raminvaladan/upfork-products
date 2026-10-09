import type { MediaItem } from "../types";
import { AudioContent } from "./AudioContent";
import { ImageContent } from "./ImageContent";
import { LinkContent } from "./LinkContent";
import { NoteContent } from "./NoteContent";
import { PaletteContent } from "./PaletteContent";
import { VideoContent } from "./VideoContent";
import { WeatherContent } from "./WeatherContent";

/** The body of a window, by kind. */
export function Content({ item }: { item: MediaItem }) {
  switch (item.kind) {
    case "image":
      return <ImageContent item={item} />;
    case "video":
      return <VideoContent item={item} />;
    case "audio":
      return <AudioContent item={item} />;
    case "weather":
      return <WeatherContent item={item} />;
    case "palette":
      return <PaletteContent item={item} />;
    case "note":
      return <NoteContent item={item} />;
    case "link":
      return <LinkContent item={item} />;
    case "custom":
      return <div className="md-custom">{item.render()}</div>;
  }
}
