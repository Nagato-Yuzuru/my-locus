import { getAllClaims } from '../../../../lib/content.ts';
import { serveSource, sourcePaths } from '../../../../lib/source.ts';

export const getStaticPaths = async () => sourcePaths(await getAllClaims());
export const GET = serveSource;
