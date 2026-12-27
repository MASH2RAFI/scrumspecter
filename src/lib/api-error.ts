// A failed API response; the status lets callers tell access errors from transient failures
export class ApiError extends Error {
    constructor(message: string, readonly status: number) {
        super(message);
        this.name = "ApiError";
    }
}

// The server's `{ error }` message from a failed reply, or `fallback` when it has none
// (a failed validation sends an object there, which is no message for a person)
export const errorMessage = async (response: Response, fallback: string) => {
    const error = ((await response.json().catch(() => null)) as { error?: unknown } | null)?.error;
    return typeof error === "string" ? error : fallback;
};

export const isClientError = (error: unknown) =>
    error instanceof ApiError && error.status >= 400 && error.status < 500;

// The resource is gone or the user can no longer see it
export const isAccessError = (error: unknown) =>
    error instanceof ApiError && [401, 403, 404].includes(error.status);
