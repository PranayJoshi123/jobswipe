import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'JobSwipe — Find your dream job, one swipe at a time',
  description: 'Real openings matched to your skills. Swipe right to apply, left to skip.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="mesh-bg min-h-screen">{children}</body>
    </html>
  )
}
