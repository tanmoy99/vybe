export const THEME_KEY = "vybe-theme";

/**
 * Runs in <head> before the page paints, so the saved theme (or the phone's setting on Auto)
 * is applied with no flash. Tiny and dependency-free on purpose.
 */
const BOOT = `(function(){try{var c=localStorage.getItem("${THEME_KEY}");var d=c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
