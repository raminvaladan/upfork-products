import { DemoNav } from "@/components/demo/demo-nav";
import { Phone } from "@/components/demo/phone";

export default function Page() {
  return (
    <Phone>
      <DemoNav current="/phone" />
    </Phone>
  );
}
