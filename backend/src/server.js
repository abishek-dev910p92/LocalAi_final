import http from 'http';
import https from 'https';
import fs from 'fs';
import { Server as SocketIOServer } from 'socket.io';
import { config } from './config/env.js';
import app from './app.js';

const server = (() => {
  if (config.sslKeyPath && config.sslCertPath) {
    const key = fs.readFileSync(config.sslKeyPath);
    const cert = fs.readFileSync(config.sslCertPath);
    return https.createServer({ key, cert }, app);
  }
  return http.createServer(app);
})();

const io = new SocketIOServer(server, {
  cors: {
    origin: config.frontendOrigins
  }
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.on('disconnect', () => {});
});

server.listen(config.port, () => {
  console.log(`LocalAI backend listening on port ${config.port}`);
});

server.requestTimeout = config.requestTimeoutMs;
server.headersTimeout = config.headersTimeoutMs;
