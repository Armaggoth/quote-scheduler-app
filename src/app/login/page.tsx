'use client';

import { startGoogleOAuth } from '@/app/api/auth/action';

export default function LoginPage() {
  return (
    <main className="min-h-screen flex flex-col justify-center items-center bg-[#f7f8fa] font-sans">
      <h1 className="mb-8 text-2xl font-bold">Login with Google</h1>
      <form action={startGoogleOAuth}>
        <button
          type="submit"
          className="px-8 py-3 text-lg font-semibold rounded-full border-none bg-gradient-to-r from-blue-500 to-cyan-400 text-white shadow-md hover:from-cyan-400 hover:to-blue-500 hover:-translate-y-0.5 hover:scale-105 transition"
        >
          Login with Google
        </button>
      </form>
    </main>
  );
}