import fs from 'fs';
import path from 'path';

import { CacheService } from '../services';

interface RequestRecord {
  method: string;
  route: string;
  status: number;
  durationMs: number;
  timestamp: number;
}

class MetricsRegistry {
  private _startTime: number = Date.now();
  private _requestsTotal = 0;
  private _requestsPerMethod: Record<string, number> = {};
  private _requestsPerStatus: Record<string, number> = {};
  private _requestsInFlight = 0;
  private _errorsTotal = 0;
  private _recent: RequestRecord[] = [];
  private _recentLimit = 100; // keep last 100

  incrementInFlight() { this._requestsInFlight++; }
  decrementInFlight() { if (this._requestsInFlight > 0) this._requestsInFlight--; }

  recordRequest(method: string, route: string | undefined, status: number, durationMs: number) {
    this._requestsTotal++;
    this._requestsPerMethod[method] = (this._requestsPerMethod[method] || 0) + 1;
    this._requestsPerStatus[status] = (this._requestsPerStatus[status] || 0) + 1;
    if (status >= 500) this._errorsTotal++;
    this._recent.push({ method, route: route || 'unknown', status, durationMs, timestamp: Date.now() });
    if (this._recent.length > this._recentLimit) this._recent.shift();
  }

  snapshot() {
    const uptimeSec = process.uptime();
    const mem = process.memoryUsage();
    let version = '0.0.0';
    try {
      const pkgPath = path.join(process.cwd(), 'package.json');
      if (fs.existsSync(pkgPath)) {
        const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
        version = pkg.version || version;
      }
    } catch {
      // Intentionally ignore errors reading package.json for metrics
    }
    const cacheStats = CacheService.getStats();
    return {
      service: 'ecommerce-api',
      version,
      node: process.version,
      env: process.env.NODE_ENV || 'development',
      uptimeSec,
      startedAt: new Date(this._startTime).toISOString(),
      memory: {
        rss: mem.rss,
        heapTotal: mem.heapTotal,
        heapUsed: mem.heapUsed,
        external: mem.external
      },
      requests: {
        total: this._requestsTotal,
        inFlight: this._requestsInFlight,
        perMethod: this._requestsPerMethod,
        perStatus: this._requestsPerStatus,
        errors: this._errorsTotal
      },
      cache: cacheStats,
      recent: this._recent.slice(-10) // last 10 for quick glance
    };
  }

  toPrometheus() {
    const s = this.snapshot();
    const lines: string[] = [];
    const push = (k: string, v: number | string) => lines.push(`${k} ${v}`);
    push('service_uptime_seconds', s.uptimeSec);
    push('service_requests_total', s.requests.total);
    push('service_requests_in_flight', s.requests.inFlight);
    push('service_requests_errors_total', s.requests.errors);
    for (const [method, count] of Object.entries(s.requests.perMethod)) {
      lines.push(`service_requests_method_total{method="${method}"} ${count}`);
    }
    for (const [status, count] of Object.entries(s.requests.perStatus)) {
      lines.push(`service_requests_status_total{status="${status}"} ${count}`);
    }
    if (s.cache) {
      if (typeof s.cache.keys === 'number') push('cache_keys', s.cache.keys);
      // NodeCache stats are inside cache.stats (see CacheService.getStats)
      const stats: any = (s.cache as any).stats;
      if (stats) {
        if (typeof stats.hits === 'number') push('cache_hits_total', stats.hits);
        if (typeof stats.misses === 'number') push('cache_misses_total', stats.misses);
      }
    }
    return lines.join('\n');
  }
}

export const metrics = new MetricsRegistry();

// Express middleware
export function metricsMiddleware(req: any, res: any, next: any) {
  const start = Date.now();
  metrics.incrementInFlight();
  res.on('finish', () => {
    const duration = Date.now() - start;
    metrics.decrementInFlight();
    metrics.recordRequest(req.method, req.route?.path || req.path, res.statusCode, duration);
  });
  next();
}

// Helper to attach /metrics endpoint (text/plain) in app.ts if desired
export function registerPrometheusRoute(app: any, path = '/metrics') {
  app.get(path, (req: any, res: any) => {
    res.set('Content-Type', 'text/plain; version=0.0.4');
    res.send(metrics.toPrometheus());
  });
}
