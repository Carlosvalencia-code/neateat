import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleVercelRequest } from '../apps/neateat-peru/src/vercelHandler.ts';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await handleVercelRequest(req, res);
}
