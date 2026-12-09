import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 4173);
const DATA_DIR = path.join(__dirname, 'data');
const BILLS_FILE = path.join(DATA_DIR, 'bills.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BILLS_FILE)) {
    fs.writeFileSync(BILLS_FILE, '[]', 'utf-8');
  }
}

function readBills() {
  ensureDataFile();
  try {
    return JSON.parse(fs.readFileSync(BILLS_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function writeBills(bills) {
  ensureDataFile();
  fs.writeFileSync(BILLS_FILE, JSON.stringify(bills, null, 2), 'utf-8');
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Backend API Routes
  if (urlPath === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, app: 'BijliHisab', team: 'TeamZero9' });
  }

  if (urlPath === '/api/bills' && req.method === 'GET') {
    return sendJson(res, 200, { bills: readBills() });
  }

  if (urlPath === '/api/bills' && req.method === 'POST') {
    try {
      const payload = await readBody(req);
      const bills = readBills();
      bills.unshift({ ...payload, createdAt: new Date().toISOString() });
      writeBills(bills);
      return sendJson(res, 201, { ok: true, bills });
    } catch {
      return sendJson(res, 400, { ok: false, error: 'Invalid JSON body' });
    }
  }

  if (urlPath.startsWith('/api/bills/') && req.method === 'DELETE') {
    const id = decodeURIComponent(urlPath.slice('/api/bills/'.length));
    const bills = readBills().filter((b) => b.id !== id);
    writeBills(bills);
    return sendJson(res, 200, { ok: true, bills });
  }

  // Serve Frontend Static Files
  const safePath = path.normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(__dirname, safePath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`BijliHisab running at http://localhost:${PORT}`);
});
