import { createServer } from 'node:http';

const token = process.env.API_TOKEN;

createServer((req, res) => {
  if (req.headers.authorization !== `Bearer ${token}`) return res.writeHead(401).end();
  if (req.url === '/tickets') return res.end('[]');
  res.writeHead(404).end();
}).listen(3000);
