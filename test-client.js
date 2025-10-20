const { io } = require('socket.io-client');

const url = process.env.URL || 'http://localhost:3000/app';
const socket = io(url, {
  transports: ['websocket'],
  extraHeaders: {
    Authorization: 'Bearer user:sebastian',
  },
  reconnectionDelayMax: 10000,
  // auth: { token: 'MI_TOKEN' },
  // query: { ref: 'tester' },
});

socket.on('connect', () => {
  console.log('connected', socket.id);

  socket.on('user.joined', (msg) => {
    console.log('join: ', msg);
  });

  // emit con ack
  // socket.emit('client.ping', { hello: 'world' }, (ack) => {
  //   console.log('ack callback:', ack);
  // });

  // emit sin ack (espera server.pong event)
  setTimeout(() => {
    socket.emit('join', { hello: 'desde test' });
  }, 500);
});

socket.on('connect_error', (err) => {
  console.error('connect_error', err.message);
});

socket.on('disconnect', (reason) => {
  console.log('disconnected', reason);
});
