
import { NextResponse } from "next/server";
import { syncRssSources } from "@/services/source.service";

export async function POST() {
  try {
    const sources = await syncRssSources();

    return NextResponse.json({
      success: true,
      message: "RSS sources synchronized successfully",
      data: sources,
    });
  } catch (error) {
    console.error("Source synchronization failed:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to synchronize RSS sources",
      },
      { status: 500 }
    );
  }
}
