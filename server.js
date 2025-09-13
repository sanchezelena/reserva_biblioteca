const http = require('http');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const PORT = 3000;

function readJSONFile(filename) {
  try {
    const data = fs.readFileSync(filename);
    return JSON.parse(data);
  } catch (err) {
    return [];
  }
}

function writeJSONFile(filename, data) {
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
}

const server = http.createServer((req, res) => {
  const { method, url } = req;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (method === 'GET' && url === '/rooms') {
    const rooms = readJSONFile('rooms.json');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(rooms));
    return;
  }

  if (method === 'GET' && url === '/reservations') {
    const reservations = readJSONFile('reservations.json');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(reservations));
    return;
  }

if (method === 'POST' && url === '/reservations') {
  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', () => {
    const { roomId, time, username, people } = JSON.parse(body);

    if (!roomId || !time || !username || !people) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'Faltan datos obligatorios (roomId, time, username, people)' }));
      return;
    }

    const rooms = readJSONFile('rooms.json');
    const reservations = readJSONFile('reservations.json');

    const room = rooms.find(r => r.id === roomId);
    if (!room) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'Sala no encontrada' }));
      return;
    }

    if (people > room.capacity) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: `La sala solo permite hasta ${room.capacity} personas` }));
      return;
    }

    const overlapping = reservations.find(
      r => r.roomId === roomId && r.time === time
    );
    if (overlapping) {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'Esa sala ya está reservada en esa franja horaria' }));
      return;
    }

    const newReservation = {
      id: uuidv4(),
      roomId: room.id,
      roomName: room.name,
      time,
      username,
      people
    };

    reservations.push(newReservation);
    writeJSONFile('reservations.json', reservations);

    res.writeHead(201, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(newReservation));
  });
  return;
}

  if (method === 'DELETE' && url.startsWith('/reservations/')) {
    const id = url.split('/')[2];
    let reservations = readJSONFile('reservations.json');

    const exists = reservations.find(r => r.id === id);
    if (!exists) {
      res.writeHead(404);
      res.end(JSON.stringify({ error: 'Reserva no encontrada' }));
      return;
    }

    reservations = reservations.filter(r => r.id !== id);
    writeJSONFile('reservations.json', reservations);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Reserva cancelada con éxito' }));
    return;
  }

  res.writeHead(404);
  res.end('Ruta no encontrada');
});

server.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
