import { z } from "zod";

/** Inputs for teacher actions. Messages are shown to the teacher as they are. */
export const Nickname = z
  .string()
  .trim()
  .min(2, "Nicknames need at least 2 letters.")
  .max(20, "Nicknames can be 20 letters at most.")
  .regex(/^[A-Za-z0-9 _]+$/, "Use only letters, numbers, spaces and _ in nicknames.");

export const SetUpInput = z.object({
  displayName: z.string().trim().min(2, "Add the name students call you.").max(80),
  schoolId: z.string().uuid("Pick your school."),
});

export const CreateClassInput = z.object({
  name: z.string().trim().min(1, "Give the class a name.").max(60),
  grade: z.coerce.number().int().min(1).max(13).nullable(),
});

export const AddStudentsInput = z.object({
  classId: z.string().uuid(),
  students: z
    .array(z.object({ nickname: Nickname, realName: z.string().trim().max(80).optional() }))
    .min(1, "Add at least one student.")
    .max(60, "Add up to 60 students at a time."),
});

export const SettingsInput = z.object({
  classId: z.string().uuid(),
  settings: z.object({
    timer: z.union([z.literal(0), z.literal(15), z.literal(25), z.literal(40)]),
    board: z.enum(["full", "top", "private"]),
    shop: z.boolean(),
    read: z.boolean(),
    calm_default: z.boolean(),
    lock_free_play: z.boolean(),
  }),
});

export const StudentChange = z.object({
  classId: z.string().uuid(),
  studentId: z.string().uuid(),
  change: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("consent"), value: z.enum(["pending", "given", "withdrawn"]) }),
    z.object({ kind: z.literal("archive"), value: z.boolean() }),
  ]),
});

export const CardsInput = z.object({
  classId: z.string().uuid(),
  studentIds: z.array(z.string().uuid()).max(200).nullable(),
});

export const RosterRow = z.object({
  id: z.string().uuid(),
  nickname: z.string(),
  consent_status: z.enum(["pending", "given", "withdrawn"]),
  has_card: z.boolean(),
  locked: z.boolean(),
  archived: z.boolean(),
  rp: z.number(),
  week_rp: z.number(),
  matches: z.number(),
  last_played: z.string().nullable(),
});
export type RosterRow = z.infer<typeof RosterRow>;

export const CardRow = z.object({ student_id: z.string().uuid(), nickname: z.string(), pin: z.string().regex(/^[0-8]-[0-8]-[0-8]$/) });
export type CardRow = z.infer<typeof CardRow>;

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

/** First Zod message, for showing one clear line. */
export function firstIssue(e: z.ZodError): string {
  return e.issues[0]?.message ?? "Check the form and try again.";
}

/** "Nickname, Real Name" per line; blank lines skipped. */
export function parseLines(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [nickname, ...rest] = l.split(",");
      const realName = rest.join(",").trim();
      return { nickname: nickname.trim(), ...(realName ? { realName } : {}) };
    });
}
