import { NextResponse } from 'next/server';
import { login } from '@/lib/auth';
import type { LoginInput } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as LoginInput;
    const result = await login(body);

    const response = NextResponse.json(result, { status: 200 });
    response.cookies.set('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
    });
    return response;
  } catch (err: unknown) {
    const status = (err as { status?: number }).status ?? 500;
    const message = (err as Error).message ?? 'Login failed.';
    return NextResponse.json({ message }, { status });
  }
}
