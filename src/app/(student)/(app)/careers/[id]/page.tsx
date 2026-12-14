import type { Metadata } from "next";
import { z } from "zod";
import content from "../../../../../../content/careers.json";
import { CareerGuide } from "@/features/careers/CareerGuide";

export const metadata: Metadata = { title: "Career guide" };

// Read on the server so the big content file never ships to the phone.
const UNIVERSITY_NOTE = z.string().parse(content.university_note);

export default async function CareerPage({ params }: PageProps<"/careers/[id]">) {
  const { id } = await params;
  const careerId = z.string().regex(/^[a-z0-9_-]{1,40}$/).catch("").parse(id);
  return <CareerGuide careerId={careerId} universityNote={UNIVERSITY_NOTE} />;
}
