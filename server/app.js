const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const Connection = require('./db.js');
const mongoose = require("mongoose");
const Chat = require('./models/Chat.js');
const Room = require('./models/Room.js');
const bcrypt = require('bcrypt');
const cors = require('cors');

const app = express();
app.use(express.json());

// CORS setup
app.use(cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
}));

Connection();

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

const roomUsers = {}; // Track users in each room

// --- Helper: broadcast members ---
function broadcastRoomUsers(room) {
    const users = Array.from(roomUsers[room] || []);
    const userList = users
        .map(id => io.sockets.sockets.get(id)?.data?.username)
        .filter(Boolean);

    io.to(room).emit("roomUsers", userList);
}

// --- Create a new room ---
app.post('/api/rooms/create', async (req, res) => {
    const { name, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const room = new Room({ name, password: hashedPassword });
        await room.save();
        res.json({ success: true, room: room.name });
    } catch (err) {
        res.status(400).json({ error: 'Room already exists or invalid data.' });
    }
});

// --- Join a room (verify password first via API) ---
app.post('/api/rooms/join', async (req, res) => {
    const { name, password } = req.body;
    try {
        const room = await Room.findOne({ name });
        if (!room) return res.status(404).json({ error: 'Room not found.' });

        const match = await bcrypt.compare(password, room.password);
        if (!match) return res.status(401).json({ error: 'Incorrect password.' });

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Server error.' });
    }
});

// --- Socket.io logic ---
io.on("connection", (socket) => {
    console.log("connected:", socket.id);

    // Join room
    socket.on('joinRoom', async ({ room, password, username }) => {
        try {
            const foundRoom = await Room.findOne({ name: room });
            if (!foundRoom) {
                socket.emit('joinError', 'Room not found.');
                return;
            }
            const match = await bcrypt.compare(password, foundRoom.password);
            if (!match) {
                socket.emit('joinError', 'Incorrect password.');
                return;
            }

            // save room + username on socket
            socket.data.room = room;
            socket.data.username = username;

            if (!roomUsers[room]) roomUsers[room] = new Set();
            roomUsers[room].add(socket.id);

            socket.join(room);

            // Notify others
            socket.to(room).emit('message', {
                username: 'System',
                message: `${username} has joined the room.`,
                avatar: '',
                room,
                timestamp: new Date()
            });

            // Send chat history
            const messages = await Chat.find({ room }).sort({ timestamp: 1 }).exec();
            socket.emit('chat', messages);

            // Update members
            broadcastRoomUsers(room);

        } catch (err) {
            console.log(err);
            socket.emit('joinError', 'Server error.');
        }
    });

    // Handle new message
    socket.on("newMessage", async (msg) => {
        try {
            const room = socket.data.room;
            const username = socket.data.username;
            if (!room || !username) return;

            const newMessage = new Chat({
                username,
                message: msg.message,
                avatar: msg.avatar,
                room,
                timestamp: new Date()
            });
            await newMessage.save();

            io.to(room).emit("message", newMessage); // ✅ all users get it
        } catch (err) {
            console.log(err);
        }
    });

    // Handle disconnect
    socket.on("disconnecting", async () => {
        const room = socket.data.room;
        const username = socket.data.username;

        if (room && roomUsers[room]) {
            roomUsers[room].delete(socket.id);

            if (roomUsers[room].size === 0) {
                try {
                    await Room.deleteOne({ name: room });
                    await Chat.deleteMany({ room });
                } catch (err) {
                    console.error("Error cleaning up room:", err);
                }
                delete roomUsers[room];
            }

            // Notify others
            socket.to(room).emit('message', {
                username: 'System',
                message: `${username || 'A user'} has left the room.`,
                avatar: '',
                room,
                timestamp: new Date()
            });

            // Update members
            broadcastRoomUsers(room);
        }
    });

    socket.on("disconnect", () => {
        console.log("disconnect:", socket.id);
    });
});

server.listen(3002, () => {
    console.log("running on 3002 port");
});
