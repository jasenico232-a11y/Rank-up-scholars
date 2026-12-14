"use server";

/**
 * Teacher server actions. Each one validates its input with Zod, checks
 * the caller is a signed-in teacher, and returns a typed result. Row level
 * security is the last word on what each query may touch.
 */
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  AddStudentsInput,
  CardRow,
  CardsInput,
  CreateClassInput,
  SettingsInput,
  SetUpInput,
  StudentChange,
  firstIssue,
  type ActionResult,
} from "./schemas";
import { signedInAdult, teacherForAction } from "./session";

const NOT_ALLOWED: ActionResult<never> = { ok: false, error: "Please sign in again." };

export async function setUpTeacher(input: unknown): Promise<ActionResult> {
  const parsed = SetUpInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await signedInAdult();
  if (!s) return NOT_ALLOWED;
  const row = { id: s.userId, display_name: parsed.data.displayName, school_id: parsed.data.schoolId };
  const { error } = s.teacher
    ? await s.sb.from("teachers").update({ display_name: row.display_name, school_id: row.school_id }).eq("id", s.userId)
    : await s.sb.from("teachers").insert(row);
  if (error) return { ok: false, error: "Could not save. Try again." };
  refresh();
  return { ok: true, data: null };
}

export async function createClass(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = CreateClassInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await teacherForAction();
  if (!s) return NOT_ALLOWED;
  const { data, error } = await s.sb.rpc("create_class", { p_name: parsed.data.name, p_grade: parsed.data.grade });
  const id = z.string().uuid().safeParse(data);
  if (error || !id.success) return { ok: false, error: "Could not make the class. Try again." };
  refresh();
  return { ok: true, data: { id: id.data } };
}

export async function addStudents(input: unknown): Promise<ActionResult<{ added: number }>> {
  const parsed = AddStudentsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await teacherForAction();
  if (!s) return NOT_ALLOWED;
  const { classId, students } = parsed.data;

  const seen = new Set<string>();
  for (const st of students) {
    const key = st.nickname.toLowerCase();
    if (seen.has(key)) return { ok: false, error: `"${st.nickname}" is in the list twice.` };
    seen.add(key);
  }

  const rows = students.map((st) => ({ id: crypto.randomUUID(), class_id: classId, nickname: st.nickname }));
  const { error } = await s.sb.from("students").insert(rows);
  if (error) {
    return { ok: false, error: error.code === "23505" ? "One of those nicknames is already in this class." : "Could not add students. Try again." };
  }
  const privateRows = rows
    .map((r, i) => ({ student_id: r.id, real_name: students[i].realName || null }))
    .filter((r) => r.real_name);
  if (privateRows.length) {
    const priv = await s.sb.from("student_private").insert(privateRows);
    if (priv.error) return { ok: false, error: "Students were added, but their real names did not save." };
  }
  refresh();
  return { ok: true, data: { added: rows.length } };
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const parsed = SettingsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await teacherForAction();
  if (!s) return NOT_ALLOWED;
  const { data, error } = await s.sb.from("classes").update({ settings: parsed.data.settings }).eq("id", parsed.data.classId).select("id");
  if (error || !data?.length) return { ok: false, error: "Could not save the class rules. Try again." };
  refresh();
  return { ok: true, data: null };
}

export async function changeStudent(input: unknown): Promise<ActionResult> {
  const parsed = StudentChange.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await teacherForAction();
  if (!s) return NOT_ALLOWED;
  const { studentId, classId, change } = parsed.data;
  const patch = change.kind === "consent" ? { consent_status: change.value } : { archived_at: change.value ? new Date().toISOString() : null };
  const { data, error } = await s.sb.from("students").update(patch).eq("id", studentId).eq("class_id", classId).select("id");
  if (error || !data?.length) return { ok: false, error: "Could not save. Try again." };
  refresh();
  return { ok: true, data: null };
}

/**
 * Makes new picture PINs. The PINs come back once, for printing, and are
 * stored only as hashes. A student's old card stops working.
 */
export async function makeCards(input: unknown): Promise<ActionResult<CardRow[]>> {
  const parsed = CardsInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const s = await teacherForAction();
  if (!s) return NOT_ALLOWED;
  const { data, error } = await s.sb.rpc("new_student_pins", { p_class: parsed.data.classId, p_students: parsed.data.studentIds });
  const rows = z.array(CardRow).safeParse(data);
  if (error || !rows.success) return { ok: false, error: "Could not make the cards. Try again." };
  refresh();
  return { ok: true, data: rows.data };
}

export async function signOut(): Promise<void> {
  const s = await signedInAdult();
  if (s) await s.sb.auth.signOut();
  redirect("/teacher/sign-in");
}
