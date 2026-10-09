// @upfork layout=full-width background=plain
import { demoFonts } from "../components/demo/demo-fonts";
import { GlassSection } from "../components/demo/sections";

export default function GlassDemo() {
  return (
    <div style={demoFonts} className="antialiased">
      <GlassSection priority />
    </div>
  );
}
