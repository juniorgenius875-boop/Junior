import "./globals.css";
import "./crm-system.css";
import "./learning-ui.css";
import "./study-planner.css";
import "./assessment-ui.css";
import "./intelligence-ui.css";
import "./reporting-ui.css";
import "./student-theme.css";
import { CurriculumProvider } from "@/components/CurriculumProvider";
import WorkspaceShell from "@/components/WorkspaceShell";
import { AuthProvider } from "@/components/AuthProvider";

export const metadata = {
  title: "BoardTrack — Classes 1–10",
  description: "Study and performance tracker for Classes 1–10",
  applicationName: "BoardTrack",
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
        <AuthProvider><CurriculumProvider><WorkspaceShell>{children}</WorkspaceShell></CurriculumProvider></AuthProvider>
      </body>
    </html>
  );
}
