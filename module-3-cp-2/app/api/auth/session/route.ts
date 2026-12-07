import { NextResponse } from 'next/server';

interface SessionBody {
  token: string;
}

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

/**
 * POST /api/auth/session — alternative entry point to store a token in an
 * httpOnly cookie named `token` (the same cookie that login/register routes
 * set). Accepts `{ token }` in the request body.
 *
 * Note: the primary auth flow sets the cookie directly in /api/auth/login and
 * /api/auth/register. This route exists for callers that obtain a token
 * externally and need to establish a server-side session.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SessionBody;
    if (!body.token) {
      return NextResponse.json({ message: 'token is required.' }, { status: 400 });
    }
    const response = NextResponse.json({ message: 'Session set.' }, { status: 200 });
    response.cookies.set('token', body.token, COOKIE_OPTS);
    return response;
  } catch {
    return NextResponse.json({ message: 'Invalid request body.' }, { status: 400 });
  }
}

/** DELETE /api/auth/session — clear the session cookie. */
export async function DELETE() {
  const response = NextResponse.json({ message: 'Session cleared.' }, { status: 200 });
  response.cookies.set('token', '', { ...COOKIE_OPTS, maxAge: 0 });
  return response;
}
