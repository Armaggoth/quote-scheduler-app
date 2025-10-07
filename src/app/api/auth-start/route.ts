// src/app/api/auth-start/route.ts
// Import Next.js server-side response helpers and utility libraries.
import { NextResponse } from 'next/server'; // Used to create API responses.
import { serialize } from 'cookie'; // Used to create a serialized cookie string.
import { OAuth2Client } from 'google-auth-library'; // Google's official library for OAuth 2.0.

// This is an API Route Handler for POST requests.
export async function POST(req: Request) {
    // --- START DEBUGGING LOGS ---
    // This will print the values to your terminal (not the browser console).
    console.log("--- DEBUGGING AUTH-START ---");
    console.log("Loaded GOOGLE_CLIENT_ID:", !!process.env.GOOGLE_CLIENT_ID);
    console.log("Loaded GOOGLE_CLIENT_SECRET:", !!process.env.GOOGLE_CLIENT_SECRET);
    console.log("Loaded NEXT_PUBLIC_APP_URL:", process.env.NEXT_PUBLIC_APP_URL);
    console.log("--- END DEBUGGING ---");
    // --- END DEBUGGING LOGS ---
    // Parse the JSON body from the incoming request.
    const { quotes, action } = await req.json();

    // The OAuth 2.0 flow is stateless. To remember the user's quotes and intended action
    // across the redirect to Google, we store them in a secure, short-lived cookie.
    const cookiePayload = JSON.stringify({ quotes, action });
    const cookie = serialize('auth_payload', cookiePayload, {
        httpOnly: true, // Prevents client-side JavaScript from accessing the cookie.
        secure: process.env.NODE_ENV !== 'development', // Ensures the cookie is only sent over HTTPS in production.
        maxAge: 60 * 15, // Sets the cookie to expire in 15 minutes.
        path: '/', // Makes the cookie available on all pages of the site.
    });

    // Initialize the Google OAuth2 client with our credentials.
    const oAuth2Client = new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        `${process.env.NEXT_PUBLIC_APP_URL}/api/oauth2callback` // The URL Google will redirect back to.
    );

    // Generate the unique URL that the user must visit to grant permission.
    const authUrl = oAuth2Client.generateAuthUrl({
        access_type: 'offline', // Required to get a refresh token for long-term access.
        scope: ['https://www.googleapis.com/auth/calendar.events'], // The specific permission we are requesting.
    });

    // Return the authorization URL to the frontend in a JSON response.
    // Also, include the 'Set-Cookie' header to send the state-saving cookie to the browser.
    return NextResponse.json({ authUrl }, {
        headers: { 'Set-Cookie': cookie },
    });
}