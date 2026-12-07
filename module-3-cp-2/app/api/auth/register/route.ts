import { NextResponse } from 'next/server';
import { register } from '@/lib/auth';
import type { RegisterInput } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RegisterInput;
    const result = await register(body);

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
    const message = (err as Error).message ?? 'Registration failed.';
    return NextResponse.json({ message }, { status });
  }
}
