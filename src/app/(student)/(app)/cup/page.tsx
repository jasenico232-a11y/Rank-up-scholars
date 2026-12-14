import type { Metadata } from "next";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Pill } from "@/components/ui/Pill";

export const metadata: Metadata = { title: "Cup" };

export default function CupPage() {
  return (
    <>
      <h1 className="text-4xl">The Cup</h1>
      <Card className="mt-5 overflow-hidden p-0">
        <div className="flex items-center gap-3 bg-[linear-gradient(90deg,#ff5d4a33,transparent)] px-5 py-4">
          <Pill tone="coral">Coming soon</Pill>
          <Icon name="lock" className="text-mute" />
        </div>
        <div className="space-y-3 p-5">
          <p className="text-lg">Teams of four play class against class, then school against school.</p>
          <p className="text-mute">A team round, a buzzer round, and a crowd round for everyone watching. Your teacher picks the teams and enters the class.</p>
        </div>
      </Card>
    </>
  );
}
