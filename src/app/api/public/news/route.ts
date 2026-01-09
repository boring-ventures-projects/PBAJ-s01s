import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { NewsCategory } from "@prisma/client";
import { ContentTranslationHelper } from "@/lib/translation/content-translation";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!)
      : undefined;
    const category = searchParams.get("category");
    const featured = searchParams.get("featured");
    const locale = (searchParams.get("locale") || "es") as "es" | "en";

    const where = {
      status: "PUBLISHED" as const,
      ...(category && category !== "all"
        ? { category: category as NewsCategory }
        : {}),
      ...(featured === "true" ? { featured: true } : {}),
    };

    const news = await prisma.news.findMany({
      where,
      orderBy: [
        { featured: "desc" },
        { publishDate: "desc" },
        { createdAt: "desc" },
      ],
      take: limit,
      select: {
        id: true,
        title: true,
        content: true,
        excerpt: true,
        category: true,
        featured: true,
        featuredImageUrl: true,
        publishDate: true,
        createdAt: true,
        author: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    // If requesting English, translate the content from Spanish (default language)
    if (locale === "en") {
      const translatedNews = await Promise.all(
        news.map(async (newsItem) => {
          return await ContentTranslationHelper.translateNewsObject(newsItem, locale);
        })
      );
      return NextResponse.json(translatedNews);
    }

    // Return Spanish content as-is
    return NextResponse.json(news);
  } catch (error) {
    console.error("Error fetching public news:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
