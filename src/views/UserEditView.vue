<template>
  <div class="row justify-content-center">
    <div class="col-md-8 col-lg-6">
      <div class="card shadow">
        <div class="card-body p-4">
          <div class="d-flex justify-content-between align-items-center mb-4">
            <h3 class="card-title mb-0">Edit User</h3>
            <router-link to="/admin/users" class="btn btn-outline-secondary btn-sm">
              Back to List
            </router-link>
          </div>

          <!-- Loading Spinner -->
          <div v-if="loadingUser" class="text-center py-5">
            <div class="spinner-border text-primary" role="status">
              <span class="visually-hidden">Loading...</span>
            </div>
          </div>

          <!-- Error Alert -->
          <div v-if="errorMessage" class="alert alert-danger alert-dismissible fade show" role="alert">
            {{ errorMessage }}
            <button type="button" class="btn-close" @click="errorMessage = ''"></button>
          </div>

          <!-- Edit User Form -->
          <form v-if="!loadingUser" @submit.prevent="handleUpdateUser">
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
                :disabled="isCurrentUser"
                required
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
              </select>
              <div v-if="errors.role" class="invalid-feedback">
                {{ errors.role }}
              </div>
              <small v-if="isCurrentUser" class="form-text text-muted">
                You cannot change your own role
              </small>
            </div>

            <!-- Submit and Delete Buttons -->
            <div class="d-flex gap-2">
              <button
                type="submit"
                class="btn btn-primary flex-grow-1"
                :disabled="loading"
              >
                <span v-if="loading">
                  <span class="spinner-border spinner-border-sm me-2" role="status"></span>
                  Updating...
                </span>
                <span v-else>Update User</span>
              </button>
              <router-link to="/admin/users" class="btn btn-secondary">
                Cancel
              </router-link>
              <button
                v-if="!isCurrentUser"
                type="button"
                @click="confirmDelete"
                class="btn btn-danger"
              >
                Delete
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Delete Confirmation Modal -->
      <div
        class="modal fade"
        id="deleteModal"
        tabindex="-1"
        ref="deleteModalRef"
      >
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Confirm Delete</h5>
              <button
                type="button"
                class="btn-close"
                data-bs-dismiss="modal"
              ></button>
            </div>
            <div class="modal-body">
              <p>
                Are you sure you want to delete user
                <strong>{{ formData.email }}</strong>?
                This action cannot be undone.
              </p>
            </div>
            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-secondary"
                data-bs-dismiss="modal"
              >
                Cancel
              </button>
              <button
                type="button"
                @click="handleDelete"
                class="btn btn-danger"
                :disabled="deleting"
              >
                <span v-if="deleting">
                  <span class="spinner-border spinner-border-sm me-2" role="status"></span>
                  Deleting...
                </span>
                <span v-else>Delete</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUsers } from '@/composables/useUsers'
import { useAuth } from '@/composables/useAuth'
import { Modal } from 'bootstrap'

const router = useRouter()
const route = useRoute()
const { fetchUser, updateUser, deleteUser } = useUsers()
const { user: currentUser } = useAuth()

// State
const formData = ref({
  email: '',
  firstName: '',
  lastName: '',
  role: 'user'
})

const loadingUser = ref(false)
const loading = ref(false)
const deleting = ref(false)
const errorMessage = ref('')
const errors = ref({})
const deleteModalRef = ref(null)
let deleteModalInstance = null

// Check if editing current user
const isCurrentUser = computed(() => {
  return currentUser.value?._id === route.params.id
})

// Load user data
const loadUser = async () => {
  loadingUser.value = true
  errorMessage.value = ''

  const result = await fetchUser(route.params.id)

  loadingUser.value = false

  if (result.success) {
    const user = result.data
    formData.value = {
      email: user.email,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      role: user.role
    }
  } else {
    errorMessage.value = result.message || 'Failed to load user'
  }
}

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

  // Role validation
  if (!formData.value.role) {
    errors.value.role = 'Please select a role'
  }

  return Object.keys(errors.value).length === 0
}

// Handle update user
const handleUpdateUser = async () => {
  if (!validateForm()) {
    return
  }

  loading.value = true
  errorMessage.value = ''

  // Prepare user data
  const userData = {
    email: formData.value.email.trim(),
    firstName: formData.value.firstName.trim(),
    lastName: formData.value.lastName.trim(),
    role: formData.value.role
  }

  const result = await updateUser(route.params.id, userData)

  loading.value = false

  if (result.success) {
    // Redirect to users list with success message
    router.push({
      path: '/admin/users',
      query: { success: 'User updated successfully' }
    })
  } else {
    errorMessage.value = result.message || 'Failed to update user. Please try again.'
  }
}

// Confirm delete
const confirmDelete = () => {
  if (!deleteModalInstance) {
    deleteModalInstance = new Modal(deleteModalRef.value)
  }
  deleteModalInstance.show()
}

// Handle delete
const handleDelete = async () => {
  deleting.value = true
  errorMessage.value = ''

  const result = await deleteUser(route.params.id)

  deleting.value = false

  if (result.success) {
    // Hide modal and redirect
    deleteModalInstance.hide()
    router.push({
      path: '/admin/users',
      query: { success: 'User deleted successfully' }
    })
  } else {
    errorMessage.value = result.message || 'Failed to delete user'
    deleteModalInstance.hide()
  }
}

// Load user on mount
onMounted(() => {
  loadUser()
})
</script>

<style scoped>
.card {
  margin-top: 30px;
}
</style>