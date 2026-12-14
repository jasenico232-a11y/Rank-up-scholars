"use client";

/**
 * Add students by nickname, one per line. A real name after a comma is
 * stored in student_private, which only the class's teachers can read.
 */
import { useState, useTransition } from "react";
import { addStudents } from "./actions";
import { parseLines } from "./schemas";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function AddStudents({ classId }: { classId: string }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const lines = parseLines(text);

  return (
    <Card>
      <h2 className="text-2xl">Add students</h2>
      <p className="mt-1 text-mute">
        One student per line. Use a nickname you are happy for the class to see. To keep a real name for your own records, add it after a comma. Only teachers of this class can see real names.
      </p>
      <form
        className="mt-4 grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addStudents({ classId, students: lines });
            if (!r.ok) return setMsg({ ok: false, text: r.error });
            setText("");
            setMsg({ ok: true, text: `Added ${r.data.added}. Print their login cards next.` });
          });
        }}
      >
        <textarea
          className="min-h-36 w-full rounded-btn border-2 border-line bg-bg p-4 text-lg text-ink placeholder:text-mute/70 focus:border-cyan"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"KemFlash, Kemar Brown\nShani\nDre Bolt"}
          aria-label="Students, one per line"
        />
        {msg && <p className={msg.ok ? "font-bold text-cyan" : "font-bold text-bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
        <Button type="submit" disabled={pending || lines.length === 0} className="justify-self-start">
          {lines.length > 1 ? `Add ${lines.length} students` : "Add student"}
        </Button>
      </form>
    </Card>
  );
}
