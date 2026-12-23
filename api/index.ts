import type { IncomingMessage, ServerResponse } from 'node:http';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { handleNeatEatRequest } = await import('../apps/neateat-peru/src/server.ts');
  await handleNeatEatRequest(req, res);
}
