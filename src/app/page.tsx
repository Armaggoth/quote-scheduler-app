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
            // Update the component's state to display the message.
            setStatus({
                type: statusParam as 'success' | 'error',
                message: messageParam,
            });
            // Use router.replace to remove the query parameters from the URL.
            // This provides a cleaner user experience and prevents the message from reappearing on refresh.
            router.replace('/', { scroll: false });
        }
    }, [searchParams, router]); // Dependency array ensures this runs only when these values change.

    // --- CORE LOGIC FUNCTION ---
    // This function is called when the user clicks either the "Schedule" or "Delete" button.
    const startAuthProcess = async (action: 'create' | 'delete') => {
        // Set UI to loading state.
        setIsLoading(true);
        setStatus(null);

        // Prepare data by splitting the textarea content into an array of non-empty strings.
        const quotesArray = quotes.split('\n').filter(q => q.trim() !== '');
        
        // Client-side validation: prevent API call if creating with no quotes.
        if (action === 'create' && quotesArray.length === 0) {
            setStatus({ type: 'error', message: 'Please paste at least one quote to schedule.' });
            setIsLoading(false);
            return; // Exit function early.
        }

        // Make a POST request to our backend API route to start the OAuth flow.
        const response = await fetch('/api/auth-start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // Send the quotes and the intended action to the server.
            body: JSON.stringify({ quotes: quotesArray, action }),
        });

        // If the server responds successfully, it will send back a unique Google authorization URL.
        if (response.ok) {
            const { authUrl } = await response.json();
            // Redirect the user's browser to this URL to grant permission.
            window.location.href = authUrl;
        } else {
            // If the server fails, show an error message.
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
                    disabled={isLoading} // Disable input while processing.
                />
                <div className={styles.buttonGroup}>
                    <button onClick={() => startAuthProcess('create')} disabled={isLoading} className={styles.button}>
                        {isLoading ? 'Processing...' : 'Authorize & Schedule Quotes'}
                    </button>
                    <button onClick={() => startAuthProcess('delete')} disabled={isLoading} className={`${styles.button} ${styles.dangerButton}`}>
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