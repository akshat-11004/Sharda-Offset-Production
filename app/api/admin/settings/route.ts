import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwnerApi } from "@/lib/auth/require-owner-api";
import { normalizeImageSource } from "@/lib/image-source";
import { readRequestJson } from "@/lib/request-json";
import { defaultSiteSettings } from "@/lib/site-settings";

const optionalPhone = z.string().trim().max(30).regex(/^(?:\+?[0-9 ().-]+)?$/);
const phone = optionalPhone.refine((value) => /^\d{9,15}$/.test(value.replace(/\D/g, "")), "Enter a valid phone number.");
const schema = z.object({
  businessName: z.string().trim().min(2).max(150),
  logoUrl: z.string().trim().max(2048).refine((value) => !value || Boolean(normalizeImageSource(value))).nullish(),
  address: z.string().trim().min(5).max(500),
  phonePrimary: phone,
  phoneSecondary: z.union([phone, z.literal("")]).nullish(),
  whatsapp: phone,
  email: z.string().trim().max(254).email(),
  hours: z.string().trim().min(2).max(100),
  whatsappMessage: z.string().trim().max(500).nullish(),
});

export async function GET() {
  if (!(await requireOwnerApi())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const settings = await prisma.siteSetting.findFirst({ orderBy: { createdAt: "asc" } });
  return NextResponse.json({ ok: true, settings: settings ?? defaultSiteSettings });
}

export async function PUT(request: Request) {
  try {
    if (!(await requireOwnerApi())) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const parsed = schema.safeParse(await readRequestJson(request));
    if (!parsed.success) {
      return NextResponse.json({
        ok: false, error: "Please check the entered values.", details: z.flattenError(parsed.error),
      }, { status: 400 });
    }

    const existing = await prisma.siteSetting.findFirst({ orderBy: { createdAt: "asc" }, select: { id: true } });
    const settings = await prisma.siteSetting.upsert({
      where: { id: existing?.id ?? "site-settings" },
      update: parsed.data,
      create: { ...parsed.data, id: "site-settings" },
    });
    return NextResponse.json({ ok: true, settings });
  } catch {
    console.error("Settings update failed");
    return NextResponse.json({ ok: false, error: "Failed to update settings." }, { status: 500 });
  }
}
