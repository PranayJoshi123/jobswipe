import { NextResponse } from 'next/server'
import { getQuickAnswers, saveQuickAnswers } from '@/lib/quickAnswers'

export async function GET() {
  try {
    const answers = getQuickAnswers()
    return NextResponse.json(answers)
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    saveQuickAnswers(body)
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
