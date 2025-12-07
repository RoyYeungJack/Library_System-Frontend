<template>
  <div class="container-fluid py-4">
    <!-- Header -->
    <div class="row mb-4">
      <div class="col">
        <div class="d-flex justify-content-between align-items-center">
          <h2 class="mb-0">User Management</h2>
          <div class="d-flex gap-2">
            <button 
              @click="loadUsers" 
              class="btn btn-outline-primary"
              :disabled="loading"
            >
              <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
              Refresh
            </button>
            <router-link to="/admin/users/create" class="btn btn-primary">
              + Add New User
            </router-link>
          </div>
        </div>
      </div>
    </div>

    <!-- Success Alert -->
    <div v-if="successMessage" class="alert alert-success alert-dismissible fade show" role="alert">
      {{ successMessage }}
      <button type="button" class="btn-close" @click="successMessage = ''"></button>
    </div>

    <!-- Error Alert -->
    <div v-if="errorMessage" class="alert alert-danger alert-dismissible fade show" role="alert">
      {{ errorMessage }}
      <button type="button" class="btn-close" @click="errorMessage = ''"></button>
    </div>

    <!-- Filters -->
    <div class="card mb-4">
      <div class="card-body">
        <div class="row g-3">
          <!-- Search -->
          <div class="col-md-6">
            <label class="form-label">Search</label>
            <input
              type="text"
              class="form-control"
              v-model="searchQuery"
              @input="handleSearch"
              placeholder="Search by email, first name, or last name..."
            />
          </div>

          <!-- Role Filter -->
          <div class="col-md-3">
            <label class="form-label">Filter by Role</label>
            <select
              class="form-select"
              v-model="filterRole"
              @change="handleFilterChange"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="user">User</option>
            </select>
          </div>

          <!-- Items per page -->
          <div class="col-md-3">
            <label class="form-label">Items per page</label>
            <select
              class="form-select"
              v-model="itemsPerPage"
              @change="handleItemsPerPageChange"
            >
              <option :value="10">10</option>
              <option :value="25">25</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Users Table -->
    <div class="card">
      <div class="card-body">
        <!-- Loading Spinner -->
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
        </div>

        <!-- Users Table -->
        <div v-else-if="users.length > 0" class="table-responsive">
          <o-table
            :data="users"
            :hoverable="true"
            :striped="true"
            :mobile-cards="false"
          >
            <!-- Email Column -->
            <o-table-column field="email" label="Email" v-slot="props" sortable>
              <div class="d-flex align-items-center">
                <div class="avatar-circle me-2">
                  {{ getInitials(props.row) }}
                </div>
                <div>
                  <div class="fw-semibold">{{ props.row.email }}</div>
                  <small class="text-muted">
                    {{ props.row.firstName }} {{ props.row.lastName }}
                  </small>
                </div>
              </div>
            </o-table-column>

            <!-- Role Column -->
            <o-table-column field="role" label="Role" v-slot="props" sortable>
              <span 
                class="badge" 
                :class="props.row.role === 'admin' ? 'bg-danger' : 'bg-primary'"
              >
                {{ props.row.role }}
              </span>
            </o-table-column>

            <!-- Created At Column -->
            <o-table-column field="createdAt" label="Created At" v-slot="props" sortable>
              {{ formatDate(props.row.createdAt) }}
            </o-table-column>

            <!-- Actions Column -->
            <o-table-column label="Actions" v-slot="props">
              <div class="d-flex gap-2">
                <router-link
                  :to="`/admin/users/edit/${props.row._id}`"
                  class="btn btn-sm btn-outline-primary"
                >
                  Edit
                </router-link>
                <button
                  v-if="props.row._id !== currentUser?._id"
                  @click="confirmDelete(props.row)"
                  class="btn btn-sm btn-outline-danger"
                >
                  Delete
                </button>
                <span
                  v-else
                  class="badge bg-secondary align-self-center"
                >
                  Current User
                </span>
              </div>
            </o-table-column>
          </o-table>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-5">
          <p class="text-muted mb-0">No users found</p>
        </div>

        <!-- Pagination -->
        <div v-if="totalPages > 1" class="mt-4">
          <nav>
            <ul class="pagination justify-content-center">
              <!-- Previous Button -->
              <li class="page-item" :class="{ disabled: currentPage === 1 }">
                <button
                  class="page-link"
                  @click="goToPage(currentPage - 1)"
                  :disabled="currentPage === 1"
                >
                  Previous
                </button>
              </li>

              <!-- Page Numbers -->
              <li
                v-for="page in displayedPages"
                :key="page"
                class="page-item"
                :class="{ active: page === currentPage }"
              >
                <button
                  v-if="page !== '...'"
                  class="page-link"
                  @click="goToPage(page)"
                >
                  {{ page }}
                </button>
                <span v-else class="page-link">...</span>
              </li>

              <!-- Next Button -->
              <li class="page-item" :class="{ disabled: currentPage === totalPages }">
                <button
                  class="page-link"
                  @click="goToPage(currentPage + 1)"
                  :disabled="currentPage === totalPages"
                >
                  Next
                </button>
              </li>
            </ul>
          </nav>

          <!-- Pagination Info -->
          <div class="text-center text-muted">
            <small>
              Showing {{ (currentPage - 1) * itemsPerPage + 1 }} to 
              {{ Math.min(currentPage * itemsPerPage, totalUsers) }} of 
              {{ totalUsers }} users
            </small>
          </div>
        </div>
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
            <p v-if="userToDelete">
              Are you sure you want to delete user
              <strong>{{ userToDelete.email }}</strong>?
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
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUsers } from '@/composables/useUsers'
import { useAuth } from '@/composables/useAuth'
import { Modal } from 'bootstrap'

