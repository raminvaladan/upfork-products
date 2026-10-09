// @upfork layout=full-width background=plain
import { demoFonts } from "../components/demo/demo-fonts";
import { EditorialSection, inkColors } from "../components/demo/sections";

export default function EditorialDemo() {
  return (
    <div style={demoFonts} className={`antialiased ${inkColors}`}>
      <EditorialSection heading={false} bare />
    </div>
  );
}
