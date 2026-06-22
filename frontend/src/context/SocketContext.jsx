import React, { createContext, useState, useContext, useEffect, useRef } from 'react'
import { io } from 'socket.io-client'
import { useAuth } from './AuthContext'

const SocketContext = createContext()

export const useSocket = () => {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider')
  }
  return context
}

const SOCKET_URL = 'http://localhost:5000'

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [activeUsers, setActiveUsers] = useState([])
  const socketRef = useRef(null)
  const { user } = useAuth()

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('token')
      
      const newSocket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10
      })

      newSocket.on('connect', () => {
        console.log('Socket connected')
        setConnected(true)
      })

      newSocket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason)
        setConnected(false)
      })

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error.message)
      })

      // Track active users
      newSocket.on('users:active', (users) => {
        setActiveUsers(users)
      })

      newSocket.on('user:status', ({ userId, status }) => {
        setActiveUsers(prev => {
          if (status === 'online' && !prev.includes(userId)) {
            return [...prev, userId]
          } else if (status === 'offline') {
            return prev.filter(id => id !== userId)
          }
          return prev
        })
      })

      socketRef.current = newSocket
      setSocket(newSocket)

      return () => {
        newSocket.disconnect()
        socketRef.current = null
        setSocket(null)
      }
    } else {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setSocket(null)
        setConnected(false)
        setActiveUsers([])
      }
    }
  }, [user])

  // Helper functions
  const joinChat = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('chat:join', { chatId })
    }
  }

  const leaveChat = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('chat:leave', { chatId })
    }
  }

  const sendMessage = (chatId, content, type = 'text') => {
    if (socketRef.current) {
      socketRef.current.emit('message:send', { chatId, content, type })
    }
  }

  const editMessage = (messageId, content) => {
    if (socketRef.current) {
      socketRef.current.emit('message:edit', { messageId, content })
    }
  }

  const deleteMessage = (messageId) => {
    if (socketRef.current) {
      socketRef.current.emit('message:delete', { messageId })
    }
  }

  const markAsRead = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('message:read', { chatId })
    }
  }

  const startTyping = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('typing:start', { chatId })
    }
  }

  const stopTyping = (chatId) => {
    if (socketRef.current) {
      socketRef.current.emit('typing:stop', { chatId })
    }
  }

  const isUserOnline = (userId) => {
    return activeUsers.includes(userId)
  }

  const value = {
    socket,
    connected,
    activeUsers,
    joinChat,
    leaveChat,
    sendMessage,
    editMessage,
    deleteMessage,
    markAsRead,
    startTyping,
    stopTyping,
    isUserOnline
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}
