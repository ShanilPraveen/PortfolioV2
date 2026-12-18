import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Publications',
  description: 'Research publications by Shanil Praveen and his collaborators.',
  alternates: { canonical: '/publications' },
};

export default function PublicationsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
