import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { setOwnerSession } from "@/lib/auth/session";
import { readRequestJson } from "@/lib/request-json";

const credentials = z.object({
  email: z.string().trim().max(254).email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(1024),
});

export async function POST(request: Request) {
  const result = credentials.safeParse(await readRequestJson(request, 8 * 1024));
  if (!result.success) {
    return NextResponse.json({ ok: false, error: "Enter a valid email and password." }, { status: 400 });
  }

  try {
    const { email, password } = result.data;
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true, passwordHash: true, role: true } });
    if (!user || user.role !== "OWNER" || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ ok: false, error: "Invalid email or password." }, { status: 401 });
    }

    await setOwnerSession(user.id);
    return NextResponse.json({ ok: true });
  } catch {
    console.error("Owner login failed");
    return NextResponse.json({ ok: false, error: "Unable to sign in right now." }, { status: 500 });
  }
}
