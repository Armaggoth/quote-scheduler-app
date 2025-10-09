// src/app/page.tsx

// In the Next.js App Router, components are Server Components by default.
// We need interactivity (hooks like useState, onClick events), so we mark this as a Client Component.
'use client';

// Import necessary hooks and components from React and Next.js.
import { useState, useEffect, Suspense } from 'react'; // React hooks for state and side-effects.
import { useRouter, useSearchParams } from 'next/navigation'; // App Router hooks for navigation and URL parameters.
import styles from './page.module.css'; // CSS Modules for component-scoped styling.

// This is the core interactive part of our page.
function HomePageContent() {
    // --- STATE MANAGEMENT ---
    // 'quotes' state holds the string value from the textarea input.
    const [quotes, setQuotes] = useState('');
    // 'isLoading' is a boolean flag to track when an async operation is in progress.
    // We use it to disable buttons and show feedback to the user.
    const [isLoading, setIsLoading] = useState(false);
    // 'status' holds feedback messages (success or error) to display after an operation.
    const [status, setStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    // Track if the user is authorized (logged in)
    const [isAuthorized, setIsAuthorized] = useState(false);
    
    // useRouter provides methods to programmatically change routes.
    const router = useRouter();
    // useSearchParams provides read-only access to the URL's query string.
    const searchParams = useSearchParams();

    // --- SIDE EFFECT FOR HANDLING REDIRECTS ---
    // This effect runs when the component mounts or when searchParams change.
    // It's used to display the result of the OAuth callback to the user.
    useEffect(() => {
        // Get 'status' and 'message' from the URL query parameters.
        const statusParam = searchParams.get('status');
        const messageParam = searchParams.get('message');

        // If both parameters exist, it means we've just returned from the backend.
        if (statusParam && messageParam) {
            setStatus({
                type: statusParam as 'success' | 'error',
                message: messageParam,
            });
            // If login was successful, set isAuthorized to true
            if (statusParam === 'success' && messageParam === 'Authorized') {
                setIsAuthorized(true);
            }
            router.replace('/', { scroll: false });
        }
    }, [searchParams, router]);

    // --- LOGIN LOGIC ---
    // This function is called when the user clicks the "Login" button.
    const startLoginProcess = async () => {
        setIsLoading(true);
        setStatus(null);
        // Make a POST request to start the OAuth flow for login only
        const response = await fetch('/api/auth-start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quotes: [], action: 'login' }),
        });
        if (response.ok) {
            const { authUrl } = await response.json();
            window.location.href = authUrl;
        } else {
            setStatus({ type: 'error', message: 'Failed to start login process.' });
            setIsLoading(false);
        }
    };

    // --- CORE LOGIC FUNCTION ---
    // This function is called when the user clicks either the "Schedule" or "Delete" button.
    const startQuoteAction = async (action: 'create' | 'delete') => {
        setIsLoading(true);
        setStatus(null);
        const quotesArray = quotes.split('\n').filter(q => q.trim() !== '');
        if (action === 'create' && quotesArray.length === 0) {
            setStatus({ type: 'error', message: 'Please paste at least one quote to schedule.' });
            setIsLoading(false);
            return;
        }
        // Make a POST request to our backend API route to schedule or delete quotes
        const response = await fetch('/api/auth-start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quotes: quotesArray, action }),
        });
        if (response.ok) {
            const { authUrl } = await response.json();
            window.location.href = authUrl;
        } else {
            setStatus({ type: 'error', message: 'Failed to start authorization process.' });
            setIsLoading(false);
        }
    };

    // --- RENDERED JSX ---
    // This is the HTML structure rendered by the component.
    return (
        <main className={styles.main}>
            <h1 className={styles.title}>Daily Quote Scheduler</h1>
            <p className={styles.description}>Paste quotes to schedule them as daily all-day events in your Google Calendar.</p>
            <div className={styles.form}>
                <textarea
                    value={quotes}
                    onChange={(e) => setQuotes(e.target.value)}
                    rows={10}
                    placeholder="Quote 1...\nQuote 2...\nQuote 3..."
                    className={styles.textarea}
                    disabled={isLoading || !isAuthorized} // Disable input while processing or not logged in.
                />
                <div className={styles.buttonGroup}>
                    <button onClick={startLoginProcess} disabled={isLoading || isAuthorized} className={styles.button}>
                        {isLoading ? 'Processing...' : isAuthorized ? 'Logged In' : 'Login'}
                    </button>
                    <button onClick={() => startQuoteAction('create')} disabled={isLoading || !isAuthorized} className={styles.button}>
                        {isLoading ? 'Processing...' : 'Schedule Quotes'}
                    </button>
                    <button onClick={() => startQuoteAction('delete')} disabled={isLoading || !isAuthorized} className={`${styles.button} ${styles.dangerButton}`}>
                        Delete All Quote Events
                    </button>
                </div>
            </div>
            {/* Conditionally render the status message box only if 'status' is not null. */}
            {status && (
                <div className={`${styles.status} ${status.type === 'success' ? styles.success : styles.error}`}>
                    {status.message}
                </div>
            )}
        </main>
    );
}

// In the App Router, reading search parameters with useSearchParams opts the page into dynamic rendering.
// Wrapping the component that uses it in <Suspense> is a best practice.
export default function HomePage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <HomePageContent />
        </Suspense>
    );
}