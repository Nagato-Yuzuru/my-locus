import { getEssays } from '../../../lib/content.ts';
import { serveSource, sourcePaths } from '../../../lib/source.ts';

export const getStaticPaths = async () => sourcePaths(await getEssays());
export const GET = serveSource;
