import { readRequestJson } from "@/lib/request-json";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwnerApi } from "@/lib/auth/require-owner-api";

import { sampleSchema } from "@/lib/sample-input";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await requireOwnerApi())) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;
    const body = sampleSchema.parse(await readRequestJson(request));

    const sample = await prisma.$transaction(async (tx) => {
      // Update the sample row first to serialize concurrent replacements of its photographs.
      const updated = await tx.sample.update({
        where: { id },
        data: {
          title: body.title,
          slug: body.slug,
          description: body.description,

          material: body.material ?? null,
          size: body.size ?? null,
          tags: body.tags,

          isFeatured: body.featured,
          isActive: body.active,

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

        },
        include: {
          category: true,
          service: true,
          images: { orderBy: { sortOrder: "asc" } },
        },
      });
      if (updated.images.length === body.imageUrls.length && updated.images.every((image, index) => image.url === body.imageUrls[index])) {
        return updated;
      }
      const altByUrl = new Map(updated.images.map(({ url, altText }) => [url, altText]));
      await tx.sampleImage.deleteMany({ where: { sampleId: id } });
      if (body.imageUrls.length) {
        await tx.sampleImage.createMany({
          data: body.imageUrls.map((url, sortOrder) => ({ sampleId: id, url, sortOrder, altText: altByUrl.get(url) })),
        });
      }
      const images = await tx.sampleImage.findMany({ where: { sampleId: id }, orderBy: { sortOrder: "asc" } });
      return { ...updated, images };
    });

    return NextResponse.json({
      success: true,
      sample,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid sample data",
          details: error.issues,
        },
        { status: 400 }
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return NextResponse.json({ error: "This sample slug already exists." }, { status: 409 });
      if (error.code === "P2025" || error.code === "P2018") return NextResponse.json({ error: "Sample, category or service not found." }, { status: 404 });
    }

    console.error("Update sample failed");
    return NextResponse.json(
      {
        error: "Failed to update sample",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await requireOwnerApi())) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const { id } = await params;

    await prisma.sample.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return NextResponse.json({ error: "Sample not found." }, { status: 404 });
    }
    console.error("Delete sample failed");

    return NextResponse.json(
      {
        error: "Failed to delete sample",
      },
      { status: 500 }
    );
  }
}
