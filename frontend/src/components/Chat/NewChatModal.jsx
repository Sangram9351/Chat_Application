import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../../context/AuthContext'
import { FiX, FiMessageSquare } from 'react-icons/fi'
import { useSocket } from '../../context/SocketContext'

const NewChatModal = ({ onClose, onStartChat }) => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const { user } = useAuth()
  const { isUserOnline } = useSocket()

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get('/auth/users')
      setUsers(data)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    } finally {
      setLoading(false)
    }
  }

  const startChat = async (userId) => {
    try {
      const { data } = await axios.post('/chat', { userId })
      onStartChat(data)
      onClose()
    } catch (error) {
      console.error('Failed to start chat:', error)
    }
  }

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>New Chat</h3>
          <button onClick={onClose} className="icon-btn">
            <FiX />
          </button>
        </div>

        <div className="modal-search">
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="modal-content">
          {loading ? (
            <div className="loading-state">
              <div className="spinner small"></div>
              <p>Loading users...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="empty-state">
              <p>No users found</p>
            </div>
          ) : (
            filteredUsers.map(u => (
              <div 
                key={u._id} 
                className="user-item"
                onClick={() => startChat(u._id)}
              >
                <div className={`user-avatar ${isUserOnline(u._id) ? 'online' : ''}`}>
                  {u.username.charAt(0).toUpperCase()}
                  {isUserOnline(u._id) && <span className="online-indicator"></span>}
                </div>
                <div className="user-info">
                  <h4>{u.username}</h4>
                  <p>{u.bio || 'No bio'}</p>
                </div>
                <FiMessageSquare className="chat-icon" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default NewChatModal
