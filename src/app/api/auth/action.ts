'use server';

import { OAuth2Client } from 'google-auth-library';
import { redirect } from 'next/navigation';

export async function startGoogleOAuth() {
  const oAuth2Client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`
  );

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: ['https://www.googleapis.com/auth/calendar.events'],
    prompt: 'consent',
    state: 'login', // You can pass additional state if needed
  });

  // Redirect the user to Google OAuth
  redirect(authUrl);
}