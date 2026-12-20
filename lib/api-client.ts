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

// Response Interceptor: handle token refresh & standard error handling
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
      if (data?.message) {
        if (Array.isArray(data.message)) {
          validationDetails = data.message;
          message = data.message.join(". ");
        } else {
          message = data.message;
        }
      } else {
        message = error.message;
      }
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
