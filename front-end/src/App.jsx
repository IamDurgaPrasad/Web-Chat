import React, { useState } from "react";
import ChatContainer from "./components/ChatContainer";
import UserLogin from "./components/UserLogin";

function App() {
  const [user, setUser] = useState(localStorage.getItem('user') || "");
  const [room, setRoom] = useState(localStorage.getItem('room') || "");

  return (
    <div className="App">
      {(!user || !room) ? (
        <UserLogin setUser={setUser} setRoom={setRoom} />
      ) : (
        <ChatContainer user={user} room={room} />
      )}
    </div>
  );
}

export default App;