import 'server-only';
import { NextResponse } from 'next/server';

// A deployment chooses its backend before requests, not after failure.
export function pythonPrimary() {
  return process.env.THINKFRAME_PYTHON_PRIMARY === 'true';
}

export function pythonUnavailable() {
  return NextResponse.json(
    { error: 'Python backend operation unavailable.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
