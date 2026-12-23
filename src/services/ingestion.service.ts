import Parser from "rss-parser";
import { prisma } from "@/lib/db/prisma";

const parser = new Parser();

export async function fetchArticles() {
  const ingestionRun = await prisma.ingestionRun.create({
    data: {
      status: "RUNNING",
    },
  });

  let articlesFetched = 0;
  let articlesProcessed = 0;
  let articlesSaved = 0;

  const errors: string[] = [];

  try {
    const sources = await prisma.source.findMany({
      where: { isActive: true },
    });

    for (const source of sources) {
      try {
        const feed = await parser.parseURL(source.url);

        articlesFetched += feed.items.length;

        const articles = feed.items
          .map((item) => {
            const title = item.title?.trim();
            const url = item.link?.trim();
            const publishedAt = item.isoDate || item.pubDate;

            if (!title || !url || !publishedAt) {
              return null;
            }

            const parsedDate = new Date(publishedAt);

            if (Number.isNaN(parsedDate.getTime())) {
              return null;
            }

            try {
              new URL(url);
            } catch {
              return null;
            }

            return {
              title,
              url,
              description: item.contentSnippet || item.content || null,
              sourceId: source.id,
              publishedAt: parsedDate,
            };
          })
          .filter((article) => article !== null);

        articlesProcessed += articles.length;

        if (articles.length > 0) {
          const result = await prisma.article.createMany({
            data: articles,
            skipDuplicates: true,
          });

          articlesSaved += result.count;
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown error";

        errors.push(`${source.name}: ${message}`);
      }
    }

    await prisma.ingestionRun.update({
      where: { id: ingestionRun.id },
      data: {
        status:
          articlesFetched === 0 && errors.length > 0 ? "FAILED" : "COMPLETED",
        articlesFetched,
        articlesProcessed,
        articlesSelected: 0,
        errorMessage: errors.length > 0 ? errors.join("\n") : null,
        completedAt: new Date(),
      },
    });

    return {
      ingestionRunId: ingestionRun.id,
      articlesFetched,
      articlesProcessed,
      articlesSaved,
      errors,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";

    await prisma.ingestionRun.update({
      where: { id: ingestionRun.id },
      data: {
        status: "FAILED",
        errorMessage: message,
        completedAt: new Date(),
      },
    });

    throw error;
  }
}
