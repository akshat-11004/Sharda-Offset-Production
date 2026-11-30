import { after, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readRequestJson } from "@/lib/request-json";

const optionalText = (max: number) => z.string().trim().max(max).nullish().transform((value) => value || null);
const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "Please enter your name."),
  phone: z.string().trim().max(30).refine((value) => {
    const digits = value.replace(/\D/g, "");
    return /^\+?[0-9 ().-]+$/.test(value) && digits.length >= 9 && digits.length <= 15;
  }, "Please enter a valid phone number."),
  email: optionalText(254).refine((value) => !value || z.email().safeParse(value).success, "Please enter a valid email address."),
  serviceId: optionalText(100),
  sampleId: optionalText(100),
  message: z.string().trim().min(5, "Please tell us briefly what you need.").max(3000),
  preferredContact: z.union([z.enum(["PHONE", "WHATSAPP", "EMAIL"]), z.literal("")]).optional().transform((value) => value || "WHATSAPP"),
  website: z.literal("").optional(),
}).refine(({ email, preferredContact }) => email || preferredContact !== "EMAIL", {
  path: ["email"], message: "Enter an email address to receive an email reply.",
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await readRequestJson(request, 16 * 1024));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const error = issue?.code === "custom" || issue?.path[0] === "name" || issue?.path[0] === "message"
      ? issue.message : "Check the enquiry fields and try again.";
    return NextResponse.json({ ok: false, error }, { status: 400 });
  }

  const { name, phone, email, message, preferredContact, sampleId, serviceId } = parsed.data;
  try {
    const [sample, selectedService] = await Promise.all([
      sampleId ? prisma.sample.findFirst({
        where: { id: sampleId, isActive: true },
        select: { id: true, serviceId: true, service: { select: { isActive: true } } },
      }) : null,
      serviceId ? prisma.service.findFirst({ where: { id: serviceId, isActive: true }, select: { id: true } }) : null,
    ]);

    if (sampleId && !sample) return NextResponse.json({ ok: false, error: "Selected sample is not available." }, { status: 400 });
    if (serviceId && !selectedService) return NextResponse.json({ ok: false, error: "Selected service is not available." }, { status: 400 });
    if (sample && serviceId && sample.serviceId !== serviceId) {
      return NextResponse.json({ ok: false, error: "Choose the service that matches the selected sample, or leave service blank." }, { status: 400 });
    }

    const enquiryServiceId = selectedService?.id ?? (sample?.service.isActive ? sample.serviceId : null);
    const enquiry = await prisma.enquiry.create({
      data: { name, phone, email, message, preferredContact, sampleId, serviceId: enquiryServiceId },
      select: { id: true },
    });

    after(async () => {
      try {
        await prisma.analyticsEvent.create({
          data: {
            event: "enquiry_submitted", path: "/contact",
            metadata: { preferredContact, serviceId: enquiryServiceId, sampleId },
          },
        });
      } catch {
        console.error("Enquiry analytics write failed");
      }
    });

    return NextResponse.json({
      ok: true,
      message: "Thank you. Your enquiry has been received.",
      enquiryId: enquiry.id,
    }, { status: 201 });
  } catch {
    console.error("Enquiry persistence failed");
    return NextResponse.json({
      ok: false,
      error: "We could not submit your enquiry right now. Please try again or contact us on WhatsApp.",
    }, { status: 500 });
  }
}
