export const metadata = {
  title: 'SaaS Notes (Multi-tenant)',
  description: 'Multi-tenant Notes App'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial', margin: 0 }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '1.5rem' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
