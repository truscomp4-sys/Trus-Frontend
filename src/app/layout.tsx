import type { Metadata } from 'next'
import Script from 'next/script'
import { Providers } from './providers'
import SchemaRenderer from '@/components/seo/SchemaRenderer'
import '../index.css'

export const metadata: Metadata = {
  title: 'TrusComp | End-to-End Labour Law & Statutory Compliance',
  description: 'Technology-driven labour law and statutory compliance management with structured monitoring and expert support for businesses across India.',
  keywords: 'labour law compliance, PF compliance, ESIC compliance, payroll services, HR compliance, statutory compliance India',
  robots: 'index, follow',
  openGraph: {
    title: 'TrusComp | End-to-End Labour Law & Statutory Compliance',
    description: 'Technology-driven labour law and statutory compliance management with structured monitoring and expert support for businesses across India.',
    url: 'https://www.truscomp.com',
    siteName: 'TrusComp',
    images: [{ url: 'https://www.truscomp.com/og-image.jpg' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrusComp | End-to-End Labour Law & Statutory Compliance',
    description: 'Technology-driven labour law and statutory compliance management with structured monitoring and expert support for businesses across India.',
    images: ['https://www.truscomp.com/og-image.jpg'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <Script
          id="gtm-head"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-NNSM2VBT');`,
          }}
        />
      </head>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-NNSM2VBT"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <SchemaRenderer />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
