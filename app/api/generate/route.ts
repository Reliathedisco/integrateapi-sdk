import { NextResponse } from "next/server";
import { generateCode } from "../../../lib/generate";

export async function POST(req: Request) {
  const { useCase } = await req.json();

  try {
    const result = await generateCode(useCase);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
