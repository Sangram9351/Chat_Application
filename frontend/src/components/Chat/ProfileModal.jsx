import React, { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { FiX, FiUser, FiMail, FiEdit2 } from 'react-icons/fi'

const ProfileModal = ({ onClose }) => {
  const { user, updateProfile } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    username: user?.username || '',
    bio: user?.bio || ''
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    await updateProfile(formData)
    setIsEditing(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal profile-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Profile</h3>
          <button onClick={onClose} className="icon-btn">
            <FiX />
          </button>
        </div>

        <div className="profile-content">
          <div className="profile-avatar">
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>

          {isEditing ? (
            <form onSubmit={handleSubmit} className="profile-form">
              <div className="form-group">
                <label><FiUser /> Username</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={3}
                  maxLength={200}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" onClick={() => setIsEditing(false)} className="btn btn-secondary">Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <div className="profile-info">
                <div className="info-item">
                  <FiUser />
                  <div>
                    <span className="label">Username</span>
                    <span className="value">{user?.username}</span>
                  </div>
                </div>
                <div className="info-item">
                  <FiMail />
                  <div>
                    <span className="label">Email</span>
                    <span className="value">{user?.email}</span>
                  </div>
                </div>
                <div className="info-item">
                  <FiEdit2 />
                  <div>
                    <span className="label">Bio</span>
                    <span className="value">{user?.bio || 'No bio set'}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsEditing(true)} 
                className="btn btn-primary"
              >
                Edit Profile
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProfileModal
