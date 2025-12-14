import React, { useEffect, useState } from "react";
import ChatLists from "./ChatLists";
import InputText from "./InputText";
import UserLogin from "./UserLogin";
import socketIOClient from "socket.io-client";

const socketio = socketIOClient("http://localhost:3002");

const ChatContainer = ({ user, room }) => {
  const [chats, setChats] = useState([]);
  const [members, setMembers] = useState([]); // ✅ track members in the room

  useEffect(() => {
    if (room && user) {
      const password = localStorage.getItem("roomPassword");

      // ✅ send username also when joining
      socketio.emit("joinRoom", { room, password, username: user });
    }

    // get old chats
    socketio.on("chat", (chats) => {
      setChats(chats);
    });

    socketio.on("message", (msg) => {
      setChats((prevChats) => [...prevChats, msg]);
    });

    // ✅ get members list from server
    socketio.on("roomUsers", (users) => {
      setMembers(users);
    });

    return () => {
      socketio.off("chat");
      socketio.off("message");
      socketio.off("roomUsers");
    };
  }, [room, user]);

  const addMessage = (chat) => {
    const newChat = {
      username: user,
      message: chat,
      avatar: localStorage.getItem("avatar"),
      timestamp: new Date(),
    };
    socketio.emit("newMessage", newChat);
  };

  const Logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("avatar");
    localStorage.removeItem("room");
    localStorage.removeItem("roomPassword");
    window.location.reload();
  };

  return (
    <div>
      {user ? (
        <div className="home">
          <div className="chats_header">
            <div>
              <h4>Username: {user}</h4>
              <h4>Room: {room}</h4>
            </div>
            <p className="chats_logout" onClick={Logout}>
              <strong>Logout</strong>
            </p>
          </div>

          {/* ✅ show members list */}
          <div className="members_list">
            <h4>Members in Room:</h4>
            <ul>
              {members.map((m, idx) => (
                <li key={idx}>{m}</li>
              ))}
            </ul>
          </div>

          <ChatLists chats={chats} />
          <InputText addMessage={addMessage} />
        </div>
      ) : (
        <UserLogin setUser={() => {}} setRoom={() => {}} />
      )}
    </div>
  );
};

export default ChatContainer;
