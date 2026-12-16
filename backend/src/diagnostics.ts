import { AsyncLocalStorage } from "node:async_hooks";
import { performance } from "node:perf_hooks";
import type { NextFunction, Request, Response } from "express";
import type { Pool, PoolClient } from "pg";

const requestContext = new AsyncLocalStorage<string>();

export function requestTimingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const label = `${req.method} ${req.path}`;
  const startedAt = performance.now();

  requestContext.run(label, () => {
    res.once("finish", () => {
      console.info(`[http] ${label} status=${res.statusCode} duration_ms=${(performance.now() - startedAt).toFixed(1)}`);
    });
    next();
  });
}

function queryLabel(args: readonly unknown[]): string {
  const first = args[0];
  const sql = typeof first === "string"
    ? first
    : first && typeof first === "object" && "text" in first && typeof first.text === "string"
      ? first.text
      : "";
  const operation = sql.match(/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|BEGIN|COMMIT|ROLLBACK)\b/i)?.[1]?.toUpperCase() ?? "QUERY";
  const table = sql.match(/\b(?:FROM|JOIN|INTO|UPDATE|TABLE)\s+(?:IF\s+NOT\s+EXISTS\s+)?["`]?([a-z_][\w.]*)/i)?.[1];
  return table ? `${operation} ${table}` : operation;
}

export function instrumentPoolQueryTiming(pool: Pool): void {
  const instrumentedClients = new WeakSet<object>();
  pool.on("connect", (client: PoolClient) => {
    if (instrumentedClients.has(client)) return;
    instrumentedClients.add(client);

    const originalQuery = client.query.bind(client);
    client.query = ((...args: Parameters<PoolClient["query"]>) => {
      const label = queryLabel(args);
      const startedAt = performance.now();
      const callbackIndex = args.findIndex((arg, index) => index > 0 && typeof arg === "function");
      if (callbackIndex >= 0) {
        const callback = args[callbackIndex] as (...callbackArgs: unknown[]) => unknown;
        const callbackArgs = [...args];
        callbackArgs[callbackIndex] = (...values: unknown[]) => {
          logQuery(label, startedAt, Boolean(values[0]));
          return callback(...values);
        };
        return Reflect.apply(originalQuery, client, callbackArgs);
      }

      const result = Reflect.apply(originalQuery, client, args) as { then?: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => unknown } | undefined;
      if (result && typeof result.then === "function") {
        return result.then(
          (value) => {
            logQuery(label, startedAt, false);
            return value;
          },
          (error: unknown) => {
            logQuery(label, startedAt, true);
            throw error;
          },
        );
      }
      logQuery(label, startedAt, false);
      return result;
    }) as PoolClient["query"];
  });
}

function logQuery(label: string, startedAt: number, failed: boolean): void {
  const request = requestContext.getStore();
  const context = request ? ` request=${request}` : "";
  const result = failed ? " failed" : "";
  console.info(`[db] ${label} duration_ms=${(performance.now() - startedAt).toFixed(1)}${result}${context}`);
}
