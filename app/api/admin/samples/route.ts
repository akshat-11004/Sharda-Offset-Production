import { readRequestJson } from "@/lib/request-json";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOwnerApi } from "@/lib/auth/require-owner-api";
import { z } from "zod";
import { Prisma } from "@prisma/client";

import { sampleSchema } from "@/lib/sample-input";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await requireOwnerApi())) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

  const samples = await prisma.sample.findMany({
    orderBy: { createdAt: "desc" },

    include: {
      category: true,
      service: true,

      images: {
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });

  return NextResponse.json({
    ok: true,
    samples,
  });
}

export async function POST(request: Request) {
  try {
    if (!(await requireOwnerApi())) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = sampleSchema.parse(await readRequestJson(request));

    const sample = await prisma.sample.create({
      data: {
        title: body.title,
        slug: body.slug,
        description: body.description,

        category: {
          connect: {
            id: body.categoryId,
          },
        },

        service: {
          connect: {
            id: body.serviceId,
          },
        },

        material: body.material || null,
        size: body.size || null,

        tags: body.tags,

        isFeatured: body.featured,
        isActive: body.active,

        images: {
          create: body.imageUrls.map((url, index) => ({
            url,
            sortOrder: index,
          })),
        },
      },

      include: {
        category: true,
        service: true,
        images: true,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        sample,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          ok: false,
          error: error.issues[0]?.message || "Invalid sample.",
        },
        { status: 400 }
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return NextResponse.json({ ok: false, error: "This sample slug already exists." }, { status: 409 });
      if (error.code === "P2025" || error.code === "P2018") return NextResponse.json({ ok: false, error: "Category or service not found." }, { status: 400 });
    }

    console.error("Create sample failed");
    return NextResponse.json(
      {
        ok: false,
        error: "Unable to create sample.",
      },
      { status: 500 }
    );
  }
}
