import "./globals.css";
import "./crm-system.css";
import "./learning-ui.css";
import "./study-planner.css";
import "./assessment-ui.css";
import "./intelligence-ui.css";
import "./reporting-ui.css";
import "./student-theme.css";
import "./mui-site.css";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import SiteMuiTheme from "@/components/SiteMuiTheme";
import { CurriculumProvider } from "@/components/CurriculumProvider";
import WorkspaceShell from "@/components/WorkspaceShell";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata = {
  title: "Junior Genius — Classes 1–10",
  description: "Learn, practise and grow with Junior Genius for Classes 1–10",
  applicationName: "Junior Genius",
  icons: { icon: "/junior-genius.svg" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f8fb",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppRouterCacheProvider options={{ enableCssLayer: true }}><AuthProvider><SiteMuiTheme><CurriculumProvider><WorkspaceShell>{children}</WorkspaceShell></CurriculumProvider></SiteMuiTheme></AuthProvider></AppRouterCacheProvider>
      </body>
    </html>
  );
}
