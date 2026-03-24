import { NextResponse } from "next/server";
import { generateCode } from "../../../lib/generate";

export async function POST(req: Request) {
  const { useCase } = await req.json();

  const result = await generateCode(useCase);

  return NextResponse.json(result);
}
