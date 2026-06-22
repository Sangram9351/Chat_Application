import React, { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useSocket } from '../../context/SocketContext'
import { format } from 'date-fns'
import { FiPlus, FiUsers, FiSearch, FiMessageCircle } from 'react-icons/fi'

const Sidebar = ({ chats, selectedChat, setSelectedChat, onNewChat, onCreateGroup, loading }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all') // all, private, groups
  const { user } = useAuth()
  const { isUserOnline } = useSocket()

  // Get the other participant in private chat
  const getChatName = (chat) => {
    if (chat.isGroup) return chat.name
    
    const otherParticipant = chat.participants?.find(
      p => p.user?._id !== user?._id
    )
    return otherParticipant?.user?.username || 'Unknown User'
  }

  const getChatAvatar = (chat) => {
    if (chat.isGroup) return chat.name?.charAt(0).toUpperCase() || 'G'
    
    const otherParticipant = chat.participants?.find(
      p => p.user?._id !== user?._id
    )
    return otherParticipant?.user?.username?.charAt(0).toUpperCase() || 'U'
  }

  const getOtherUserStatus = (chat) => {
    if (chat.isGroup) return null
    
    const otherParticipant = chat.participants?.find(
      p => p.user?._id !== user?._id
    )
    return otherParticipant?.user?._id
  }

  const getLastMessagePreview = (chat) => {
    if (!chat.lastMessage) return 'No messages yet'
    if (chat.lastMessage.deleted?.isDeleted) return 'Message deleted'
    if (chat.lastMessage.type === 'system') return chat.lastMessage.content
    
    const senderName = chat.lastMessage.sender?._id === user?._id 
      ? 'You' 
      : chat.lastMessage.sender?.username?.split(' ')[0]
    
    const content = chat.lastMessage.content?.length > 30 
      ? chat.lastMessage.content.substring(0, 30) + '...' 
      : chat.lastMessage.content
    
    return `${senderName}: ${content}`
  }

  const getLastMessageTime = (chat) => {
    if (!chat.lastMessage) return ''
    
    const date = new Date(chat.lastMessage.createdAt)
    const now = new Date()
    
    if (date.toDateString() === now.toDateString()) {
      return format(date, 'HH:mm')
    }
    
    return format(date, 'dd/MM')
  }

  // Filter chats
  const filteredChats = chats.filter(chat => {
    const name = getChatName(chat).toLowerCase()
    const matchesSearch = name.includes(searchQuery.toLowerCase())
    
    if (activeTab === 'private') return matchesSearch && !chat.isGroup
    if (activeTab === 'groups') return matchesSearch && chat.isGroup
    return matchesSearch
  })

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Chats</h2>
        <div className="sidebar-actions">
          <button onClick={onNewChat} className="icon-btn" title="New Chat">
            <FiPlus />
          </button>
          <button onClick={onCreateGroup} className="icon-btn" title="Create Group">
            <FiUsers />
          </button>
        </div>
      </div>

      <div className="search-box">
        <FiSearch />
        <input
          type="text"
          placeholder="Search chats..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="chat-tabs">
        <button 
          className={activeTab === 'all' ? 'active' : ''}
          onClick={() => setActiveTab('all')}
        >
          All
        </button>
        <button 
          className={activeTab === 'private' ? 'active' : ''}
          onClick={() => setActiveTab('private')}
        >
          Private
        </button>
        <button 
          className={activeTab === 'groups' ? 'active' : ''}
          onClick={() => setActiveTab('groups')}
        >
          Groups
        </button>
      </div>

      <div className="chat-list">
        {loading ? (
          <div className="loading-state">
            <div className="spinner small"></div>
            <p>Loading chats...</p>
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="empty-state">
            <FiMessageCircle size={48} />
            <p>{searchQuery ? 'No chats found' : 'No chats yet'}</p>
            <button onClick={onNewChat} className="btn btn-small">
              Start a conversation
            </button>
          </div>
        ) : (
          filteredChats.map(chat => {
            const otherUserId = getOtherUserStatus(chat)
            const isOnline = otherUserId ? isUserOnline(otherUserId) : false
            
            return (
              <div
                key={chat._id}
                className={`chat-item ${selectedChat?._id === chat._id ? 'active' : ''}`}
                onClick={() => setSelectedChat(chat)}
              >
                <div className={`chat-avatar ${isOnline ? 'online' : ''}`}>
                  {getChatAvatar(chat)}
                  {isOnline && <span className="online-indicator"></span>}
                </div>
                <div className="chat-info">
                  <div className="chat-info-top">
                    <h4>{getChatName(chat)}</h4>
                    <span className="time">{getLastMessageTime(chat)}</span>
                  </div>
                  <div className="chat-info-bottom">
                    <p>{getLastMessagePreview(chat)}</p>
                    {chat.isGroup && (
                      <span className="group-badge">
                        <FiUsers size={10} /> {chat.participants?.length}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

export default Sidebar
