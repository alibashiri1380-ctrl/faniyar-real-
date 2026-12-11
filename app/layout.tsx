import './globals.css';
import type { Metadata } from 'next';
export const metadata:Metadata={title:'فنیار | خدمات فنی و تعمیرات',description:'بازار آنلاین خدمات فنی و تعمیرات؛ شروع از اصفهان'};
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="fa" dir="rtl"><body>{children}</body></html>; }
