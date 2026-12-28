import { getClaims } from '../../../lib/content.ts';
import { serveSource, sourcePaths } from '../../../lib/source.ts';

export const getStaticPaths = async () => sourcePaths(await getClaims());
export const GET = serveSource;
