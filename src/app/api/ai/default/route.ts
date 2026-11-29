import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error: 'Please add your own API key in AI Settings to use AI features.',
    },
    { status: 503 }
  );
}
