import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { SocketProvider } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import Sidebar from './Sidebar'
import ChatWindow from './ChatWindow'
import CreateGroupModal from './CreateGroupModal'
import NewChatModal from './NewChatModal'
import ProfileModal from './ProfileModal'
import { FiLogOut, FiUser } from 'react-icons/fi'

const ChatApp = () => {
  const [chats, setChats] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [showNewChat, setShowNewChat] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [typingUsers, setTypingUsers] = useState({})
  const { user, logout } = useAuth()

  // Fetch all chats
  const fetchChats = async () => {
    try {
      const { data } = await axios.get('/chat')
      setChats(data)
    } catch (error) {
      console.error('Failed to fetch chats:', error)
    } finally {
      setLoading(false)
    }
  }

  // Fetch messages for selected chat
  const fetchMessages = async (chatId) => {
    try {
      const { data } = await axios.get(`/chat/${chatId}/messages`)
      setMessages(data.messages)
    } catch (error) {
      console.error('Failed to fetch messages:', error)
    }
  }

  useEffect(() => {
    fetchChats()
  }, [])

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat._id)
    }
  }, [selectedChat])

  // Add a new message to the list
  const addMessage = (message) => {
    setMessages(prev => [...prev, message])
    
    // Update the chat's last message and move to top
    setChats(prev => {
      const updatedChats = prev.map(chat => 
        chat._id === message.chat ? { ...chat, lastMessage: message } : chat
      )
      // Move the chat with new message to the top
      const chatIndex = updatedChats.findIndex(c => c._id === message.chat)
      if (chatIndex > 0) {
        const [chat] = updatedChats.splice(chatIndex, 1)
        updatedChats.unshift(chat)
      }
      return updatedChats
    })
  }

  // Update typing status
  const updateTyping = (chatId, user, isTyping) => {
    setTypingUsers(prev => ({
      ...prev,
      [chatId]: isTyping 
        ? [...(prev[chatId] || []).filter(u => u._id !== user._id), user]
        : (prev[chatId] || []).filter(u => u._id !== user._id)
    }))
  }

  // Add new chat
  const addChat = (chat) => {
    setChats(prev => {
      if (prev.find(c => c._id === chat._id)) {
        return prev
      }
      return [chat, ...prev]
    })
    setSelectedChat(chat)
  }

  return (
    <SocketProvider>
      <div className="chat-app">
        <Sidebar
          chats={chats}
          selectedChat={selectedChat}
          setSelectedChat={setSelectedChat}
          onNewChat={() => setShowNewChat(true)}
          onCreateGroup={() => setShowCreateGroup(true)}
          onShowProfile={() => setShowProfile(true)}
          loading={loading}
        />
        
        <ChatWindow
          selectedChat={selectedChat}
          messages={messages}
          addMessage={addMessage}
          fetchMessages={fetchMessages}
          typingUsers={typingUsers[ selectedChat?._id] || []}
          updateTyping={updateTyping}
        />

        {/* Header with user info */}
        <div className="chat-header-bar">
          <div className="user-info">
            <div className="avatar">
              {user?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span>{user?.username}</span>
          </div>
          <div className="header-actions">
            <button onClick={() => setShowProfile(true)} className="icon-btn" title="Profile">
              <FiUser />
            </button>
            <button onClick={logout} className="icon-btn" title="Logout">
              <FiLogOut />
            </button>
          </div>
        </div>

        {/* Modals */}
        {showCreateGroup && (
          <CreateGroupModal
            onClose={() => setShowCreateGroup(false)}
            onCreateGroup={addChat}
          />
        )}

        {showNewChat && (
          <NewChatModal
            onClose={() => setShowNewChat(false)}
            onStartChat={addChat}
          />
        )}

        {showProfile && (
          <ProfileModal
            onClose={() => setShowProfile(false)}
          />
        )}
      </div>
    </SocketProvider>
  )
}

export default ChatApp
