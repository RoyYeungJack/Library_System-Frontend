import { ref } from 'vue'
import { useAuth } from './useAuth'

export function useUsers() {
  const { getAuthHeaders } = useAuth()
  const loading = ref(false)
  const error = ref(null)

  // Fetch all users with pagination and filters
  const fetchUsers = async (params = {}) => {
    loading.value = true
    error.value = null

    try {
      const queryParams = new URLSearchParams(params)
      const response = await fetch(`/api/users?${queryParams}`, {
        headers: getAuthHeaders()
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch users')
      }

      loading.value = false
      return { success: true, data: data.data, pagination: data.pagination }
    } catch (err) {
      loading.value = false
      error.value = err.message
      return { success: false, message: err.message }
    }
  }

  // Fetch single user by ID
  const fetchUser = async (id) => {
    loading.value = true
    error.value = null

    try {
      const response = await fetch(`/api/users/${id}`, {
        headers: getAuthHeaders()
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch user')
      }

      loading.value = false
      return { success: true, data: data.data }
    } catch (err) {
      loading.value = false
      error.value = err.message
      return { success: false, message: err.message }
    }
  }

  // Create new user
  const createUser = async (userData) => {
    loading.value = true
    error.value = null

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create user')
      }

      loading.value = false
      return { success: true, data: data.data }
    } catch (err) {
      loading.value = false
      error.value = err.message
      return { success: false, message: err.message }
    }
  }

  // Update user
  const updateUser = async (id, userData) => {
    loading.value = true
    error.value = null

    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(userData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update user')
      }

      loading.value = false
      return { success: true, data: data.data }
    } catch (err) {
      loading.value = false
      error.value = err.message
      return { success: false, message: err.message }
    }
  }

  // Delete user
  const deleteUser = async (id) => {
    loading.value = true
    error.value = null

    try {
      const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete user')
      }

      loading.value = false
      return { success: true }
    } catch (err) {
      loading.value = false
      error.value = err.message
      return { success: false, message: err.message }
    }
  }

  return {
    loading,
    error,
    fetchUsers,
    fetchUser,
    createUser,
    updateUser,
    deleteUser
  }
}