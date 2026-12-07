import { NextResponse } from 'next/server';
import type { User } from '@/lib/types';

interface SessionBody {
  token: string;
  user: User;
}

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

/** POST /api/auth/session — store token and user in httpOnly, SameSite=Strict, Secure cookies. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SessionBody;
    if (!body.token || !body.user) {
      return NextResponse.json({ message: 'token and user are required.' }, { status: 400 });
    }
    const response = NextResponse.json({ message: 'Session set.' }, { status: 200 });
    response.cookies.set('session_token', body.token, COOKIE_OPTS);
    response.cookies.set('session_user', JSON.stringify(body.user), COOKIE_OPTS);
    return response;
  } catch {
    return NextResponse.json({ message: 'Invalid request body.' }, { status: 400 });
  }
}

/** DELETE /api/auth/session — clear session cookies on logout. */
export async function DELETE() {
  const response = NextResponse.json({ message: 'Session cleared.' }, { status: 200 });
  response.cookies.set('session_token', '', { ...COOKIE_OPTS, maxAge: 0 });
  response.cookies.set('session_user', '', { ...COOKIE_OPTS, maxAge: 0 });
  return response;
}
