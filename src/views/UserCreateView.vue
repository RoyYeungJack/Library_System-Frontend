<template>
  <div class="row justify-content-center">
    <div class="col-md-8 col-lg-6">
      <div class="card shadow">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <h3 class="card-title mb-0">Create New User</h3>
            <router-link to="/admin/users" class="btn btn-outline-secondary btn-sm">
              Back to List
            </router-link>
          </div>

          <!-- Error Alert -->
          <div v-if="errorMessage" class="alert alert-danger alert-dismissible fade show" role="alert">
            {{ errorMessage }}
            <button type="button" class="btn-close" @click="errorMessage = ''"></button>
          </div>

          <!-- Create User Form -->
          <form @submit.prevent="handleCreateUser">
            <!-- Email -->
            <div class="mb-3">
              <label for="email" class="form-label">
                Email <span class="text-danger">*</span>
              </label>
              <input
                type="email"
                class="form-control"
                :class="{ 'is-invalid': errors.email }"
                id="email"
                v-model="formData.email"
                placeholder="email@example.com"
                required
              />
              <div v-if="errors.email" class="invalid-feedback">
                {{ errors.email }}
              </div>
            </div>

            <!-- First Name -->
            <div class="mb-3">
              <label for="firstName" class="form-label">First Name</label>
              <input
                type="text"
                class="form-control"
                :class="{ 'is-invalid': errors.firstName }"
                id="firstName"
                v-model="formData.firstName"
                placeholder="John"
              />
              <div v-if="errors.firstName" class="invalid-feedback">
                {{ errors.firstName }}
              </div>
            </div>

            <!-- Last Name -->
            <div class="mb-3">
              <label for="lastName" class="form-label">Last Name</label>
              <input
                type="text"
                class="form-control"
                :class="{ 'is-invalid': errors.lastName }"
                id="lastName"
                v-model="formData.lastName"
                placeholder="Doe"
              />
              <div v-if="errors.lastName" class="invalid-feedback">
                {{ errors.lastName }}
              </div>
            </div>

            <!-- Password -->
            <div class="mb-3">
              <label for="password" class="form-label">
                Password <span class="text-danger">*</span>
              </label>
              <input
                type="password"
                class="form-control"
                :class="{ 'is-invalid': errors.password }"
                id="password"
                v-model="formData.password"
                placeholder="Enter password"
                required
              />
              <div v-if="errors.password" class="invalid-feedback">
                {{ errors.password }}
              </div>
              
              <!-- Password Strength Indicator -->
              <div v-if="formData.password" class="mt-2">
                <div class="d-flex align-items-center">
                  <small class="text-muted me-2">Strength:</small>
                  <div class="flex-grow-1">
                    <div class="progress" style="height: 8px;">
                      <div
                        class="progress-bar"
                        :class="passwordStrength.colorClass"
                        :style="{ width: passwordStrength.width }"
                      ></div>
                    </div>
                  </div>
                  <small class="ms-2" :class="passwordStrength.textClass">
                    {{ passwordStrength.text }}
                  </small>
                </div>
              </div>
            </div>

            <!-- Confirm Password -->
            <div class="mb-3">
              <label for="confirmPassword" class="form-label">
                Confirm Password <span class="text-danger">*</span>
              </label>
              <input
                type="password"
                class="form-control"
                :class="{ 'is-invalid': errors.confirmPassword }"
                id="confirmPassword"
                v-model="formData.confirmPassword"
                placeholder="Re-enter password"
                required
              />
              <div v-if="errors.confirmPassword" class="invalid-feedback">
                {{ errors.confirmPassword }}
              </div>
            </div>

            <!-- Role -->
            <div class="mb-3">
              <label for="role" class="form-label">
                Role <span class="text-danger">*</span>
              </label>
              <select
                class="form-select"
                :class="{ 'is-invalid': errors.role }"
                id="role"
                v-model="formData.role"
                required
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
              <div v-if="errors.role" class="invalid-feedback">
                {{ errors.role }}
              </div>
            </div>

            <!-- Submit Button -->
            <div class="d-flex gap-2">
              <button
                type="submit"
                class="btn btn-primary flex-grow-1"
                :disabled="loading"
              >
                <span v-if="loading">
                  <span class="spinner-border spinner-border-sm me-2" role="status"></span>
                  Creating...
                </span>
                <span v-else>Create User</span>
              </button>
              <router-link to="/admin/users" class="btn btn-secondary">
                Cancel
              </router-link>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUsers } from '@/composables/useUsers'

const router = useRouter()
const { createUser } = useUsers()

// Form state
const formData = ref({
  email: '',
  firstName: '',
  lastName: '',
  password: '',
  confirmPassword: '',
  role: 'user'
})

const loading = ref(false)
const errorMessage = ref('')
const errors = ref({})

// Password strength calculation
const passwordStrength = computed(() => {
  const password = formData.value.password
  if (!password) {
    return { width: '0%', colorClass: '', textClass: '', text: '' }
  }

  let strength = 0
  
  // Length check
  if (password.length >= 8) strength++
  if (password.length >= 12) strength++
  
  // Character variety checks
  if (/[a-z]/.test(password)) strength++
  if (/[A-Z]/.test(password)) strength++
  if (/[0-9]/.test(password)) strength++
  if (/[^a-zA-Z0-9]/.test(password)) strength++

  if (strength <= 2) {
    return {
      width: '33%',
      colorClass: 'bg-danger',
      textClass: 'text-danger',
      text: 'Weak'
    }
  } else if (strength <= 4) {
    return {
      width: '66%',
      colorClass: 'bg-warning',
      textClass: 'text-warning',
      text: 'Medium'
    }
  } else {
    return {
      width: '100%',
      colorClass: 'bg-success',
      textClass: 'text-success',
      text: 'Strong'
    }
  }
})

// Validate form
const validateForm = () => {
  errors.value = {}

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!formData.value.email) {
    errors.value.email = 'Email is required'
  } else if (!emailRegex.test(formData.value.email)) {
    errors.value.email = 'Please enter a valid email address'
  }

  // Password validation
  if (!formData.value.password) {
    errors.value.password = 'Password is required'
  } else if (formData.value.password.length < 6) {
    errors.value.password = 'Password must be at least 6 characters long'
  }

  // Confirm password validation
  if (!formData.value.confirmPassword) {
    errors.value.confirmPassword = 'Please confirm your password'
  } else if (formData.value.password !== formData.value.confirmPassword) {
    errors.value.confirmPassword = 'Passwords do not match'
  }

  // Role validation
  if (!formData.value.role) {
    errors.value.role = 'Please select a role'
  }

  return Object.keys(errors.value).length === 0
}

// Handle create user
const handleCreateUser = async () => {
  if (!validateForm()) {
    return
  }

  loading.value = true
  errorMessage.value = ''

  // Prepare user data (exclude confirmPassword)
  const userData = {
    email: formData.value.email.trim(),
    firstName: formData.value.firstName.trim(),
    lastName: formData.value.lastName.trim(),
    password: formData.value.password,
    role: formData.value.role
  }

  const result = await createUser(userData)

  loading.value = false

  if (result.success) {
    // Redirect to users list with success message
    router.push({
      path: '/admin/users',
      query: { success: 'User created successfully' }
    })
  } else {
    errorMessage.value = result.message || 'Failed to create user. Please try again.'
  }
}
</script>

<style scoped>
.card {
  margin-top: 30px;
}

.progress {
  border-radius: 4px;
}
</style>