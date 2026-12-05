import { createRouteHandlerClient } from "@/lib/supabase/route-handler"
import { PRO_GATE_COOKIE } from "@/lib/supabase/proxy"
import { NextResponse } from "next/server"

export async function POST() {
  const { supabase, getResponseWithCookies } = await createRouteHandlerClient()

  await supabase.auth.signOut()

  const cookieResponse = getResponseWithCookies()
  const response = NextResponse.json({ success: true })
  if (cookieResponse) {
    cookieResponse.cookies.getAll().forEach((c) => {
      response.cookies.set(c.name, c.value, c)
    })
  }
  response.cookies.delete(PRO_GATE_COOKIE)
  return response
}