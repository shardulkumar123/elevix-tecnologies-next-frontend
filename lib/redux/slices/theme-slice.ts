import { createSlice } from "@reduxjs/toolkit";

export type ThemeMode = "light" | "dark";

interface ThemeState {
  mode: ThemeMode;
}

const initialState: ThemeState = {
  mode: "dark", // Always dark
};

export const themeSlice = createSlice({
  name: "theme",
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.mode = "dark";
    },
    setTheme: (state) => {
      state.mode = "dark";
    },
    syncThemeFromStorage: (state) => {
      state.mode = "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("elevix_theme", "dark");
      }
    },
  },
});

export const { toggleTheme, setTheme, syncThemeFromStorage } = themeSlice.actions;
export default themeSlice.reducer;
