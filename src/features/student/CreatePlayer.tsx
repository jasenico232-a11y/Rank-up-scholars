"use client";

import { useRouter } from "next/navigation";
import { AvatarEditor } from "@/features/avatar/AvatarEditor";
import { saveLook } from "./profile";
import { useStudent } from "./StudentProvider";

export function CreatePlayer() {
  const router = useRouter();
  const { student, refresh } = useStudent();
  return (
    <>
      <h1 className="text-4xl">Make your player</h1>
      <p className="mt-1 mb-5 text-mute">This is you in every match, {student.nickname}. You can change it later in the Locker.</p>
      <AvatarEditor
        initial={student.avatar}
        owned={student.owned}
        saveLabel="Let's go"
        onSave={async (cfg) => {
          const err = await saveLook(student, cfg);
          if (!err) {
            await refresh();
            router.replace("/play");
          }
          return err;
        }}
      />
    </>
  );
}
