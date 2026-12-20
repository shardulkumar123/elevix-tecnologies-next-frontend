import { ERROR_MESSAGES } from "@/constants";
import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // 10 seconds timeout
});

export const apiClient = axiosInstance;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

function toUserFriendlyMessage(
  statusCode: number | undefined,
  rawMessage: string | undefined,
  requestUrl?: string
): string {
  const isLoginRequest = requestUrl?.includes("/auth/login");

  if (statusCode === 401) {
    return isLoginRequest ? ERROR_MESSAGES.invalidCredentials : ERROR_MESSAGES.unauthorized;
  }
  if (statusCode === 403) {
    return ERROR_MESSAGES.forbidden;
  }
  if (statusCode === 404) {
    return ERROR_MESSAGES.notFound;
  }
  if (statusCode === 413) {
    return ERROR_MESSAGES.payloadTooLarge;
  }
  if (statusCode === 429) {
    return ERROR_MESSAGES.rateLimited;
  }
  if (statusCode && statusCode >= 500) {
    return ERROR_MESSAGES.server;
  }

  if (rawMessage) {
    const lower = rawMessage.toLowerCase();
    if (lower.includes("throttler") || lower.includes("too many requests")) {
      return ERROR_MESSAGES.rateLimited;
    }
    if (lower.includes("internal server error")) {
      return ERROR_MESSAGES.server;
    }
    if (lower.includes("timeout")) {
      return ERROR_MESSAGES.timeout;
    }
    if (lower.startsWith("request failed with status code")) {
      return ERROR_MESSAGES.generic;
    }
    return rawMessage;
  }

  return ERROR_MESSAGES.generic;
}

// Response Interceptor: handle token refresh & standard user-friendly error handling
apiClient.interceptors.response.use(
  (response) => response.data,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login") &&
      !originalRequest.url?.includes("/auth/refresh")
    ) {
      originalRequest._retry = true;
      try {
        await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true, timeout: 10000 }
        );
        return apiClient(originalRequest);
      } catch {
        // Refresh failed; fall through to standard 401 error
      }
    }

    let message: string = ERROR_MESSAGES.generic;
    let validationDetails: string[] | undefined = undefined;

    if (error.response) {
      const data = error.response.data as { message?: string | string[] } | undefined;
      let rawMessage: string | undefined;

      if (data?.message) {
        if (Array.isArray(data.message)) {
          validationDetails = data.message;
          rawMessage = data.message.join(". ");
        } else {
          rawMessage = data.message;
        }
      }

      message = toUserFriendlyMessage(
        error.response.status,
        rawMessage,
        originalRequest?.url
      );
    } else if (error.code === "ECONNABORTED" || error.message?.toLowerCase().includes("timeout")) {
      message = ERROR_MESSAGES.timeout;
    } else if (error.request) {
      message = ERROR_MESSAGES.network;
    }

    return Promise.reject({
      message,
      statusCode: error.response?.status,
      error: error.code || "API_ERROR",
      validationDetails,
    });
  }
);
