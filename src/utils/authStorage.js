export const AUTH_KEY = "guesthouse_auth";
export const getStoredUser = () => {
    try {
        const raw = localStorage.getItem(AUTH_KEY);
        return raw ? JSON.parse(raw) : null;
    }
    catch {
        return null;
    }
};
