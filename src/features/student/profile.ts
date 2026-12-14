"use client";

import type { AvatarConfig } from "@/features/avatar/catalogue";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { StudentState } from "./StudentProvider";

/** Saves the look through update_my_profile(), keeping dream job and title. Returns an error message or null. */
export async function saveLook(student: StudentState, avatar: AvatarConfig): Promise<string | null> {
  const sb = getBrowserClient();
  if (!sb) return "Not connected.";
  const { error } = await sb.rpc("update_my_profile", { p_avatar: avatar, p_dream_job: student.dreamJob, p_title: student.title });
  if (!error) return null;
  return /not owned/.test(error.message) ? "You do not own one of those items yet." : "Could not save. Try again.";
}

export async function saveDreamJob(student: StudentState, careerId: string | null): Promise<string | null> {
  const sb = getBrowserClient();
  if (!sb) return "Not connected.";
  const { error } = await sb.rpc("update_my_profile", { p_avatar: null, p_dream_job: careerId, p_title: student.title });
  return error ? "Could not save. Try again." : null;
}
