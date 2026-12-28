import { getAllEssays } from '../../../../lib/content.ts';
import { serveSource, sourcePaths } from '../../../../lib/source.ts';

export const getStaticPaths = async () => sourcePaths(await getAllEssays());
export const GET = serveSource;
