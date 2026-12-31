import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
export const THEME_KEY = "ge_theme_v2";
const ThemeContext = createContext({ theme: "dark", setTheme: () => {}, toggleTheme: () => {} });
const read = () => {try {return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";} catch {return "dark";}};
export function applyTheme(theme) {
  const root = document.documentElement;
  const isDark = theme !== "light";
  root.classList.toggle("dark", isDark);
  root.classList.toggle("light", !isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
  root.style.backgroundColor = isDark ? "#0E1218" : "#EFECE4";
  if (document.body) {document.body.style.backgroundColor = isDark ? "#0E1218" : "#EFECE4"; document.body.style.color = isDark ? "#ECEEF2" : "#14181F";}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isDark ? "#0E1218" : "#EFECE4");
}
export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(read);
  useEffect(() => {applyTheme(theme); try {localStorage.setItem(THEME_KEY, theme);} catch {}}, [theme]);
  const setTheme = useCallback((t) => setThemeState(t === "light" ? "light" : "dark"), []);
  const toggleTheme = useCallback(() => setThemeState((t) => (t === "dark" ? "light" : "dark")), []);
  return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
};
export const useTheme = () => useContext(ThemeContext);
