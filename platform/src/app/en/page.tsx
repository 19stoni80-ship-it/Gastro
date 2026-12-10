import SitePage from '@/components/site/SitePage';
import { siteMetadata } from '@/lib/site-meta';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => siteMetadata('en');

export default function HomeEn() {
  return <SitePage lang="en" />;
}
