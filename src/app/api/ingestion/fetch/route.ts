
import { NextResponse } from "next/server";
import { fetchArticles } from "@/services/ingestion.service";

export async function POST() {
  try {
    const result = await fetchArticles();

    return NextResponse.json({
      success: true,
      message: "RSS ingestion completed",
      data: result,
    });
  } catch (error) {
    console.error("RSS ingestion failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "RSS ingestion failed",
      },
      { status: 500 }
    );
  }
}
