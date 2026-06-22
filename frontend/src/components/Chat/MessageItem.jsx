import React, { useState } from 'react'
import { format } from 'date-fns'
import { FiMoreVertical, FiEdit2, FiTrash2, FiCheck } from 'react-icons/fi'
import { useSocket } from '../../context/SocketContext'

const MessageItem = ({ message, isOwn }) => {
  const [showMenu, setShowMenu] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content)
  const { editMessage, deleteMessage } = useSocket()

  const handleEdit = () => {
    if (editContent.trim() && editContent !== message.content) {
      editMessage(message._id, editContent.trim())
    }
    setIsEditing(false)
  }

  const handleDelete = () => {
    if (window.confirm('Delete this message?')) {
      deleteMessage(message._id)
    }
    setShowMenu(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleEdit()
    }
    if (e.key === 'Escape') {
      setIsEditing(false)
      setEditContent(message.content)
    }
  }

  // System message
  if (message.type === 'system') {
    return (
      <div className="message system">
        <p>{message.content}</p>
      </div>
    )
  }

  // Deleted message
  if (message.deleted?.isDeleted) {
    return (
      <div className={`message deleted ${isOwn ? 'own' : ''}`}>
        <p className="deleted-text">This message was deleted</p>
      </div>
    )
  }

  return (
    <div className={`message ${isOwn ? 'own' : 'other'}`}>
      {!isOwn && (
        <div className="message-avatar">
          {message.sender?.username?.charAt(0).toUpperCase() || 'U'}
        </div>
      )}
      
      <div className="message-bubble">
        {!isOwn && (
          <span className="sender-name">{message.sender?.username}</span>
        )}
        
        {isEditing ? (
          <div className="edit-message">
            <input
              type="text"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
            />
            <div className="edit-actions">
              <button onClick={handleEdit}><FiCheck /></button>
              <button onClick={() => setIsEditing(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <>
            <p className="message-content">{message.content}</p>
            {message.edited?.isEdited && (
              <span className="edited-badge">(edited)</span>
            )}
          </>
        )}
        
        <div className="message-meta">
          <span className="time">
            {format(new Date(message.createdAt), 'HH:mm')}
          </span>
          {isOwn && message.readBy?.length > 0 && (
            <FiCheck className="read-indicator" />
          )}
        </div>

        {isOwn && !isEditing && (
          <div className="message-actions">
            <button onClick={() => setShowMenu(!showMenu)}>
              <FiMoreVertical size={14} />
            </button>
            {showMenu && (
              <div className="message-menu">
                <button onClick={() => { setIsEditing(true); setShowMenu(false); }}>
                  <FiEdit2 /> Edit
                </button>
                <button onClick={handleDelete} className="delete">
                  <FiTrash2 /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default MessageItem
