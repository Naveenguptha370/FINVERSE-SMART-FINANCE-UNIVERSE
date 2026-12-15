import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AppError, handleApiError } from "@/lib/errors";
import { slugify } from "@/lib/utils";
import { categoryDeleteSchema } from "@/lib/validation";
import { enforceSameOrigin } from "@/lib/rate-limit";

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["INCOME", "EXPENSE", "BOTH"]).default("EXPENSE"),
  color: z.string().trim().max(24).default("#06b6d4"),
  icon: z.string().trim().max(40).default("tag"),
});

export async function GET() {
  try {
    const user = await requireUser();
    const categories = await prisma.category.findMany({
      where: { userId: user.id },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const body = await request.json();
    const data = createCategorySchema.parse(body);

    const category = await prisma.category.create({
      data: {
        userId: user.id,
        name: data.name,
        slug: slugify(data.name),
        type: data.type,
        color: data.color,
        icon: data.icon,
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    enforceSameOrigin(request);
    const user = await requireUser();
    const { categoryId } = categoryDeleteSchema.parse(await request.json());
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id, isSystem: false },
    });
    if (!category) throw new AppError("Category not found.", 404, "NOT_FOUND");

    await prisma.category.delete({ where: { id: category.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
