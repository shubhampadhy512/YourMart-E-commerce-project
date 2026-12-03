const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = (
    configuredApiBaseUrl === undefined
        ? import.meta.env.DEV ? "http://localhost:8000" : ""
        : configuredApiBaseUrl
).replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(message, status) {
        super(message);
        this.name = "ApiError";
        this.status = status;
    }
}

export async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        credentials: "include",
        ...options,
    });

    let result;
    try {
        result = await response.json();
    } catch {
        throw new ApiError("The server returned an unreadable response.", response.status);
    }

    if (!response.ok) {
        throw new ApiError(
            result.message || `The request failed (${response.status}).`,
            response.status
        );
    }

    return result;
}
