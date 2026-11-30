import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { getOwnerId } from "./session";

export const getOwner = cache(async () => {
  const id = await getOwnerId();
  if (!id) return null;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, role: true },
  });
  return user?.role === "OWNER" ? user : null;
});
