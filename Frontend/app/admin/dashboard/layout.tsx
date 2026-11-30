import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin Dashboard | BabyGlow',
  robots: 'noindex, nofollow',
};

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
