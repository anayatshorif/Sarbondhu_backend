
import serverless from 'serverless-http';
import mongoose from 'mongoose';

import app from './src/app.js';
import { connectDatabase } from './src/config/database.js';

// Create the Express adapter once per warm function container.
const expressHandler = serverless(app, {
  provider: 'aws'
});

// Reuse the MongoDB connection between executions.
let databasePromise;

async function ensureDatabaseConnection() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!databasePromise) {
    databasePromise = connectDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }

  await databasePromise;
}

export default async ({ req, log, error }) => {
  try {
    // Connect to MongoDB before handling the API request.
    await ensureDatabaseConnection();

    const rawRequest = req.raw;
    const requestUrl = new URL(rawRequest.url);

    // Convert Appwrite's Fetch Request into an API Gateway v2 event.
    const hasBody = !['GET', 'HEAD'].includes(rawRequest.method);

    const body = hasBody
      ? Buffer.from(await rawRequest.arrayBuffer()).toString('base64')
      : undefined;

    const event = {
      version: '2.0',
      routeKey: '$default',
      rawPath: requestUrl.pathname,
      rawQueryString: requestUrl.search.slice(1),
      headers: Object.fromEntries(rawRequest.headers.entries()),
      requestContext: {
        http: {
          method: rawRequest.method,
          path: requestUrl.pathname,
          protocol: requestUrl.protocol.replace(':', ''),
          sourceIp: '127.0.0.1',
          userAgent: rawRequest.headers.get('user-agent') || ''
        }
      },
      isBase64Encoded: true,
      body
    };

    const result = await expressHandler(event, {});

    // Convert the Express response into a native Fetch Response.
    const responseHeaders = new Headers(result.headers || {});

    if (result.cookies) {
      for (const cookie of result.cookies) {
        responseHeaders.append('set-cookie', cookie);
      }
    }

    let responseBody = null;

    if (result.body && ![204, 304].includes(result.statusCode)) {
      responseBody = result.isBase64Encoded
        ? Buffer.from(result.body, 'base64')
        : result.body;
    }

    log(`SarBondhu API: ${req.method} ${req.path} - ${result.statusCode}`);

    return new Response(responseBody, {
      status: result.statusCode || 200,
      headers: responseHeaders
    });

  } catch (err) {
    error(`SarBondhu function error: ${err.stack || err.message}`);

    return new Response(
      JSON.stringify({
        success: false,
        message: 'Internal server error',
        errors: []
      }),
      {
        status: mongoose.connection.readyState === 0 ? 503 : 500,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
  }
};
