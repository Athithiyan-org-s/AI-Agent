import 'server-only';
import { NextResponse } from 'next/server';

// A deployment chooses its backend before requests, not after failure.
export function pythonPrimary() {
  const selection = process.env.THINKFRAME_PYTHON_PRIMARY;
  // Unconfigured historical clients retain compatibility. The default
  // launcher and environment template explicitly select Python. Treat
  // malformed nonempty selections as primary, not implicit rollback.
  return selection !== undefined && selection !== '' && selection !== 'false';
}

export function pythonUnavailable() {
  return NextResponse.json(
    { error: 'Python backend operation unavailable.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
