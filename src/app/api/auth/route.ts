import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * Clears the JWT cookie from the server side.
 */
export async function POST(_req: NextRequest) {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("sc_token");
  return response;
}
