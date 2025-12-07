import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'

// Shared state (singleton pattern)
const token = ref(localStorage.getItem('token') || null)
const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

export function useAuth() {
  const router = useRouter()

  // Computed properties
  const isAuthenticated = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isUser = computed(() => user.value?.role === 'user')

  // Login function
  const login = async (email, password) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed')
      }

      // Store token and user info
      token.value = data.token
      user.value = data.user
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))

      return { success: true }
    } catch (error) {
      return { success: false, message: error.message }
    }
  }

  // Logout function
  const logout = () => {
    token.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    router.push('/login')
  }

  // Refresh user data from localStorage (for sync issues)
  const refreshAuth = () => {
    token.value = localStorage.getItem('token') || null
    const userStr = localStorage.getItem('user')
    user.value = userStr ? JSON.parse(userStr) : null
  }

  // Get auth headers for API calls
  const getAuthHeaders = () => {
    if (!token.value) return {}
    return {
      'Authorization': `Bearer ${token.value}`
    }
  }

  // Check if token is expired and logout if needed
  const checkAuthStatus = async () => {
    if (!token.value) return

    try {
      const response = await fetch('/api/auth/verify', {
        headers: getAuthHeaders()
      })

      if (!response.ok) {
        // Token is invalid or expired
        logout()
      }
    } catch (error) {
      console.error('Auth check failed:', error)
    }
  }

  return {
    // State
    token,
    user,
    
    // Computed
    isAuthenticated,
    isAdmin,
    isUser,
    
    // Methods
    login,
    logout,
    getAuthHeaders,
    refreshAuth,
    checkAuthStatus
  }
}