"use client";

import { useState } from "react";
import { AvatarEditor } from "@/features/avatar/AvatarEditor";
import { Pill } from "@/components/ui/Pill";
import { Icon } from "@/components/ui/Icon";
import { saveLook } from "@/features/student/profile";
import { useStudent } from "@/features/student/StudentProvider";

export default function LockerPage() {
  const { student, refresh } = useStudent();
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl">Locker</h1>
        <Pill tone="gold">
          <Icon name="coin" size={18} /> {student.stats.coins} coins
        </Pill>
      </div>
      <AvatarEditor
        initial={student.avatar}
        owned={student.owned}
        saveLabel={saved ? "Saved" : "Save my look"}
        onSave={async (cfg) => {
          const err = await saveLook(student, cfg);
          if (!err) {
            setSaved(true);
            await refresh();
            setTimeout(() => setSaved(false), 1500);
          }
          return err;
        }}
      />
      <p className="mt-6 text-mute">The shop and career outfits open soon. Pass career levels to earn real uniforms.</p>
    </>
  );
}
