import type { Metadata } from "next";
import { DashboardNav } from "@/components/dashboard-nav";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Personal OS Dashboard",
  description: "本地仪表盘（不部署）",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" data-astryx-theme="neutral" suppressHydrationWarning>
      <head>
        {/* Resolve the scheme before first paint so dark mode never flashes. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('os-theme');var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);r.dataset.theme=d?'dark':'light'}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen">
        <Providers>
          <a className="skip-link" href="#main-content">Skip to content</a>
          <div className="os-shell">
            <DashboardNav />
            <div className="os-content">{children}</div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
