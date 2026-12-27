import { createServer } from 'node:http';
import { Readable } from 'node:stream';

const upstreamOrigin = 'https://www.numbynopain.com';
const previewOrigin = 'http://127.0.0.1:8766';
const allowedRequestHeaders = new Set([
  'accept',
  'accept-language',
  'if-modified-since',
  'if-none-match',
  'next-router-prefetch',
  'next-router-state-tree',
  'next-url',
  'range',
  'rsc',
  'user-agent',
]);
const allowedResponseHeaders = [
  'accept-ranges',
  'cache-control',
  'content-range',
  'content-length',
  'content-type',
  'etag',
  'expires',
  'last-modified',
];

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Preview proxy is read-only.');
    return;
  }

  const target = new URL(request.url ?? '/', upstreamOrigin);
  if (target.origin !== upstreamOrigin) {
    response.writeHead(400);
    response.end('Invalid preview path.');
    return;
  }

  try {
    const requestHeaders = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      if (
        allowedRequestHeaders.has(name.toLowerCase()) &&
        typeof value === 'string'
      ) {
        requestHeaders.set(name, value);
      }
    }

    const upstreamResponse = await fetch(target, {
      method: request.method,
      headers: requestHeaders,
      redirect: 'manual',
    });

    const responseHeaders = {};
    for (const name of allowedResponseHeaders) {
      const value = upstreamResponse.headers.get(name);
      if (value) {
        responseHeaders[name] = value;
      }
    }

    const location = upstreamResponse.headers.get('location');
    if (location) {
      const redirectTarget = new URL(location, target);
      responseHeaders.location =
        redirectTarget.origin === upstreamOrigin
          ? `${previewOrigin}${redirectTarget.pathname}${redirectTarget.search}${redirectTarget.hash}`
          : location;
    }

    response.writeHead(upstreamResponse.status, responseHeaders);
    if (request.method === 'HEAD' || !upstreamResponse.body) {
      response.end();
      return;
    }

    Readable.fromWeb(upstreamResponse.body)
      .on('error', (error) => {
        console.error('Preview site response stream failed:', error);
        response.destroy(error);
      })
      .pipe(response);
  } catch (error) {
    console.error('Preview site request failed:', error);
    if (!response.headersSent) {
      response.writeHead(502);
      response.end('The No Pain site could not be reached.');
    } else {
      response.destroy(error);
    }
  }
});

server.listen(8766, '127.0.0.1', () => {
  console.info(`Read-only No Pain site preview: ${previewOrigin}`);
});
