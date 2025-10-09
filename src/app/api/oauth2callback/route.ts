// src/app/api/oauth2callback/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { OAuth2Client } from 'google-auth-library';
import { cookies } from 'next/headers';
import { sql } from '@vercel/postgres';

export async function GET(req: NextRequest) {
    const code = req.nextUrl.searchParams.get('code');
    const redirectUrl = new URL('/', req.url);

    if (!code) {
        redirectUrl.searchParams.set('status', 'error');
        redirectUrl.searchParams.set('message', 'Authorization code not found.');
        return NextResponse.redirect(redirectUrl);
    }

    const cookieStore = await cookies();
    const payloadCookie = cookieStore.get('auth_payload');
    if (!payloadCookie) {
        redirectUrl.searchParams.set('status', 'error');
        redirectUrl.searchParams.set('message', 'Session expired. Please try again.');
        return NextResponse.redirect(redirectUrl);
    }

    const { quotes, action } = JSON.parse(payloadCookie.value);

    const oAuth2Client = new OAuth2Client(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        `${process.env.NEXT_PUBLIC_APP_URL}/api/oauth2callback`
    );

    try {
        const { tokens } = await oAuth2Client.getToken(code);
        oAuth2Client.setCredentials(tokens);
        // Handle login-only action
        if (action === 'login') {
            redirectUrl.searchParams.set('status', 'success');
            redirectUrl.searchParams.set('message', 'Authorized');
            const response = NextResponse.redirect(redirectUrl);
            response.cookies.delete('auth_payload');
            return response;
        }

        const calendarApiUrl = `https://www.googleapis.com/calendar/v3/calendars/primary/events`;

        if (action === 'delete') {
            const eventsToDelete = await listQuoteEvents(calendarApiUrl, tokens.access_token!);
            for (const event of eventsToDelete) {
                await fetch(`${calendarApiUrl}/${event.id}`, {
                    method: 'DELETE',
                    headers: { 'Authorization': `Bearer ${tokens.access_token}` },
                });
            }
            await sql`UPDATE app_state SET value = '' WHERE key = 'last_quote_date';`;
            await sql`INSERT INTO quote_logs (action_type, details) VALUES ('DELETE_SUCCESS', ${`Deleted ${eventsToDelete.length} events.`});`;

            redirectUrl.searchParams.set('status', 'success');
            redirectUrl.searchParams.set('message', `Successfully deleted ${eventsToDelete.length} events.`);
        }

        if (action === 'create') {
            const { rows } = await sql`SELECT value FROM app_state WHERE key = 'last_quote_date'`;
            let startDate = new Date();
            if (rows.length > 0 && rows[0].value) {
                startDate = new Date(rows[0].value);
                startDate.setDate(startDate.getDate() + 1);
            }
            const existingEvents = await listQuoteEvents(calendarApiUrl, tokens.access_token!);
            const existingDescriptions = new Set(existingEvents.map(e => e.description));
            let createdCount = 0, skippedCount = 0;
            let lastCreatedDate = new Date(startDate); lastCreatedDate.setDate(lastCreatedDate.getDate() - 1);

            for (const quote of quotes) {
                if (existingDescriptions.has(quote)) {
                    skippedCount++;
                    await sql`INSERT INTO quote_logs (action_type, details) VALUES ('SKIP_EXISTING', ${quote});`;
                    continue;
                }
                const eventDate = new Date(startDate);
                eventDate.setDate(startDate.getDate() + createdCount);
                const isoDate = eventDate.toISOString().split('T')[0];
                const event = {
                    summary: `Quote: Daily Inspiration`,
                    description: quote,
                    start: { date: isoDate },
                    end: { date: isoDate },
                    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 9 * 60 }] },
                };
                await fetch(calendarApiUrl, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${tokens.access_token}`, 'Content-Type': 'application/json' },
                    body: JSON.stringify(event),
                });
                await sql`INSERT INTO quote_logs (action_type, details) VALUES ('CREATE_SUCCESS', ${quote});`;
                createdCount++;
                lastCreatedDate = eventDate;
            }
            if (createdCount > 0) {
                const lastDateString = lastCreatedDate.toISOString().split('T')[0];
                await sql`INSERT INTO app_state (key, value) VALUES ('last_quote_date', ${lastDateString}) ON CONFLICT (key) DO UPDATE SET value = ${lastDateString};`;
            }

            redirectUrl.searchParams.set('status', 'success');
            redirectUrl.searchParams.set('message', `Scheduled ${createdCount} new quotes. Skipped ${skippedCount} duplicates.`);
        }

        const response = NextResponse.redirect(redirectUrl);
        response.cookies.delete('auth_payload');
        return response;

    } catch (error: unknown) {
        let message = 'Unknown error';
        if (typeof error === 'object' && error !== null && 'message' in error) {
            message = String((error as { message?: string }).message);
        } else if (typeof error === 'string') {
            message = error;
        }
        await sql`INSERT INTO quote_logs (action_type, details) VALUES ('ERROR', ${message});`;
        const errorUrl = new URL('/', req.url);
        errorUrl.searchParams.set('status', 'error');
        errorUrl.searchParams.set('message', 'An error occurred during the process. Please check logs.');
        return NextResponse.redirect(errorUrl);
    }
}

// ...existing code...

interface GoogleCalendarEvent {
    id: string;
    description?: string;
    summary?: string;
    start?: { date?: string };
    end?: { date?: string };
    [key: string]: unknown;
}

async function listQuoteEvents(apiUrl: string, accessToken: string): Promise<GoogleCalendarEvent[]> {
    const response = await fetch(`${apiUrl}?q=Quote:`, { headers: { 'Authorization': `Bearer ${accessToken}` } });
    if (!response.ok) return [];
    const data = await response.json();
    return (data.items as GoogleCalendarEvent[]) || [];
}
