import SitePage from '@/components/site/SitePage';
import { siteMetadata } from '@/lib/site-meta';

export const dynamic = 'force-dynamic';
export const generateMetadata = () => siteMetadata('de');

export default function Home() {
  return <SitePage lang="de" />;
}
