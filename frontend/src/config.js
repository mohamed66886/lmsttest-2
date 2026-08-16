export let baseURL = process.env.REACT_APP_API_URL || (process.env.NODE_ENV === "production" ? (typeof window !== "undefined" ? window.location.origin : "") : "http://localhost:8080");

export const dateOptions = { weekday: "long", year: "numeric", month: "short", day: "numeric" };

export const config = {
    baseURL,
    dateOptions,
};
export default config;
