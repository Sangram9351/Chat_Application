import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useAuth } from '../../context/AuthContext'
import { FiX, FiUsers, FiCheck } from 'react-icons/fi'
import toast from 'react-hot-toast'

const CreateGroupModal = ({ onClose, onCreateGroup }) => {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [users, setUsers] = useState([])
  const [selectedUsers, setSelectedUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { user } = useAuth()

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const { data } = await axios.get('/auth/users')
      setUsers(data)
    } catch (error) {
      console.error('Failed to fetch users:', error)
    }
  }

  const toggleUser = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!name.trim()) {
      toast.error('Group name is required')
      return
    }

    if (selectedUsers.length === 0) {
      toast.error('Select at least one member')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post('/group', {
        name: name.trim(),
        description: description.trim(),
        participantIds: selectedUsers
      })
      
      onCreateGroup(data)
      toast.success('Group created successfully!')
      onClose()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create group')
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3><FiUsers /> Create Group</h3>
          <button onClick={onClose} className="icon-btn">
            <FiX />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="form-group">
            <label>Group Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter group name"
              required
            />
          </div>

          <div className="form-group">
            <label>Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's this group about?"
              rows={2}
            />
          </div>

          <div className="form-group">
            <label>Add Members ({selectedUsers.length} selected)</label>
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="members-list">
            {filteredUsers.map(u => (
              <div 
                key={u._id} 
                className={`member-item ${selectedUsers.includes(u._id) ? 'selected' : ''}`}
                onClick={() => toggleUser(u._id)}
              >
                <div className="user-avatar">
                  {u.username.charAt(0).toUpperCase()}
                </div>
                <span>{u.username}</span>
                {selectedUsers.includes(u._id) && <FiCheck className="check-icon" />}
              </div>
            ))}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={loading || !name.trim() || selectedUsers.length === 0}
          >
            {loading ? 'Creating...' : 'Create Group'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default CreateGroupModal