const router = useRouter()
const route = useRoute()
const { fetchUsers, deleteUser } = useUsers()
const { user: currentUser, refreshAuth } = useAuth()

// State
const users = ref([])
const loading = ref(false)
const deleting = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const searchQuery = ref('')
const filterRole = ref('')
const currentPage = ref(1)
const itemsPerPage = ref(10)
const totalUsers = ref(0)
const totalPages = ref(1)
const userToDelete = ref(null)
const deleteModalRef = ref(null)
let deleteModalInstance = null
let searchTimeout = null

// Load users
const loadUsers = async () => {
  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  console.log('Loading users...') // Debug log

  const result = await fetchUsers({
    page: currentPage.value,
    limit: itemsPerPage.value,
    search: searchQuery.value,
    role: filterRole.value
  })

  console.log('Users result:', result) // Debug log

  loading.value = false

  if (result.success) {
    users.value = result.data || []
    totalUsers.value = result.pagination?.total || 0
    totalPages.value = result.pagination?.totalPages || 1
    console.log('Users loaded:', users.value.length) // Debug log
  } else {
    errorMessage.value = result.message || 'Failed to load users'
    console.error('Load users error:', errorMessage.value) // Debug log
  }
}

// Handle search with debounce
const handleSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadUsers()
  }, 500)
}

// Handle filter change
const handleFilterChange = () => {
  currentPage.value = 1
  loadUsers()
}

// Handle items per page change
const handleItemsPerPageChange = () => {
  currentPage.value = 1
  loadUsers()
}

// Pagination
const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    loadUsers()
  }
}

// Computed pagination pages
const displayedPages = computed(() => {
  const pages = []
  const maxDisplayed = 5
  const halfDisplayed = Math.floor(maxDisplayed / 2)

  let startPage = Math.max(1, currentPage.value - halfDisplayed)
  let endPage = Math.min(totalPages.value, startPage + maxDisplayed - 1)

  if (endPage - startPage < maxDisplayed - 1) {
    startPage = Math.max(1, endPage - maxDisplayed + 1)
  }

  if (startPage > 1) {
    pages.push(1)
    if (startPage > 2) pages.push('...')
  }

  for (let i = startPage; i <= endPage; i++) {
    pages.push(i)
  }

  if (endPage < totalPages.value) {
    if (endPage < totalPages.value - 1) pages.push('...')
    pages.push(totalPages.value)
  }

  return pages
})

// Confirm delete
const confirmDelete = (user) => {
  userToDelete.value = user
  if (!deleteModalInstance) {
    deleteModalInstance = new Modal(deleteModalRef.value)
  }
  deleteModalInstance.show()
}

// Handle delete
const handleDelete = async () => {
  if (!userToDelete.value) return

  deleting.value = true
  errorMessage.value = ''

  const result = await deleteUser(userToDelete.value._id)

  deleting.value = false

  if (result.success) {
    successMessage.value = 'User deleted successfully'
    deleteModalInstance.hide()
    userToDelete.value = null
    loadUsers()
  } else {
    errorMessage.value = result.message || 'Failed to delete user'
    deleteModalInstance.hide()
  }
}

// Format date
const formatDate = (dateString) => {
  if (!dateString) return 'N/A'
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Get initials for avatar
const getInitials = (user) => {
  if (user.firstName && user.lastName) {
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
  }
  if (user.email) {
    return user.email.substring(0, 2).toUpperCase()
  }
  return 'U'
}

// Load users on mount
onMounted(() => {
  // Refresh auth state
  refreshAuth()
  
  // Check for success message from query params
  if (route.query.success) {
    successMessage.value = route.query.success
    // Clear query params
    router.replace({ query: {} })
  }
  
  // Load users
  loadUsers()
})
</script>

<style scoped>
.avatar-circle {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 14px;
  flex-shrink: 0;
}

.card {
  border: none;
  box-shadow: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.075);
}

.table-responsive {
  overflow-x: auto;
}

.badge {
  font-size: 0.75rem;
  padding: 0.35em 0.65em;
  font-weight: 600;
  text-transform: uppercase;
}

.pagination {
  margin-bottom: 0;
}

.page-link {
  color: #667eea;
  border-color: #dee2e6;
}

.page-link:hover {
  color: #764ba2;
  background-color: #f8f9fa;
  border-color: #dee2e6;
}

.page-item.active .page-link {
  background-color: #667eea;
  border-color: #667eea;
}

.btn-outline-primary {
  color: #667eea;
  border-color: #667eea;
}

.btn-outline-primary:hover {
  background-color: #667eea;
  border-color: #667eea;
  color: white;
}

.btn-primary {
  background-color: #667eea;
  border-color: #667eea;
}

.btn-primary:hover {
  background-color: #764ba2;
  border-color: #764ba2;
}

.alert {
  border-radius: 0.5rem;
}
</style>