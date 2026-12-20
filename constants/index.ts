/**
 * Global application constants.
 */

export const APP_CONFIG = {
  name: "Elevix Technologies",
  description: "High-performance software and AI solutions.",
  baseUrl: typeof window !== "undefined" ? window.location.origin : "http://localhost:3000",
} as const;

export const API_ROUTES = {
  auth: {
    login: "/auth/login",
    signup: "/auth/signup",
    logout: "/auth/logout",
    me: "/auth/me",
  },
  users: {
    profile: "/users/profile",
  },
} as const;

export const LOCAL_STORAGE_KEYS = {
  token: "elevix_auth_token",
  theme: "elevix_theme",
} as const;

export const ERROR_MESSAGES = {
  generic: "Something went wrong. Please try again later.",
  network: "Unable to connect. Please check your internet connection and try again.",
  timeout: "The request took too long. Please try again.",
  unauthorized: "Your session has expired. Please sign in again.",
  invalidCredentials: "Invalid email or password. Please check your credentials and try again.",
  forbidden: "You do not have permission to perform this action.",
  notFound: "The requested item could not be found.",
  rateLimited: "Too many attempts. Please wait a moment and try again.",
  payloadTooLarge: "The submitted data is too large. Please reduce the size and try again.",
  server: "We are experiencing a temporary server issue. Please try again shortly.",
} as const;
