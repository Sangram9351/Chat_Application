import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import MessageItem from './MessageItem'
import { FiSend, FiSmile, FiPaperclip, FiArrowLeft } from 'react-icons/fi'
import { format } from 'date-fns'

const ChatWindow = ({ selectedChat, messages, addMessage, typingUsers, updateTyping }) => {
  const [newMessage, setNewMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const { user } = useAuth()
  const { socket, joinChat, leaveChat, sendMessage, markAsRead, startTyping, stopTyping, isUserOnline } = useSocket()

  // Join chat room when selected chat changes
  useEffect(() => {
    if (selectedChat) {
      joinChat(selectedChat._id)
      markAsRead(selectedChat._id)
      
      return () => {
        leaveChat(selectedChat._id)
      }
    }
  }, [selectedChat])

  // Listen for incoming messages
  useEffect(() => {
    if (!socket) return

    const handleNewMessage = (message) => {
      if (message.chat === selectedChat?._id) {
        addMessage(message)
        markAsRead(selectedChat._id)
      }
    }

    const handleTypingUpdate = ({ chatId, user: typingUser, isTyping: typing }) => {
      if (chatId === selectedChat?._id && typingUser._id !== user._id) {
        updateTyping(chatId, typingUser, typing)
      }
    }

    const handleMessageEdited = (message) => {
      if (message.chat === selectedChat?._id) {
        // Update the message in the list
        addMessage(message) // This will update existing message
      }
    }

    socket.on('message:receive', handleNewMessage)
    socket.on('typing:update', handleTypingUpdate)
    socket.on('message:edited', handleMessageEdited)

    return () => {
      socket.off('message:receive', handleNewMessage)
      socket.off('typing:update', handleTypingUpdate)
      socket.off('message:edited', handleMessageEdited)
    }
  }, [socket, selectedChat])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = (e) => {
    e.preventDefault()
    
    if (!newMessage.trim() || !selectedChat) return

    sendMessage(selectedChat._id, newMessage.trim())
    setNewMessage('')
    
    if (isTyping) {
      stopTyping(selectedChat._id)
      setIsTyping(false)
    }
  }

  const handleInputChange = (e) => {
    setNewMessage(e.target.value)

    if (!selectedChat) return

    // Handle typing indicator
    if (!isTyping) {
      setIsTyping(true)
      startTyping(selectedChat._id)
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Set new timeout to stop typing
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false)
      stopTyping(selectedChat._id)
    }, 2000)
  }

  // Get chat header info
  const getChatHeader = () => {
    if (!selectedChat) return null

    if (selectedChat.isGroup) {
      return {
        name: selectedChat.name,
        status: `${selectedChat.participants?.length || 0} members`,
        avatar: selectedChat.name?.charAt(0).toUpperCase() || 'G'
      }
    }

    const otherParticipant = selectedChat.participants?.find(
      p => p.user?._id !== user?._id
    )

    const otherUser = otherParticipant?.user
    const online = otherUser ? isUserOnline(otherUser._id) : false

    return {
      name: otherUser?.username || 'Unknown',
      status: online ? 'Online' : 'Offline',
      avatar: otherUser?.username?.charAt(0).toUpperCase() || 'U',
      isOnline: online
    }
  }

  const headerInfo = getChatHeader()

  if (!selectedChat) {
    return (
      <div className="chat-window empty">
        <div className="no-chat-selected">
          <div className="welcome-icon">
            <FiSend size={64} />
          </div>
          <h2>Welcome to ChatApp</h2>
          <p>Select a chat or start a new conversation</p>
        </div>
      </div>
    )
  }

  return (
    <div className="chat-window">
      {/* Chat Header */}
      <div className="chat-window-header">
        <div className="chat-header-info">
          <div className={`header-avatar ${headerInfo?.isOnline ? 'online' : ''}`}>
            {headerInfo?.avatar}
            {headerInfo?.isOnline && <span className="online-indicator"></span>}
          </div>
          <div>
            <h3>{headerInfo?.name}</h3>
            <span className={`status ${headerInfo?.isOnline ? 'online' : 'offline'}`}>
              {typingUsers.length > 0 
                ? `${typingUsers.map(u => u.username).join(', ')} typing...`
                : headerInfo?.status
              }
            </span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="no-messages">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const showDate = index === 0 || 
                new Date(message.createdAt).toDateString() !== 
                new Date(messages[index - 1].createdAt).toDateString()
              
              return (
                <React.Fragment key={message._id}>
                  {showDate && (
                    <div className="date-separator">
                      <span>{format(new Date(message.createdAt), 'MMMM dd, yyyy')}</span>
                    </div>
                  )}
                  <MessageItem 
                    message={message} 
                    isOwn={message.sender?._id === user?._id}
                  />
                </React.Fragment>
              )
            })}
          </>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form className="message-input" onSubmit={handleSendMessage}>
        <button type="button" className="icon-btn">
          <FiPaperclip />
        </button>
        <input
          type="text"
          value={newMessage}
          onChange={handleInputChange}
          placeholder="Type a message..."
          autoComplete="off"
        />
        <button type="button" className="icon-btn">
          <FiSmile />
        </button>
        <button 
          type="submit" 
          className="send-btn"
          disabled={!newMessage.trim()}
        >
          <FiSend />
        </button>
      </form>
    </div>
  )
}

export default ChatWindow
