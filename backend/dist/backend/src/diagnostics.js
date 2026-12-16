"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestTimingMiddleware = requestTimingMiddleware;
exports.instrumentPoolQueryTiming = instrumentPoolQueryTiming;
const node_async_hooks_1 = require("node:async_hooks");
const node_perf_hooks_1 = require("node:perf_hooks");
const requestContext = new node_async_hooks_1.AsyncLocalStorage();
function requestTimingMiddleware(req, res, next) {
    const label = `${req.method} ${req.path}`;
    const startedAt = node_perf_hooks_1.performance.now();
    requestContext.run(label, () => {
        res.once("finish", () => {
            console.info(`[http] ${label} status=${res.statusCode} duration_ms=${(node_perf_hooks_1.performance.now() - startedAt).toFixed(1)}`);
        });
        next();
    });
}
function queryLabel(args) {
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
function instrumentPoolQueryTiming(pool) {
    const instrumentedClients = new WeakSet();
    pool.on("connect", (client) => {
        if (instrumentedClients.has(client))
            return;
        instrumentedClients.add(client);
        const originalQuery = client.query.bind(client);
        client.query = ((...args) => {
            const label = queryLabel(args);
            const startedAt = node_perf_hooks_1.performance.now();
            const callbackIndex = args.findIndex((arg, index) => index > 0 && typeof arg === "function");
            if (callbackIndex >= 0) {
                const callback = args[callbackIndex];
                const callbackArgs = [...args];
                callbackArgs[callbackIndex] = (...values) => {
                    logQuery(label, startedAt, Boolean(values[0]));
                    return callback(...values);
                };
                return Reflect.apply(originalQuery, client, callbackArgs);
            }
            const result = Reflect.apply(originalQuery, client, args);
            if (result && typeof result.then === "function") {
                return result.then((value) => {
                    logQuery(label, startedAt, false);
                    return value;
                }, (error) => {
                    logQuery(label, startedAt, true);
                    throw error;
                });
            }
            logQuery(label, startedAt, false);
            return result;
        });
    });
}
function logQuery(label, startedAt, failed) {
    const request = requestContext.getStore();
    const context = request ? ` request=${request}` : "";
    const result = failed ? " failed" : "";
    console.info(`[db] ${label} duration_ms=${(node_perf_hooks_1.performance.now() - startedAt).toFixed(1)}${result}${context}`);
}
