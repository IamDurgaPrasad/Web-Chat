import React, { useState } from 'react'
import { FaReact } from 'react-icons/fa6'
import '../style.css'
import _ from 'lodash'

const UserLogin = ({ setUser, setRoom }) => {
const [userName, setUserName] = useState('')
const [roomName, setRoomName] = useState('')
const [password, setPassword] = useState('')
const [error, setError] = useState('')

  const saveUserSession = (name, room, pwd) => {
    localStorage.setItem('user', name)
    localStorage.setItem('room', room)
    localStorage.setItem('roomPassword', pwd)   
    localStorage.setItem(
      'avatar',
      `https://picsum.photos/id/${_.random(1, 1000)}/200/300`
    )
    setUser(name)
    setRoom(room)
  }

  const handleUser = async () => {
    if (!userName || !roomName || !password) {
      setError('Please fill all fields.')
      return
    }

    try {
      const res = await fetch('http://localhost:3002/api/rooms/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName, password })
      })
      const data = await res.json()

      if (!data.success) {
        setError(data.error || 'Failed to join room.')
        return
      }

      saveUserSession(userName, roomName, password)
    } catch (err) {
      setError('Server error.')
    }
  }

  const handleCreateRoom = async () => {
    if (!userName || !roomName || !password) {
      setError('Please fill all fields.')
      return
    }

    try {
      const res = await fetch('http://localhost:3002/api/rooms/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName, password })
      })
      const data = await res.json()

      if (!data.success) {
        setError(data.error || 'Failed to create room.')
        return
      }

      // After creating, save session
      saveUserSession(userName, roomName, password)
    } catch (err) {
      setError('Server error.')
    }
  }

  return (
    <div className='login_container'>
      <div className='login_title'>
        <FaReact className='login_icon' />
        <h1>Chat App</h1>
      </div>
      <div className='login_form'>
        <input
          type='text'
          placeholder='Enter a Unique Name'
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
        />
        <input
          type='text'
          placeholder='Enter Room Name'
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
        />
        <input
          type='password'
          placeholder='Enter Room Password'
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button onClick={handleUser}>Join Room</button>
        <button onClick={handleCreateRoom}>Create Room</button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </div>
    </div>
  )
}

export default UserLogin
