
import { prisma } from "@/lib/db/prisma";
import { RSS_SOURCES } from "@/config/rss-sources";

export async function syncRssSources() {
  for (const source of RSS_SOURCES) {
    await prisma.source.upsert({
      where: {
        url: source.url,
      },
      update: {
        name: source.name,
        isActive: true,
      },
      create: {
        name: source.name,
        url: source.url,
        isActive: true,
      },
    });
  }

  return prisma.source.findMany({
    orderBy: {
      name: "asc",
    },
  });
}
