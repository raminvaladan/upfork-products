// @upfork layout=full-width background=plain
import { demoFonts } from "../components/demo/demo-fonts";
import { RoomsSection, inkColors } from "../components/demo/sections";

export default function MinimalDemo() {
  return (
    <div style={demoFonts} className={`pb-[clamp(24px,4vw,56px)] antialiased ${inkColors}`}>
      <RoomsSection priority bare />
    </div>
  );
}
